import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { PrismaService } from '../prisma/prisma.service';
import { Logger } from '@nestjs/common';

@Processor('campaign-queue')
export class CampaignProcessor extends WorkerHost {
    private readonly logger = new Logger(CampaignProcessor.name);
    private consecutiveErrors = 0;

    constructor(
        private readonly whatsappService: WhatsappService,
        private readonly prisma: PrismaService
    ) {
        super();
    }

    async process(job: Job<any, any, string>): Promise<any> {
        const { campaignId, instanceName, number, message, variables, leadId } = job.data;

        // 1. Session Validation
        const session = this.whatsappService.getSession(instanceName);
        if (!session || !session.socket?.user) {
            this.consecutiveErrors++;
            if (leadId) await this.markAsFailed(leadId, 'Instance Not Connected');
            else await this.markAsFailedByNumber(campaignId, number, 'Instance Not Connected'); // fallback

            await this.checkSafetyValve(instanceName, campaignId);
            throw new Error(`Instance ${instanceName} not authenticated`);
        }

        // 2. Var Substitution
        let finalMessage = message;
        if (variables) {
            for (const [key, value] of Object.entries(variables)) {
                finalMessage = finalMessage.replace(new RegExp(`{${key}}`, 'g'), String(value));
            }
        }

        try {
            // 3. Smart JID
            const jid = await this.getValidJid(session, number);

            if (!jid) {
                this.logger.warn(`Invalid number: ${number}`);
                if (leadId) await this.markAsFailed(leadId, 'Invalid Number');
                else await this.markAsFailedByNumber(campaignId, number, 'Invalid Number');
                return;
            }

            // 4. Humanized Send
            await session.socket.sendPresenceUpdate('composing', jid);
            await new Promise(r => setTimeout(r, 1000 + Math.random() * 2000)); // 1-3s delay

            await session.socket.sendMessage(jid, { text: finalMessage });
            await session.socket.sendPresenceUpdate('paused', jid);

            // 5. Success -> Auto Clean (DELETE from DB)
            this.consecutiveErrors = 0;
            this.logger.log(`Sent to ${jid}`);

            if (leadId) await this.deleteLead(leadId, campaignId);
            else await this.deleteLeadByNumber(campaignId, number);

        } catch (error: any) {
            this.consecutiveErrors++;
            this.logger.error(`Failed to send to ${number}: ${error.message}`);
            if (leadId) await this.markAsFailed(leadId, error.message || 'Unknown Error');
            else await this.markAsFailedByNumber(campaignId, number, error.message || 'Unknown Error');

            await this.checkSafetyValve(instanceName, campaignId);
            throw error;
        }
    }

    // --- Helpers ---

    private async deleteLead(leadId: string, campaignId: string) {
        // Atomic Delete
        await this.prisma.campaignLead.delete({ where: { id: leadId } }).catch(() => { });
        this.checkCompletion(campaignId);
    }

    private async deleteLeadByNumber(campaignId: string, number: string) {
        await this.prisma.campaignLead.deleteMany({ where: { campaignId, number } });
        this.checkCompletion(campaignId);
    }

    private async checkCompletion(campaignId: string) {
        const remaining = await this.prisma.campaignLead.count({ where: { campaignId } });
        if (remaining === 0) {
            await this.prisma.campaign.update({
                where: { id: campaignId },
                data: { status: 'COMPLETED' }
            }).catch(() => { });
        }
    }

    private async markAsFailed(leadId: string, reason: string) {
        await this.prisma.campaignLead.update({
            where: { id: leadId },
            data: { status: 'FAILED', error: reason }
        }).catch(() => { });
    }

    private async markAsFailedByNumber(campaignId: string, number: string, reason: string) {
        await this.prisma.campaignLead.updateMany({
            where: { campaignId, number },
            data: { status: 'FAILED', error: reason }
        });
    }

    private async getValidJid(session: any, number: string): Promise<string | null> {
        const clean = number.toString().replace(/\D/g, '');
        if (clean.length < 10) return null;

        // Try Standard
        let jid = `${clean}@s.whatsapp.net`;
        let exists = await this.checkOnWhatsapp(session, jid);
        if (exists) return exists;

        // Brazil Logic (DDI 55)
        if (clean.startsWith('55')) {
            const ddd = clean.substring(2, 4);
            const rest = clean.substring(4);

            // Case 1: Has 8 digits, try adding 9
            if (rest.length === 8) {
                const newNum = `55${ddd}9${rest}@s.whatsapp.net`;
                exists = await this.checkOnWhatsapp(session, newNum);
                if (exists) return exists;
            }

            // Case 2: Has 9 digits, try removing it
            if (rest.length === 9 && rest.startsWith('9')) {
                const newNum = `55${ddd}${rest.substring(1)}@s.whatsapp.net`;
                exists = await this.checkOnWhatsapp(session, newNum);
                if (exists) return exists;
            }
        }

        return null;
    }

    private async checkOnWhatsapp(session: any, jid: string): Promise<string | null> {
        try {
            const [result] = await session.socket.onWhatsApp(jid);
            if (result && result.exists) {
                return result.jid;
            }
        } catch (e) { }
        return null;
    }

    private async checkSafetyValve(instanceName: string, campaignId: string) {
        if (this.consecutiveErrors >= 5) {
            const status = this.whatsappService.getStatus(instanceName);
            if (!status || status.status !== 'CONNECTED') {
                try {
                    await this.prisma.campaign.update({
                        where: { id: campaignId },
                        data: { status: 'FAILED' }
                    });
                } catch (e) { }
                throw new Error('EMERGENCY STOP: Campaign halted due to connection failure.');
            }
        }
    }
}

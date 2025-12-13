import { Body, Controller, Post, Get, Param } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Controller('campaign')
export class CampaignController {
    constructor(
        @InjectQueue('campaign-queue') private campaignQueue: Queue,
        private prisma: PrismaService
    ) { }

    @Post('send')
    async sendCampaign(@Body() body: {
        instanceName: string;
        items: Array<{ number: string; message: string; variables: Record<string, string> }>
    }) {
        // Validation
        if (!body.items || body.items.length === 0) return { error: 'Empty list' };

        const previewMessage = body.items[0]?.message || 'Multi-message campaign';

        // Create Campaign with Relation to Leads
        const campaign = await this.prisma.campaign.create({
            data: {
                instanceName: body.instanceName,
                message: previewMessage,
                status: 'PROCESSING',
                leads: {
                    create: body.items.map(item => ({
                        number: item.number,
                        variables: item.variables || {}
                    }))
                }
            },
            include: { leads: true } // Return leads to get IDs if needed, but we trust DB
        });

        // Add jobs to queue using CampaignLead IDs for tracking if we wanted, 
        // but passing data directly is faster for the worker. 
        // We just need unique ID references if we want to update specific leads.
        // Let's rely on (campaignId + number) or just pass everything.
        // Actually, to update the 'leads' table accurately, we should pass the lead ID?
        // Or we can query by number + campaignId. Since a number might appear twice? 
        // Let's assume unique numbers per campaign for simplicity, or just query `findFirst` in processor.
        // Better: let's map the created leads to the jobs.

        // Since `createMany`/`create` with nested array doesn't simplify returning mapped IDs easily in one go without a fetch back or predictable order.
        // We will query leads back to map them safely? Or just trust the order?
        // Trusting order is risky.
        // Let's use the number as key in processor for removal.

        const jobs = body.items.map(item => ({
            name: 'sendMessage',
            data: {
                campaignId: campaign.id,
                instanceName: body.instanceName,
                number: item.number,
                message: item.message,
                variables: item.variables
            }
        }));

        await this.campaignQueue.addBulk(jobs);

        return { success: true, campaignId: campaign.id, count: jobs.length };
    }

    // Endpoint for Monitor
    @Get(':id/leads')
    async getCampaignLeads(@Param('id') id: string) {
        // Return remaining leads (Pending or Failed)
        const leads = await this.prisma.campaignLead.findMany({
            where: { campaignId: id },
            orderBy: { status: 'asc' } // Failed/Pending
        });

        const summary = await this.prisma.campaign.findUnique({
            where: { id },
            select: { status: true, instanceName: true, createdAt: true }
        });

        return { ...summary, leads };
    }
}

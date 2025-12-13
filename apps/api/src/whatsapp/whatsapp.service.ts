import { Injectable, Logger, OnModuleInit, InternalServerErrorException } from '@nestjs/common';
import { WhatsappClient, WhatsappSessionConfig } from '@repo/wa-engine';
import { PrismaService } from '../prisma/prisma.service';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class WhatsappService implements OnModuleInit {
    private readonly logger = new Logger(WhatsappService.name);
    private sessions = new Map<string, WhatsappClient>();
    private pairingCodes = new Map<string, string>(); // Store codes

    constructor(private prisma: PrismaService) { }

    async onModuleInit() {
        // Load existing CONNECTED sessions on startup
        const instances = await this.prisma.instance.findMany({
            where: { status: 'CONNECTED' },
        });
        for (const instance of instances) {
            this.logger.log(`Restoring session: ${instance.name}`);
            await this.initSession(instance.name);
        }
    }

    async initSession(name: string, phoneNumber?: string): Promise<any> {
        if (this.sessions.has(name)) {
            const client = this.sessions.get(name);
            const status = client?.socket?.user ? 'CONNECTED' : 'CONNECTING';
            this.logger.log(`Session ${name} already exists. Status: ${status}`);
            return { status };
        }

        const cleanPhone = phoneNumber?.replace(/\D/g, ''); // Sanitization

        const sessionsDir = path.resolve(__dirname, '../../../../sessions'); // Store outside dist

        // Update DB to Connecting
        await this.prisma.instance.upsert({
            where: { name },
            update: { status: 'CONNECTING', phone: cleanPhone },
            create: { name, status: 'CONNECTING', phone: cleanPhone },
        });

        this.logger.log(`Initializing session: ${name} with phone: ${cleanPhone || 'None'}`);

        // Initialize Client immediately, don't wait for Promise resolution for the Request
        // The frontend will POLL for the status/code
        const config: WhatsappSessionConfig = {
            instanceName: name,
            sessionsDir,
            phoneNumber: cleanPhone, // Use sanitized phone
            printQR: false,
            onQR: async (qr) => {
                this.logger.log(`QR Code generated for ${name}`, 'WhatsappService');
            },
            onPairingCode: async (code) => {
                this.logger.log(`Pairing Code generated for ${name}: ${code}`, 'WhatsappService'); // Critical Log
                this.pairingCodes.set(name, code); // Save code map
            },
            onStatusChange: async (update) => {
                const { connection, lastDisconnect } = update;
                if (connection === 'open') {
                    this.logger.log(`Instance ${name} connected successfully!`);
                    this.pairingCodes.delete(name); // Clear code on success

                    const user = this.sessions.get(name)?.socket?.user;
                    const phone = user?.id ? user.id.split(':')[0] : undefined;

                    await this.prisma.instance.update({
                        where: { name },
                        data: { status: 'CONNECTED', phone },
                    });
                } else if (connection === 'close') {
                    this.logger.warn(`Instance ${name} disconnected. Reason: ${JSON.stringify(lastDisconnect?.error)}`);
                    await this.prisma.instance.update({
                        where: { name },
                        data: { status: 'DISCONNECTED' },
                    });
                }
            }
        };

        const client = new WhatsappClient(config);
        this.sessions.set(name, client);

        // Trigger init in background
        client.init().catch(error => {
            this.logger.error(`Failed to initialize session ${name}`, error.stack, 'WhatsappService');
        });

        // Return immediately
        return { status: 'INITIALIZING' };
    }

    getStatus(name: string) {
        const client = this.sessions.get(name);
        if (!client) return null;

        const pairingCode = this.pairingCodes.get(name);
        const isLoggedIn = !!client.socket?.user; // Check if really logged in

        return {
            status: isLoggedIn ? 'CONNECTED' : 'CONNECTING',
            pairingCode: isLoggedIn ? null : pairingCode, // Only show code if not logged in
            phone: client.socket?.user?.id?.split(':')[0]
        };
    }

    getSession(name: string) {
        return this.sessions.get(name);
    }

    getAllSessions() {
        return Array.from(this.sessions.keys());
    }

    async deleteSession(name: string) {
        this.logger.log(`Attempting to delete session: ${name}`);
        // 1. Stop Socket
        if (this.sessions.has(name)) {
            const client = this.sessions.get(name);
            client?.socket?.end(undefined);
            this.sessions.delete(name);
        }

        // 2. Clean Files
        const sessionsDir = path.resolve(__dirname, '../../../../sessions');
        const sessionPath = path.join(sessionsDir, name);
        if (fs.existsSync(sessionPath)) {
            try {
                fs.rmSync(sessionPath, { recursive: true, force: true });
                this.logger.log(`Files deleted for session: ${name}`);
            } catch (e) {
                this.logger.error(`Failed to delete files for ${name}`, e);
            }
        }

        // 3. Clean DB
        await this.prisma.instance.delete({
            where: { name }
        }).catch(e => {
            this.logger.warn(`Failed to delete instance record ${name}`, e);
        });

        this.logger.log(`Session ${name} deleted completely.`);
        return { status: 'DELETED' };
    }
}

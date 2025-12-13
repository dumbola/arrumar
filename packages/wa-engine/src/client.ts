import makeWASocket, {
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    WASocket,
    UserFacingSocketConfig,
    ConnectionState
} from '@whiskeysockets/baileys';
import { HttpsProxyAgent } from 'https-proxy-agent';
import pino from 'pino';
import { Boom } from '@hapi/boom';
import * as fs from 'fs';
import * as path from 'path';

export interface WhatsappSessionConfig {
    instanceName: string;
    sessionsDir: string;
    phoneNumber?: string;
    printQR?: boolean;
    onQR?: (qr: string) => void;
    onPairingCode?: (code: string) => void;
    onStatusChange?: (status: Partial<ConnectionState>) => void;
}

export class WhatsappClient {
    public socket: WASocket | undefined;
    private config: WhatsappSessionConfig;
    private logger = pino({ level: 'debug' });

    constructor(config: WhatsappSessionConfig) {
        this.config = config;
    }

    public async init() {
        try {
            if (!fs.existsSync(this.config.sessionsDir)) {
                fs.mkdirSync(this.config.sessionsDir, { recursive: true });
            }

            const sessionPath = path.join(this.config.sessionsDir, this.config.instanceName);
            const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
            const { version, isLatest } = await fetchLatestBaileysVersion();

            this.logger.info(`using WA v${version.join('.')}, isLatest: ${isLatest}`);

            // Proxy Configuration - Env Var or Undefined
            const proxyUrl = process.env.WA_PROXY_URL;
            let agent: any = undefined;

            if (proxyUrl) {
                // Hardcoded fallback for now if env not set is DANGEROUS, adhering to user request to REMOVE hardcoded.
                // If user wants default, they should set env var.
                agent = new HttpsProxyAgent(proxyUrl, {
                    rejectUnauthorized: false
                } as any);
                this.logger.info(`Using Proxy: ${proxyUrl}`);
            }

            const socketConfig: UserFacingSocketConfig = {
                version,
                logger: this.logger,
                printQRInTerminal: this.config.printQR || false,
                auth: {
                    creds: state.creds,
                    keys: makeCacheableSignalKeyStore(state.keys, this.logger),
                },
                agent,
                browser: ['Ubuntu', 'Chrome', '20.0.04'],
                generateHighQualityLinkPreview: true,
                connectTimeoutMs: 60000,
            };

            this.socket = makeWASocket(socketConfig);

            // Pairing Code Logic
            if (this.config.phoneNumber && !this.socket.authState.creds.registered) {
                setTimeout(async () => {
                    if (!this.socket) return;
                    try {
                        const code = await this.socket.requestPairingCode(this.config.phoneNumber!);
                        this.logger.info(`Pairing Code: ${code}`);
                        if (this.config.onPairingCode) {
                            this.config.onPairingCode(code);
                        }
                    } catch (err) {
                        this.logger.error('Failed to request pairing code', err);
                    }
                }, 2000);
            }

            this.socket.ev.on('creds.update', saveCreds);

            this.socket.ev.on('connection.update', (update) => {
                const { connection, lastDisconnect, qr } = update;

                if (qr && this.config.onQR) {
                    this.config.onQR(qr);
                }

                if (connection === 'close') {
                    const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
                    this.logger.info(`Connection closed due to ${lastDisconnect?.error}, reconnecting: ${shouldReconnect}`);

                    if (shouldReconnect) {
                        this.logger.info('Reconnecting in 5 seconds...');
                        setTimeout(() => {
                            this.init().catch(e => this.logger.error('Reconnection failed', e));
                        }, 5000);
                    } else {
                        this.logger.error('Session Logged Out. Delete session and restart.');
                    }
                } else if (connection === 'open') {
                    this.logger.info('Opened connection');
                }

                if (this.config.onStatusChange) {
                    this.config.onStatusChange(update);
                }
            });

            return this.socket;

        } catch (error) {
            this.logger.error('Fatal error initializing WhatsappClient', error);
            throw error;
        }
    }

    public async updateProfileName(name: string) {
        if (!this.socket) throw new Error('Socket not initialized');
        return await this.socket.updateProfileName(name);
    }

    public async updateProfilePicture(jid: string, content: Buffer | { url: string }) {
        if (!this.socket) throw new Error('Socket not initialized');
        return await this.socket.updateProfilePicture(jid, content);
    }
}

import { Module } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
    providers: [WhatsappService, PrismaService],
    exports: [WhatsappService],
})
export class WhatsappModule { }

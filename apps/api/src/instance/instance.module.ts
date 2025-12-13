import { Module } from '@nestjs/common';
import { InstanceController } from './instance.controller';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { PrismaService } from '../prisma/prisma.service';

@Module({
    imports: [WhatsappModule],
    controllers: [InstanceController],
    providers: [PrismaService],
})
export class InstanceModule { }

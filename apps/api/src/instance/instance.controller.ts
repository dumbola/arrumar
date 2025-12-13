import { Body, Controller, Get, Post, Delete, Param } from '@nestjs/common';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller('instance')
export class InstanceController {
    constructor(
        private readonly whatsappService: WhatsappService,
        private readonly prisma: PrismaService
    ) { }

    @Post('init')
    async initInstance(@Body() body: { name: string; phoneNumber?: string }) {
        // The service now returns a Promise that might reject, so standard async/await is correct.
        // NestJS Global Exception Filter will catch the InternalServerErrorException thrown by the service.
        return await this.whatsappService.initSession(body.name, body.phoneNumber);
    }

    @Get('list')
    async listInstances() {
        const instances = await this.prisma.instance.findMany();
        return instances;
    }

    @Get(':name/status')
    getStatus(@Param('name') name: string) {
        return this.whatsappService.getStatus(name);
    }

    @Delete(':name')
    async deleteInstance(@Param('name') name: string) {
        return await this.whatsappService.deleteSession(name);
    }
}

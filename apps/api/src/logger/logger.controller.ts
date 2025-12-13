import { Controller, Get, Delete, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('system-logs')
export class LoggerController {
    constructor(private readonly prisma: PrismaService) { }

    @Get()
    async getLogs(@Query('level') level?: string) {
        return await this.prisma.systemLog.findMany({
            where: level && level !== 'ALL' ? { level } : {},
            orderBy: { createdAt: 'desc' },
            take: 100
        });
    }

    @Delete()
    async clearLogs() {
        return await this.prisma.systemLog.deleteMany();
    }
}

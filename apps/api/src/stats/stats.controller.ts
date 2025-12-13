import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('stats')
export class StatsController {
    constructor(private prisma: PrismaService) { }

    @Get()
    async getStats() {
        const [
            totalInstances,
            activeInstances,
            totalCampaigns,
            // Simple approach for total messages: 
            // We don't have a messages table yet, so we'll mock or estimate from logs/campaigns.
            // Let's count completed campaigns and multiply by avg sizing or just count logs.
            logsCount
        ] = await Promise.all([
            this.prisma.instance.count(),
            this.prisma.instance.count({ where: { status: 'CONNECTED' } }),
            this.prisma.campaign.count(),
            this.prisma.systemLog.count({ where: { message: { contains: 'Sent to' } } })
        ]);

        // Chart Data: Group Logs by Date (Last 7 Days)
        // Since Prisma raw query is powerful, let's use JS for simplicity if volume is low, 
        // or just raw query if we assume Postgres.
        // Let's go with JS grouping on last 500 logs for now to avoid DB complexity in brevity.

        const lastLogs = await this.prisma.systemLog.findMany({
            where: {
                message: { contains: 'Sent to' },
                createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
            },
            select: { createdAt: true },
            take: 1000
        });

        const dayMap = new Map<string, number>();
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
        const today = new Date();

        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * 86400000);
            const key = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); // e.g. 12/12
            dayMap.set(key, 0);
        }

        lastLogs.forEach(log => {
            const key = log.createdAt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            if (dayMap.has(key)) dayMap.set(key, (dayMap.get(key) || 0) + 1);
        });

        const chartData = Array.from(dayMap.entries()).map(([name, value]) => ({ name, value }));

        return {
            totalInstances,
            activeInstances,
            totalCampaigns,
            totalMessages: logsCount,
            chartData
        };
    }
}

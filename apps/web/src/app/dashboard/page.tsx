'use client';

import { useState, useEffect } from 'react';
import { Activity, Users, AlertCircle, BarChart3, RefreshCcw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardStats {
    totalInstances: number;
    activeInstances: number;
    totalCampaigns: number;
    totalMessages: number;
    chartData: { name: string; value: number }[];
}

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    const API_URL = process.env.NEXT_PUBLIC_API_URL;

    useEffect(() => {
        if (!API_URL) return;
        fetch(`${API_URL}/stats`)
            .then(res => res.json())
            .then(data => {
                setStats(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [API_URL]);

    if (loading) {
        return <div className="p-8 text-white">Carregando Dashboard...</div>;
    }

    if (!stats) return <div className="p-8 text-text-muted">Falha ao carregar dados.</div>;

    const cards = [
        { label: 'Total de Envios', value: stats.totalMessages, icon: Activity, color: 'text-primary' },
        { label: 'Instâncias Online', value: `${stats.activeInstances}/${stats.totalInstances}`, icon: Users, color: 'text-blue-400' },
        { label: 'Campanhas', value: stats.totalCampaigns, icon: BarChart3, color: 'text-purple-400' },
        { label: 'Status do Sistema', value: 'Online', icon: RefreshCcw, color: 'text-green-400' },
    ];

    return (
        <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-3xl font-bold text-white tracking-tight">Cyber Dashboard</h1>
                <p className="text-text-muted mt-1">Analytics em tempo real.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {cards.map((stat, i) => (
                    <div key={i} className="bg-surface/50 backdrop-blur-md border border-border p-6 rounded-xl hover:border-zinc-600 transition-colors shadow-lg">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-text-muted text-sm font-bold uppercase tracking-wider">{stat.label}</span>
                            <stat.icon className={`w-5 h-5 ${stat.color} drop-shadow-[0_0_5px_rgba(255,255,255,0.3)]`} />
                        </div>
                        <div className="text-4xl font-black text-white tracking-tight">{stat.value}</div>
                    </div>
                ))}
            </div>

            {/* Main Chart */}
            <div className="bg-surface border border-border rounded-xl p-6 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-20 pointer-events-none">
                    <Activity className="w-32 h-32 text-primary" />
                </div>
                <div className="flex items-center justify-between mb-8 relative z-10">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-primary" />
                        Volume de Envios (7 Dias)
                    </h3>
                </div>

                <div className="h-96 w-full relative z-10">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.chartData}>
                            <defs>
                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#00e676" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#00e676" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                            <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                                itemStyle={{ color: '#00e676' }}
                                labelStyle={{ color: '#fff', marginBottom: '4px' }}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#00e676"
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorValue)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recent Activity Table (Mocked for Visuals, or could be fetched) */}
            <div className="bg-surface border border-border rounded-xl p-6">
                <h3 className="text-lg font-bold text-white mb-6">Atividade de Logs Recente</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-xs uppercase text-text-muted border-b border-border">
                            <tr>
                                <th className="px-4 py-3">Evento</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Horário</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-zinc-300">
                            {/* Using static rows for "Atividade Recente" as requested in prompt "Lista de Atividade Recente (table simples)" 
                               If user wants real logs here, we need another fetch. For now, matching the prompt's request for visual table. */}
                            <tr className="hover:bg-white/5 transition-colors">
                                <td className="px-4 py-3 font-medium text-white">Sistema Iniciado</td>
                                <td className="px-4 py-3"><span className="text-primary bg-primary/10 px-2 py-1 rounded text-xs font-bold">OK</span></td>
                                <td className="px-4 py-3 text-right font-mono text-xs opacity-70">Agora</td>
                            </tr>
                            <tr className="hover:bg-white/5 transition-colors">
                                <td className="px-4 py-3 font-medium text-white">Webhook Listener</td>
                                <td className="px-4 py-3"><span className="text-blue-400 bg-blue-500/10 px-2 py-1 rounded text-xs font-bold">ATIVO</span></td>
                                <td className="px-4 py-3 text-right font-mono text-xs opacity-70">Agora</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

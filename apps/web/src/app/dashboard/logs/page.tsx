'use client';

import { useState, useEffect } from 'react';
import { Eye, RefreshCw, Trash2, XCircle } from 'lucide-react';

interface SystemLog {
    id: string;
    level: string;
    message: string;
    context?: string;
    metadata?: any;
    createdAt: string;
}

export default function LogsPage() {
    const [logs, setLogs] = useState<SystemLog[]>([]);
    const [filter, setFilter] = useState('ALL');
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [selectedLog, setSelectedLog] = useState<SystemLog | null>(null);

    const API_URL = process.env.NEXT_PUBLIC_API_URL;

    const fetchLogs = async () => {
        if (!API_URL) return;
        try {
            const res = await fetch(`${API_URL}/system-logs?level=${filter}`);
            const data = await res.json();
            setLogs(data);
        } catch (e) {
            console.error(e);
        }
    };

    const clearLogs = async () => {
        if (!API_URL || !confirm('Clear ALL logs?')) return;
        await fetch(`${API_URL}/system-logs`, { method: 'DELETE' });
        fetchLogs();
    };

    useEffect(() => {
        fetchLogs();
        if (autoRefresh) {
            const interval = setInterval(fetchLogs, 3000);
            return () => clearInterval(interval);
        }
    }, [filter, autoRefresh, API_URL]);

    const getLevelColor = (level: string) => {
        switch (level) {
            case 'ERROR': return 'text-red-500';
            case 'WARN': return 'text-yellow-500';
            case 'INFO': return 'text-green-500';
            default: return 'text-blue-500';
        }
    };

    return (
        <div className="h-full flex flex-col bg-black text-green-500 font-mono p-4 rounded-lg shadow-2xl overflow-hidden border border-green-900">
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b border-green-900 pb-2 flex-shrink-0">
                <h1 className="text-xl font-bold flex items-center gap-2">
                    <Eye className="w-6 h-6" /> SYSTEM_OBSERVABILITY_MODE
                </h1>
                <div className="flex gap-4">
                    <div className="flex gap-2">
                        {['ALL', 'ERROR', 'WARN'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-3 py-1 rounded text-xs border ${filter === f ? 'bg-green-900 border-green-500 text-white' : 'border-green-900 text-green-700'}`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        className={`flex items-center gap-1 text-xs ${autoRefresh ? 'animate-pulse text-green-400' : 'text-gray-500'}`}
                    >
                        <RefreshCw className="w-3 h-3" /> LIVE_TAIL: {autoRefresh ? 'ON' : 'OFF'}
                    </button>
                    <button onClick={clearLogs} className="text-red-500 hover:text-red-400">
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Logs Table Area */}
            <div className="flex-1 overflow-hidden relative border border-green-900/30 rounded bg-green-900/5">
                <div className="absolute inset-0 overflow-auto scrollbar-thin scrollbar-thumb-green-900 pr-2">
                    <div className="min-w-full table md:table w-full">
                        {logs.map(log => (
                            <div
                                key={log.id}
                                onClick={() => setSelectedLog(log)}
                                className="flex flex-col md:flex-row items-start gap-2 p-2 hover:bg-green-900/20 cursor-pointer border-b border-green-900/30 text-xs md:text-sm font-mono transition-colors"
                            >
                                {/* Timestamp & Level */}
                                <div className="flex items-center gap-2 min-w-[180px] shrink-0 opacity-70">
                                    <span>[{new Date(log.createdAt).toLocaleTimeString()}]</span>
                                    <span className={`font-bold ${getLevelColor(log.level)}`}>{log.level}</span>
                                </div>

                                {/* Context */}
                                <div className="text-gray-500 w-32 shrink-0 truncate hidden md:block">
                                    [{log.context || 'System'}]
                                </div>

                                {/* Message - Critical Fix: min-w-0 + break-all */}
                                <div className="flex-1 min-w-0 text-gray-300 break-all whitespace-pre-wrap max-w-full">
                                    {log.message}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Detail Modal */}
            {selectedLog && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-8 z-50 backdrop-blur-sm">
                    <div className="bg-black border border-green-500 p-6 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(0,255,0,0.2)]">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className={`text-2xl font-bold ${getLevelColor(selectedLog.level)}`}>LOG_DETAILS // {selectedLog.level}</h2>
                            <button onClick={() => setSelectedLog(null)}><XCircle className="w-6 h-6 text-gray-500 hover:text-white" /></button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-gray-500 text-xs uppercase">Message</label>
                                <p className="text-white text-lg break-all whitespace-pre-wrap font-mono">{selectedLog.message}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-gray-500 text-xs uppercase">Context</label>
                                    <p className="text-green-400">{selectedLog.context || 'N/A'}</p>
                                </div>
                                <div>
                                    <label className="text-gray-500 text-xs uppercase">Timestamp</label>
                                    <p className="text-green-400">{new Date(selectedLog.createdAt).toLocaleString()}</p>
                                </div>
                            </div>
                            {selectedLog.metadata && (
                                <div>
                                    <label className="text-gray-500 text-xs uppercase">Metadata / Stack Trace</label>
                                    <pre className="mt-2 p-4 bg-gray-900 text-green-300 rounded text-xs overflow-x-auto whitespace-pre-wrap border border-green-900/50">
                                        {JSON.stringify(selectedLog.metadata, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

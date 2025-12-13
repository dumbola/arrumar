'use client';

import { useState, useEffect } from 'react';
import { Upload, Trash2, Smartphone, ChevronLeft, ChevronRight, FileSpreadsheet, Play, Pause, Activity } from 'lucide-react';
import { API_URL } from '@/lib/api';
import * as XLSX from 'xlsx';

// Markdown Helper
const parseMarkdown = (text: string) => {
    const parts = text.split(/(\*.*?\*|_.*?_|~.*?~|```.*?```)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('*') && part.endsWith('*')) return <strong key={idx} className="font-bold text-white">{part.slice(1, -1)}</strong>;
        if (part.startsWith('_') && part.endsWith('_')) return <em key={idx} className="italic text-zinc-300">{part.slice(1, -1)}</em>;
        if (part.startsWith('~') && part.endsWith('~')) return <span key={idx} className="line-through text-zinc-400">{part.slice(1, -1)}</span>;
        if (part.startsWith('```') && part.endsWith('```')) return <code key={idx} className="bg-black/30 px-1 rounded text-xs font-mono text-primary">{part.slice(3, -3)}</code>;
        return <span key={idx} className="text-zinc-200 whitespace-pre-wrap">{part}</span>;
    });
};

export default function SenderPage() {
    const [instances, setInstances] = useState<any[]>([]);
    const [selectedInstance, setSelectedInstance] = useState('');
    const [messages, setMessages] = useState<string[]>(['']);
    const [previewIndex, setPreviewIndex] = useState(0);
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(false);

    // CSV logic
    const [csvRows, setCsvRows] = useState<any[][]>([]);
    const [maxCols, setMaxCols] = useState(0);

    // Monitoring
    const [campaignId, setCampaignId] = useState<string | null>(null);
    const [leads, setLeads] = useState<any[]>([]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const savedMsgs = localStorage.getItem('sender_messages');
            if (savedMsgs) try { setMessages(JSON.parse(savedMsgs)); } catch { }

            const savedInst = localStorage.getItem('sender_instance');
            if (savedInst) setSelectedInstance(savedInst);
        }
        refreshInstances();
    }, []);

    // Polling Logic for Monitor
    useEffect(() => {
        if (!campaignId) return;

        const poll = setInterval(async () => {
            try {
                const res = await fetch(`${API_URL}/campaign/${campaignId}/leads`);
                const data = await res.json();

                // If the campaign is marked as completed (backend logic) AND no leads returned (all deleted or just failed left?)
                // Actually backend logic: success -> deleted, failure -> status FAILED.
                // So if only FAILED remains, and campaign status is COMPLETED or FAILED, we stop?
                // Or we just show what's there.

                setLeads(data.leads || []);

                if (data.status === 'COMPLETED') {
                    // Check if only FAILED remains or empty
                    const pending = data.leads.filter((l: any) => l.status === 'PENDING');
                    if (pending.length === 0) {
                        setStatus('Disparo Finalizado!');
                        // We do NOT clear campaignId automatically so user can see the failures.
                    }
                }
            } catch (e) { console.error(e); }
        }, 2000);

        return () => clearInterval(poll);
    }, [campaignId]);


    const refreshInstances = () => {
        fetch(`${API_URL}/instance/list`)
            .then(res => res.json())
            .then(data => setInstances(data.filter((i: any) => i.status === 'CONNECTED')))
            .catch(() => setStatus('API Offline'));
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('sender_messages', JSON.stringify(messages));
            localStorage.setItem('sender_instance', selectedInstance);
        }
    }, [messages, selectedInstance]);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const data: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
            const clean = data.filter(row => row.length > 0 && row[0]);

            // Detect Max Columns
            let m = 0;
            clean.forEach(r => { if (r.length > m) m = r.length; });
            setMaxCols(m);
            setCsvRows(clean);
        };
        reader.readAsBinaryString(file);
    };

    const handleSend = async () => {
        if (!selectedInstance || csvRows.length === 0) return alert('Configure a campanha.');
        setLoading(true);
        setStatus('Enviando...');

        try {
            const items = csvRows.map(row => {
                const number = String(row[0]).replace(/\D/g, '');
                const variables: Record<string, string> = {};
                for (let i = 1; i < row.length; i++) variables[`var${i}`] = String(row[i] || '');
                return { number, message: messages[Math.floor(Math.random() * messages.length)], variables };
            }).filter(i => i.number.length > 8);

            const res = await fetch(`${API_URL}/campaign/send`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ instanceName: selectedInstance, items })
            });

            if (res.ok) {
                const d = await res.json();
                setStatus(`Job Iniciado: ${d.campaignId}`);
                setCampaignId(d.campaignId); // Start polling
                setCsvRows([]); // Clear CSV preview, now we watch the Monitor
            }
        } catch (e) { setStatus('Erro no envio'); }
        setLoading(false);
    };

    // UI Helpers
    const updateMsg = (i: number, v: string) => { const n = [...messages]; n[i] = v; setMessages(n); };
    const getPreview = () => {
        let txt = messages[previewIndex] || '';
        // If csv loaded, use it. If not, use first monitor lead?
        if (csvRows.length > 0) {
            const row = csvRows[0];
            for (let i = 1; i < Math.max(row.length, maxCols); i++) {
                txt = txt.replace(new RegExp(`{var${i}}`, 'g'), String(row[i] || ''));
            }
        }
        return txt;
    };

    return (
        <div className="flex flex-col xl:flex-row h-screen gap-6 p-6 overflow-hidden">

            {/* EDITOR AREA */}
            <div className="flex-1 flex flex-col gap-6 overflow-y-auto pr-2 pb-20">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Novo Disparo</h1>
                        <p className="text-text-muted text-sm">Configure sua campanha em massa.</p>
                    </div>
                    <select
                        className="w-64 bg-surface border border-border rounded-lg p-3 text-white outline-none focus:border-primary"
                        onChange={e => setSelectedInstance(e.target.value)}
                        value={selectedInstance}
                    >
                        <option value="">Selecione Instância...</option>
                        {instances.map(i => <option key={i.id} value={i.name}>{i.name}</option>)}
                    </select>
                </div>

                {/* MODE SWITCHER: CSV EDITOR or CAMPAIGN MONITOR */}
                {!campaignId ? (
                    // --- CSV Editor ---
                    <div className="bg-surface border border-border rounded-xl flex flex-col overflow-hidden group hover:border-zinc-700 transition-colors">
                        <div className="bg-[#27272a] p-3 flex justify-between items-center">
                            <div className="flex gap-2">
                                <span className="text-sm font-bold text-text-muted flex items-center gap-2">
                                    <FileSpreadsheet className="w-4 h-4" /> Console de Dados ({csvRows.length} linhas)
                                </span>
                                {csvRows.length > 0 && <button onClick={() => setCsvRows([])} className="text-xs text-danger hover:underline">Limpar</button>}
                            </div>
                            <label className="cursor-pointer bg-primary hover:bg-primary-dark text-black px-4 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-2">
                                <Upload className="w-3 h-3" /> Importar
                                <input type="file" accept=".xlsx,.csv" className="hidden" onChange={handleFileUpload} />
                            </label>
                        </div>

                        {/* Fixed Height Console with Scroll */}
                        <div className="h-[400px] overflow-y-auto bg-black/20 relative">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="text-xs uppercase bg-black/40 text-text-muted sticky top-0 backdrop-blur-sm z-10 border-b border-border">
                                    <tr>
                                        <th className="px-4 py-2 w-16 text-center">#</th>
                                        <th className="px-4 py-2 w-40">Número</th>
                                        {Array.from({ length: Math.max(maxCols - 1, 3) }).map((_, i) => (
                                            <th key={i} className="px-4 py-2 text-primary font-mono opacity-70">{`{var${i + 1}}`}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/30 text-text-muted font-mono text-xs">
                                    {csvRows.map((r, i) => (
                                        <tr key={i} className="hover:bg-white/5 transition-colors">
                                            <td className="px-4 py-2 text-center text-zinc-600">{i + 1}</td>
                                            <td className="px-4 py-2 text-white">{r[0]}</td>
                                            {Array.from({ length: Math.max(maxCols - 1, 3) }).map((_, c) => (
                                                <td key={c} className="px-4 py-2">{r[c + 1] || '-'}</td>
                                            ))}
                                        </tr>
                                    ))}
                                    {csvRows.length === 0 && (
                                        <tr><td colSpan={10} className="p-8 text-center italic opacity-50">Nenhum arquivo carregado.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    // --- Monitor ---
                    <div className="bg-surface border border-primary/30 rounded-xl flex flex-col overflow-hidden shadow-[0_0_20px_rgba(0,230,118,0.05)]">
                        <div className="bg-primary/5 p-3 flex justify-between items-center border-b border-primary/10">
                            <div className="flex items-center gap-2">
                                <Activity className="w-4 h-4 text-primary animate-pulse" />
                                <span className="text-sm font-bold text-white">
                                    Monitorando Campanha
                                </span>
                            </div>
                            <button onClick={() => setCampaignId(null)} className="text-xs text-text-muted hover:text-white underline">Voltar para Editor (Nova)</button>
                        </div>
                        <div className="h-[400px] overflow-y-auto bg-black/20 relative">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="text-xs uppercase bg-black/40 text-text-muted sticky top-0 z-10 border-b border-border">
                                    <tr>
                                        <th className="px-4 py-2">Número</th>
                                        <th className="px-4 py-2">Status</th>
                                        <th className="px-4 py-2">Info</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border/30 text-xs font-mono">
                                    {leads.map((l: any) => (
                                        <tr key={l.id} className={l.status === 'FAILED' ? 'bg-red-500/10 text-red-400' : 'text-zinc-400'}>
                                            <td className="px-4 py-2">{l.number}</td>
                                            <td className="px-4 py-2 font-bold">{l.status}</td>
                                            <td className="px-4 py-2 opacity-70">{l.error || '-'}</td>
                                        </tr>
                                    ))}
                                    {leads.length === 0 && (
                                        <tr><td colSpan={3} className="p-10 text-center text-primary font-bold">Todos os Envios Concluídos com Sucesso!</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Messages */}
                {!campaignId && <div className="flex flex-col gap-4">
                    <div className="flex justify-between items-end">
                        <h3 className="text-sm font-bold text-white">Mensagens (Rotação)</h3>
                        <button onClick={() => setMessages([...messages, ''])} className="text-xs text-primary hover:underline font-bold">+ Nova Variação</button>
                    </div>

                    <div className="grid gap-4">
                        {messages.map((msg, idx) => (
                            <div key={idx} className="bg-surface border border-border rounded-xl p-4 relative group hover:border-zinc-600 transition-colors">
                                <div className="flex justify-between mb-2">
                                    <span className="text-[10px] font-mono bg-black/30 text-text-muted px-2 py-0.5 rounded">MSG #{idx + 1}</span>
                                    {messages.length > 1 && (
                                        <button onClick={() => { const n = [...messages]; n.splice(idx, 1); setMessages(n); }} className="text-zinc-500 hover:text-danger">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                                <textarea
                                    className="w-full h-24 bg-transparent resize-none outline-none text-white text-sm placeholder:text-zinc-700 font-sans"
                                    placeholder="Olá {var1}!..."
                                    value={msg}
                                    onChange={e => updateMsg(idx, e.target.value)}
                                />
                            </div>
                        ))}
                    </div>
                </div>}

                <div className="mt-auto pt-4 pb-8">
                    {!campaignId && <button
                        onClick={handleSend}
                        disabled={loading}
                        className="w-full py-4 bg-primary hover:bg-primary-dark text-black font-bold rounded-xl text-lg shadow-[0_0_25px_rgba(0,230,118,0.2)] hover:shadow-[0_0_35px_rgba(0,230,118,0.4)] transition-all uppercase tracking-wide disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-3"
                    >
                        {loading ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                        {loading ? 'Processando Fila...' : 'Iniciar Machine Gun'}
                    </button>}
                    {status && <p className="text-center text-xs text-text-muted mt-2 font-mono">{status}</p>}
                </div>
            </div>

            {/* PREVIEW STICKY */}
            <div className="w-[380px] hidden xl:flex flex-col justify-center sticky top-0 h-full">
                <div className="bg-black rounded-[2.5rem] p-3 shadow-2xl border-[4px] border-surface shadow-black relative">
                    {/* Notch */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-black rounded-b-xl z-20"></div>

                    <div className="w-full h-[650px] bg-whatsapp-bg rounded-[2rem] overflow-hidden flex flex-col relative">
                        {/* WA Header */}
                        <div className="bg-whatsapp-header h-16 flex items-end px-4 pb-2 shadow z-10">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-zinc-600 flex items-center justify-center text-white"><Smartphone className="w-4 h-4" /></div>
                                <div>
                                    <div className="text-sm font-semibold text-white leading-tight">{selectedInstance || 'Previsão'}</div>
                                    <div className="text-[10px] text-zinc-400">online</div>
                                </div>
                            </div>
                        </div>
                        {/* Chat */}
                        <div className="flex-1 p-4 bg-opacity-10 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-fixed">
                            <div className="flex flex-col gap-2 pt-4">
                                <div className="self-end max-w-[85%] bg-whatsapp-sent p-2 px-3 rounded-lg rounded-tr-none shadow">
                                    <div className="text-sm text-white leading-relaxed whitespace-pre-wrap">
                                        {messages[previewIndex] ? parseMarkdown(getPreview()) : <span className="opacity-50 italic">Escreva...</span>}
                                    </div>
                                    <div className="text-right text-[9px] text-zinc-300 mt-1 flex justify-end gap-1">
                                        10:00 <span className="text-blue-400">✓✓</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="absolute -bottom-12 left-0 right-0 flex justify-center gap-4">
                        <button onClick={() => setPreviewIndex(i => i > 0 ? i - 1 : messages.length - 1)} className="p-2 rounded-full bg-surface hover:bg-zinc-700 text-white"><ChevronLeft /></button>
                        <span className="text-white py-2 font-mono">{previewIndex + 1} / {messages.length}</span>
                        <button onClick={() => setPreviewIndex(i => i < messages.length - 1 ? i + 1 : 0)} className="p-2 rounded-full bg-surface hover:bg-zinc-700 text-white"><ChevronRight /></button>
                    </div>
                </div>
            </div>
        </div>
    );
}

'use client';

import { useState, useEffect } from 'react';
import { Plus, Wifi, WifiOff, Trash2, Smartphone, UserCog, Save, X, Image as ImageIcon, Upload } from 'lucide-react';
import { API_URL } from '@/lib/api';

interface Instance {
    id: string;
    name: string;
    phone: string | null;
    status: string;
    updatedAt: string;
}

export default function ConnectionsPage() {
    const [instances, setInstances] = useState<Instance[]>([]);
    const [form, setForm] = useState({ name: '', phone: '' });
    const [pairingCode, setPairingCode] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Identity Modal State
    const [identityModal, setIdentityModal] = useState<string | null>(null); // holds instance name
    const [identityForm, setIdentityForm] = useState({ name: '', status: '', imageBase64: '' });
    const [uploadPreview, setUploadPreview] = useState<string | null>(null);

    const refresh = async () => {
        try {
            const res = await fetch(`${API_URL}/instance/list`);
            const data = await res.json();
            setInstances(data);

            const connecting = data.filter((i: Instance) => i.status === 'CONNECTING');
            if (connecting.length) {
                for (const c of connecting) {
                    const statusRes = await fetch(`${API_URL}/instance/${c.name}/status`).then(r => r.json());
                    if (statusRes.pairingCode) setPairingCode(statusRes.pairingCode);
                }
            }
        } catch { }
    };

    useEffect(() => {
        refresh();
        const t = setInterval(refresh, 2000);
        return () => clearInterval(t);
    }, []);

    const create = async () => {
        if (!form.name || !form.phone) return;
        setLoading(true);
        setPairingCode(null);
        await fetch(`${API_URL}/instance/init`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: form.name, phoneNumber: form.phone })
        });
        setLoading(false);
        refresh();
    };

    const remove = async (name: string) => {
        if (confirm(`Excluir ${name}?`)) {
            await fetch(`${API_URL}/instance/${name}`, { method: 'DELETE' });
            refresh();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const base64 = reader.result as string;
            setUploadPreview(base64);
            setIdentityForm(prev => ({ ...prev, imageBase64: base64 }));
        };
        reader.readAsDataURL(file);
    };

    const saveIdentity = async () => {
        if (!identityModal) return;

        try {
            if (identityForm.name) {
                await fetch(`${API_URL}/instance/${identityModal}/update-name`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: identityForm.name })
                });
            }
            if (identityForm.status) {
                await fetch(`${API_URL}/instance/${identityModal}/update-status`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: identityForm.status })
                });
            }
            if (identityForm.imageBase64) {
                await fetch(`${API_URL}/instance/${identityModal}/update-picture`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image: identityForm.imageBase64 })
                });
            }
            alert('Perfil Atualizado com Sucesso!');
            setIdentityModal(null);
        } catch (e) {
            alert('Erro ao atualizar perfil.');
        }
    };

    return (
        <div className="p-8 max-w-[1600px] mx-auto space-y-8 animate-in fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-border pb-6 gap-6">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Conexões</h1>
                    <p className="text-text-muted mt-1">Gerencie seus gateways WhatsApp.</p>
                </div>
                <div className="flex gap-2 bg-surface p-1.5 rounded-xl border border-border shadow-lg">
                    <input
                        placeholder="Nome"
                        className="bg-background px-3 py-2 rounded-lg text-white text-sm outline-none focus:ring-1 focus:ring-primary border border-transparent"
                        value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                    <input
                        placeholder="55..."
                        className="bg-background px-3 py-2 rounded-lg text-white text-sm outline-none focus:ring-1 focus:ring-primary border border-transparent w-32 font-mono"
                        value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                    />
                    <button onClick={create} disabled={loading} className="bg-primary hover:bg-primary-dark text-black px-4 py-2 rounded-lg font-bold text-sm transition-all disabled:opacity-50">
                        {loading ? '...' : <Plus className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Modal Pairing */}
            {pairingCode && (
                <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-surface border border-primary/20 p-8 rounded-2xl max-w-md w-full shadow-[0_0_50px_rgba(0,230,118,0.1)] text-center relative">
                        <button onClick={() => setPairingCode(null)} className="absolute top-4 right-4 text-zinc-500 hover:text-white">✕</button>
                        <h3 className="text-2xl font-bold text-white mb-2">Código de Pareamento</h3>
                        <p className="text-text-muted mb-6 text-sm">Digite no seu WhatsApp</p>
                        <div className="bg-background p-6 rounded-xl border border-border mb-6">
                            <div className="text-5xl font-mono font-black text-primary tracking-widest drop-shadow-[0_0_10px_rgba(0,230,118,0.5)]">
                                {pairingCode.match(/.{1,4}/g)?.join('-')}
                            </div>
                        </div>
                        <button onClick={() => navigator.clipboard.writeText(pairingCode)} className="text-primary text-sm font-bold hover:underline">
                            Copiar Código
                        </button>
                    </div>
                </div>
            )}

            {/* Modal Identity */}
            {identityModal && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-surface border border-border p-6 rounded-xl max-w-md w-full shadow-2xl relative">
                        <button onClick={() => setIdentityModal(null)} className="absolute top-4 right-4 text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
                        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><UserCog className="w-5 h-5 text-primary" /> Identidade: {identityModal}</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-text-muted uppercase">Nome de Exibição (Pushname)</label>
                                <input
                                    className="w-full bg-background border border-border rounded p-2 text-white mt-1 focus:border-primary outline-none"
                                    placeholder="Ex: Suporte Empresa"
                                    value={identityForm.name}
                                    onChange={e => setIdentityForm({ ...identityForm, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-text-muted uppercase">Recado (Status)</label>
                                <input
                                    className="w-full bg-background border border-border rounded p-2 text-white mt-1 focus:border-primary outline-none"
                                    placeholder="Ex: Disponível"
                                    value={identityForm.status}
                                    onChange={e => setIdentityForm({ ...identityForm, status: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-text-muted uppercase mb-1 block">Foto de Perfil</label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-800 border-2 border-border flex items-center justify-center relative group">
                                        {uploadPreview ? (
                                            <img src={uploadPreview} className="w-full h-full object-cover" />
                                        ) : (
                                            <ImageIcon className="w-6 h-6 text-zinc-600" />
                                        )}
                                    </div>
                                    <label className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded text-sm cursor-pointer flex items-center gap-2 transition-colors">
                                        <Upload className="w-3 h-3" /> Carregar Imagem
                                        <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                    </label>
                                </div>
                            </div>
                            <button onClick={saveIdentity} className="w-full bg-primary hover:bg-primary-dark text-black font-bold py-3 rounded-lg flex items-center justify-center gap-2 mt-2">
                                <Save className="w-4 h-4" /> Salvar Perfil
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {instances.map(inst => {
                    const online = inst.status === 'CONNECTED';
                    return (
                        <div key={inst.name} className={`bg-surface border rounded-xl p-6 relative group transition-all hover:border-zinc-600 ${online ? 'border-primary/30 shadow-[0_0_15px_rgba(0,230,118,0.05)]' : 'border-danger/20'}`}>
                            <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                {online && (
                                    <button onClick={() => { setIdentityModal(inst.name); setIdentityForm({ name: '', status: '', imageBase64: '' }); setUploadPreview(null); }} className="text-zinc-500 hover:text-white" title="Configurar Identidade">
                                        <UserCog className="w-4 h-4" />
                                    </button>
                                )}
                                <button onClick={() => remove(inst.name)} className="text-zinc-500 hover:text-danger" title="Excluir">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex items-center gap-4 mb-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${online ? 'bg-primary/10 text-primary' : 'bg-danger/10 text-danger'}`}>
                                    {online ? <Wifi className="w-6 h-6" /> : <WifiOff className="w-6 h-6" />}
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">{inst.name}</h3>
                                    <div className="flex items-center gap-1.5 mt-1">
                                        <div className={`w-2 h-2 rounded-full ${online ? 'bg-primary shadow-[0_0_8px_#00e676]' : 'bg-danger'}`}></div>
                                        <span className={`text-[10px] uppercase font-bold ${online ? 'text-primary' : 'text-danger'}`}>{inst.status}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="pt-4 border-t border-border">
                                <p className="text-xs text-text-muted uppercase font-bold">Número</p>
                                <p className="font-mono text-white text-lg">{inst.phone || '---'}</p>
                            </div>
                        </div>
                    )
                })}
                {!loading && instances.length === 0 && (
                    <div className="col-span-full py-12 flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl text-text-muted opacity-50">
                        <Smartphone className="w-12 h-12 mb-2" />
                        <p>Sem conexões</p>
                    </div>
                )}
            </div>
        </div>
    );
}

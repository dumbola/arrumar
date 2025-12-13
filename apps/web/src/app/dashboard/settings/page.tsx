'use client';

import { Save } from 'lucide-react';

export default function SettingsPage() {
    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-8 tracking-tight">Configurações do Sistema</h1>

            <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
                {/* Section 1 */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-white border-b border-border pb-2">Geral</h2>
                    <div className="grid gap-4">
                        <div>
                            <label className="block text-sm font-medium text-text-muted mb-1">Nome da Empresa</label>
                            <input type="text" defaultValue="Minha Empresa SaaS" className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-muted mb-1">Fuso Horário</label>
                            <select className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-white focus:border-primary outline-none">
                                <option>América/São_Paulo (GMT-3)</option>
                                <option>UTC</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Section 2 */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-white border-b border-border pb-2">Integrações & API</h2>
                    <div className="grid gap-4">
                        <div>
                            <label className="block text-sm font-medium text-text-muted mb-1">Webhook Global URL</label>
                            <input type="url" placeholder="https://seu-sistema.com/webhook" className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-white focus:border-primary outline-none placeholder:text-zinc-700 font-mono text-sm" />
                            <p className="text-xs text-text-muted mt-1">Receba eventos de todas as instâncias nesta URL.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-text-muted mb-1">Master API Key</label>
                            <div className="flex gap-2">
                                <input type="password" value="sk_live_xxxxxxxxxxxxxxxx" readOnly className="flex-1 bg-surface border border-border rounded-lg px-4 py-2.5 text-text-muted font-mono text-sm opacity-50 cursor-not-allowed" />
                                <button className="px-4 py-2 bg-surface border border-border text-white rounded-lg hover:border-zinc-500 transition-colors text-sm font-medium">Gerar Nova</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end pt-6">
                    <button className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-black px-6 py-3 rounded-lg font-bold transition-all shadow-[0_0_20px_rgba(0,230,118,0.2)] hover:shadow-[0_0_30px_rgba(0,230,118,0.4)]">
                        <Save className="w-5 h-5" />
                        Salvar Alterações
                    </button>
                </div>
            </form>
        </div>
    );
}

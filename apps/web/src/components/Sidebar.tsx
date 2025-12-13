'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Smartphone, Send, ScrollText, Settings, User } from 'lucide-react';

export function Sidebar() {
    const pathname = usePathname();

    const menuItems = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Conexões', href: '/dashboard/connections', icon: Smartphone },
        { name: 'Sender Pro', href: '/dashboard/sender', icon: Send },
        { name: 'Logs (God Mode)', href: '/dashboard/logs', icon: ScrollText },
        { name: 'Configurações', href: '/dashboard/settings', icon: Settings },
    ];

    return (
        <aside className="fixed inset-y-0 left-0 z-50 w-72 bg-surface border-r border-border flex flex-col transition-all duration-300">
            {/* Header */}
            <div className="h-16 flex items-center px-6 border-b border-border gap-3">
                <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                    <Send className="w-5 h-5 text-primary" />
                </div>
                <span className="font-bold text-lg tracking-tight text-white">Super Disparo</span>
            </div>

            {/* Nav */}
            <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
                {menuItems.map((item) => {
                    const isActive = pathname === item.href;
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                                ${isActive
                                    ? 'bg-surface-hover text-white shadow-[inset_3px_0_0_0_#00e676]'
                                    : 'text-text-muted hover:text-white hover:bg-surface-hover'
                                }
                            `}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-text-muted group-hover:text-white'}`} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-border bg-black/20">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center border border-border">
                        <User className="w-5 h-5 text-text-muted" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-sm font-bold text-white">Admin</span>
                        <span className="text-[10px] text-primary uppercase font-bold tracking-wider">Pro License</span>
                    </div>
                </div>
            </div>
        </aside>
    );
}

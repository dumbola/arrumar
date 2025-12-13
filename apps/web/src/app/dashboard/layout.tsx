import { Sidebar } from '../../components/Sidebar';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-background text-text-main flex">
            {/* Sidebar Fixa */}
            <Sidebar />

            {/* Conteúdo Principal com Margem a Esquerda */}
            <main className="flex-1 pl-72 transition-all duration-300">
                <div className="p-8 h-screen overflow-y-auto scrollbar-thin">
                    {children}
                </div>
            </main>
        </div>
    );
}

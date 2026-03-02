'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    LayoutDashboard,
    ArrowDownToLine,
    ArrowUpFromLine,
    CalendarClock,
    BarChart3,
    TrendingUp,
    FileText,
    ChevronLeft,
    ChevronRight,
    Menu,
    X,
    Download,
    RefreshCw,
    Package,
    UserCheck,
    Star,
    Users,
    AlertCircle,
} from 'lucide-react';

import { useApp } from '@/contexts/AppContext';
import BackupModal from '@/components/ui/BackupModal';

interface NavItem {
    href: string;
    label: string;
    icon: React.ReactNode;
}

const mainNavItems: NavItem[] = [
    { href: '/', label: 'Visão Geral', icon: <LayoutDashboard size={20} /> },
    { href: '/recebimento', label: 'Recebimento', icon: <ArrowDownToLine size={20} /> },
    { href: '/expedicao', label: 'Expedição', icon: <ArrowUpFromLine size={20} /> },
    { href: '/programacao', label: 'Programação', icon: <CalendarClock size={20} /> },
    { href: '/dash-recebimento', label: 'Dash Recebimento', icon: <BarChart3 size={20} /> },
    { href: '/dash-expedicao', label: 'Dash Expedição', icon: <TrendingUp size={20} /> },
    { href: '/relatorios', label: 'Relatórios', icon: <FileText size={20} /> },
];


const hrNavItems: NavItem[] = [
    { href: '/presenca', label: 'Presença', icon: <UserCheck size={20} /> },
    { href: '/desempenho', label: 'Desempenho', icon: <Star size={20} /> },
    { href: '/advertencia', label: 'Advertência', icon: <AlertCircle size={20} /> },
];

export default function Sidebar() {
    const pathname = usePathname();
    const { state } = useApp();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openBackup, setOpenBackup] = useState(false);

    const isActive = (href: string) => {
        if (href === '/') return pathname === '/';
        return pathname.startsWith(href);
    };

    const sidebarContent = (
        <>
            {/* Logo area */}
            <div className={cn(
                'flex items-center px-4 h-16 border-b border-slate-700/50',
                collapsed ? 'justify-center' : 'gap-3'
            )}>
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-red-500 to-red-600 shadow-lg shadow-red-500/20">
                    <span className="text-white text-xs font-black">TCL</span>
                </div>
                {!collapsed && (
                    <div className="flex flex-col">
                        <span className="text-white font-bold text-sm tracking-wide">TCL SEMP</span>
                        <span className="text-slate-400 text-[10px] uppercase tracking-widest">Logística</span>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
                <div className="space-y-1">
                    {mainNavItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group',
                                collapsed && 'justify-center px-2',
                                isActive(item.href)
                                    ? 'bg-emerald-500/15 text-emerald-400 shadow-sm'
                                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                            )}
                            title={collapsed ? item.label : undefined}
                        >
                            <span className={cn(
                                'flex-shrink-0 transition-colors',
                                isActive(item.href) ? 'text-emerald-400' : 'text-slate-400 group-hover:text-white'
                            )}>
                                {item.icon}
                            </span>
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    ))}
                </div>

                {/* Seção RH/Colaboradores mais abaixo */}
                <div className="pt-10 space-y-1">
                    {hrNavItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group',
                                collapsed && 'justify-center px-2',
                                isActive(item.href)
                                    ? 'bg-emerald-500/15 text-emerald-400 shadow-sm'
                                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                            )}
                            title={collapsed ? item.label : undefined}
                        >
                            <span className={cn(
                                'flex-shrink-0 transition-colors',
                                isActive(item.href) ? 'text-emerald-400' : 'text-slate-400 group-hover:text-white'
                            )}>
                                {item.icon}
                            </span>
                            {!collapsed && <span>{item.label}</span>}
                        </Link>
                    ))}
                </div>
            </nav>

            {/* Bottom section */}
            <div className={cn(
                'px-3 py-4 border-t border-slate-700/50 space-y-2',
                collapsed && 'px-2'
            )}>
                {/* Colaboradores button */}
                <Link
                    href="/colaboradores"
                    className={cn(
                        'flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-700/60 hover:text-white transition-all',
                        collapsed && 'justify-center px-2',
                        isActive('/colaboradores') && 'bg-emerald-500/15 text-emerald-400'
                    )}
                    title="Colaboradores"
                >
                    <Users size={16} />
                    {!collapsed && <span>Colaboradores</span>}
                </Link>

                {/* Products button */}
                <Link
                    href="/produtos"
                    className={cn(
                        'flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-700/60 hover:text-white transition-all',
                        collapsed && 'justify-center px-2',
                        isActive('/produtos') && 'bg-emerald-500/15 text-emerald-400'
                    )}
                    title="Gestão de Produtos"
                >
                    <Package size={16} />
                    {!collapsed && <span>Produtos</span>}
                </Link>

                {/* Backup button */}

                <button
                    onClick={() => setOpenBackup(true)}
                    className={cn(
                        'flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-700/60 hover:text-white transition-all',
                        collapsed && 'justify-center px-2'
                    )}
                    title="Exportar Backup"
                >
                    <Download size={16} />
                    {!collapsed && <span>Backup</span>}
                </button>

                {/* Last refresh */}
                {!collapsed && state.lastRefresh && (
                    <div className="flex items-center gap-2 px-3 text-[10px] text-slate-500">
                        <RefreshCw size={10} className="animate-spin-slow" />
                        <span>Atualizado: {state.lastRefresh.toLocaleTimeString('pt-BR')}</span>
                    </div>
                )}

                {/* Collapse button (desktop only) */}
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="hidden lg:flex items-center justify-center w-full px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-700/60 hover:text-white transition-all"
                >
                    {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
            </div>
        </>
    );

    return (
        <>
            {/* Mobile hamburger */}
            <button
                onClick={() => setMobileOpen(true)}
                className="fixed top-3 left-3 z-50 lg:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-slate-800 text-white shadow-lg"
            >
                <Menu size={20} />
            </button>

            {/* Mobile overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Mobile sidebar */}
            <aside
                className={cn(
                    'fixed top-0 left-0 z-50 h-screen w-64 bg-slate-900 flex flex-col transition-transform duration-300 lg:hidden',
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                )}
            >
                <button
                    onClick={() => setMobileOpen(false)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white"
                >
                    <X size={20} />
                </button>
                {sidebarContent}
            </aside>

            {/* Desktop sidebar */}
            <aside
                className={cn(
                    'hidden lg:flex flex-col h-screen bg-slate-900 border-r border-slate-800 transition-all duration-300 flex-shrink-0',
                    collapsed ? 'w-[68px]' : 'w-60'
                )}
            >
                {sidebarContent}
            </aside>

            <BackupModal
                isOpen={openBackup}
                onClose={() => setOpenBackup(false)}
            />
        </>
    );
}

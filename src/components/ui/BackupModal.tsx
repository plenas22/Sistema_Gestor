'use client';

import React from 'react';
import { X, Calendar, Download, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BackupModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function BackupModal({ isOpen, onClose }: BackupModalProps) {
    const [loading, setLoading] = React.useState(false);
    const [status, setStatus] = React.useState<'idle' | 'success' | 'error'>('idle');
    const [message, setMessage] = React.useState('');

    if (!isOpen) return null;

    const handleBackup = async (period: 'atual' | 'anterior') => {
        setLoading(true);
        setStatus('idle');
        setMessage('');

        try {
            const response = await fetch('/api/backup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ period }),
            });

            const data = await response.json();

            if (response.ok) {
                setStatus('success');
                setMessage(`Backup do mês ${period === 'atual' ? 'atual' : 'anterior'} enviado com sucesso para plen.clean@gmail.com!`);
                setTimeout(() => {
                    onClose();
                    setStatus('idle');
                    setMessage('');
                }, 3000);
            } else {
                throw new Error(data.message || 'Erro ao processar backup');
            }
        } catch (error: any) {
            setStatus('error');
            setMessage(error.message || 'Falha na conexão com o servidor');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-5 flex items-center justify-between border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                            <Download size={22} />
                        </div>
                        <div>
                            <h3 className="text-white font-bold tracking-tight">Exportar Backup</h3>
                            <p className="text-slate-400 text-xs mt-0.5">Escolha o período para exportação</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    {status === 'idle' ? (
                        <>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                O backup será gerado em formato <strong className="text-slate-900">.xls (Excel)</strong> contendo as guias <span className="text-emerald-600 font-semibold italic">Inbound</span> e <span className="text-blue-600 font-semibold italic">Outbound</span>, e enviado diretamente para o e-mail configurado.
                            </p>

                            <div className="grid grid-cols-1 gap-3 pt-2">
                                <button
                                    onClick={() => handleBackup('atual')}
                                    disabled={loading}
                                    className="group relative flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 transition-all text-left disabled:opacity-50"
                                >
                                    <div className="w-10 h-10 rounded-lg bg-slate-100 group-hover:bg-emerald-500 group-hover:text-white flex items-center justify-center text-slate-500 transition-colors">
                                        <Calendar size={20} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-sm font-bold text-slate-800 group-hover:text-emerald-700">Mês Atual</div>
                                        <div className="text-[10px] text-slate-500 group-hover:text-emerald-600/70">Do dia 01 até hoje</div>
                                    </div>
                                    <Send size={16} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
                                </button>

                                <button
                                    onClick={() => handleBackup('anterior')}
                                    disabled={loading}
                                    className="group relative flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-all text-left disabled:opacity-50"
                                >
                                    <div className="w-10 h-10 rounded-lg bg-slate-100 group-hover:bg-blue-500 group-hover:text-white flex items-center justify-center text-slate-500 transition-colors">
                                        <Calendar size={20} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="text-sm font-bold text-slate-800 group-hover:text-blue-700">Mês Anterior</div>
                                        <div className="text-[10px] text-slate-500 group-hover:text-blue-600/70">Relatório fechado do mês passado</div>
                                    </div>
                                    <Send size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className={cn(
                            "flex flex-col items-center justify-center py-6 px-4 text-center space-y-3 rounded-xl",
                            status === 'success' ? "bg-emerald-50" : "bg-red-50"
                        )}>
                            {status === 'success' ? (
                                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                                    <CheckCircle2 size={32} />
                                </div>
                            ) : (
                                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                                    <AlertCircle size={32} />
                                </div>
                            )}
                            <h4 className={cn(
                                "font-bold text-lg",
                                status === 'success' ? "text-emerald-800" : "text-red-800"
                            )}>
                                {status === 'success' ? "Sucesso!" : "Ocorreu um erro"}
                            </h4>
                            <p className={cn(
                                "text-sm",
                                status === 'success' ? "text-emerald-600" : "text-red-600"
                            )}>
                                {message}
                            </p>
                            {status === 'error' && (
                                <button
                                    onClick={() => setStatus('idle')}
                                    className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                                >
                                    Tentar Novamente
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    {loading && (
                        <div className="flex items-center gap-2 ml-4 text-emerald-600 font-medium text-sm animate-pulse">
                            <Send size={14} />
                            Enviando backup...
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

'use client';

import React, { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SuccessModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    message: string;
    autoCloseTime?: number;
}

export default function SuccessModal({
    isOpen,
    onClose,
    title = 'Sucesso!',
    message,
    autoCloseTime = 3000
}: SuccessModalProps) {
    useEffect(() => {
        if (isOpen && autoCloseTime > 0) {
            const timer = setTimeout(() => {
                onClose();
            }, autoCloseTime);
            return () => clearTimeout(timer);
        }
    }, [isOpen, onClose, autoCloseTime]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
            <div
                className={cn(
                    "bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden",
                    "animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
                )}
            >
                {/* Content */}
                <div className="p-8 flex flex-col items-center text-center">
                    <div className="relative mb-6">
                        {/* Pulse effect */}
                        <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                        <div className="relative w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 size={48} strokeWidth={2.5} />
                        </div>
                    </div>

                    <h3 className="text-2xl font-bold text-slate-800 mb-2">{title}</h3>
                    <p className="text-slate-600 mb-8 leading-relaxed">
                        {message}
                    </p>

                    <button
                        onClick={onClose}
                        className={cn(
                            "w-full py-3.5 px-6 rounded-2xl font-bold transition-all active:scale-95",
                            "bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-200"
                        )}
                    >
                        Entendido
                    </button>
                </div>

                {/* Top Close Button (Optional) */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                    <X size={20} />
                </button>
            </div>
        </div>
    );
}

'use client';

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

export default function SplashScreen() {
    const [progress, setProgress] = useState(0);
    const [visible, setVisible] = useState(true);
    const [fadeOut, setFadeOut] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 100) {
                    clearInterval(interval);
                    return 100;
                }
                return prev + 4;
            });
        }, 80);

        const fadeTimer = setTimeout(() => setFadeOut(true), 4200);
        const hideTimer = setTimeout(() => setVisible(false), 4800);

        return () => {
            clearInterval(interval);
            clearTimeout(fadeTimer);
            clearTimeout(hideTimer);
        };
    }, []);

    if (!visible) return null;

    return (
        <div
            className={cn(
                'fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-900 transition-opacity duration-600',
                fadeOut ? 'opacity-0' : 'opacity-100'
            )}
        >
            {/* Animated rings */}
            <div className="relative mb-8">
                {/* Bordas e animações em vermelho */}
                <div className="absolute inset-0 w-28 h-28 rounded-full border-4 border-red-600/20 animate-ping" />
                <div className="absolute inset-0 w-28 h-28 rounded-full border-4 border-red-600/10 animate-pulse" />
                {/* Fundo do logo em gradiente vermelho */}
                <div className="relative flex items-center justify-center w-28 h-28 rounded-2xl bg-gradient-to-br from-red-600 to-red-500 shadow-2xl shadow-red-600/30">
                    <span className="text-white text-4xl font-black tracking-tighter">TCL</span>
                </div>
            </div>

            {/* Brand */}
            <h1 className="text-3xl font-bold text-white tracking-wider mb-1">
                TCL <span className="text-red-500">SEMP</span>
            </h1>
            {/* Tagline em vermelho escuro para combinar com o padrão TCL */}
            <p className="text-red-500 text-sm mb-8 tracking-widest uppercase font-semibold">
                Time to GO BIG
            </p>

            {/* Progress bar */}
            <div className="w-64 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                {/* Barra de progresso preenchendo em vermelho */}
                <div
                    className="h-full rounded-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-100 ease-out"
                    style={{ width: `${progress}%` }}
                />
            </div>
            <p className="text-slate-500 text-xs mt-3">
                Carregando sistema... {progress}%
            </p>
        </div>
    );
}   
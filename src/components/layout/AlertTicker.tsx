'use client';

import React from 'react';
import { useApp } from '@/contexts/AppContext';

export default function AlertTicker() {
    const { state } = useApp();
    const { alerts } = state;

    if (!alerts || alerts.length === 0) return null;

    // Duplicate alerts for seamless loop
    const tickerItems = [...alerts, ...alerts];

    return (
        <div className="w-full bg-slate-800 text-white overflow-hidden h-9 flex items-center relative">
            {/* Gradient fade edges */}
            <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-slate-800 to-transparent z-10" />
            <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-800 to-transparent z-10" />

            {/* Scrolling content */}
            <div className="flex animate-ticker whitespace-nowrap">
                {tickerItems.map((alert, index) => (
                    <span
                        key={`${alert.id}-${index}`}
                        className="inline-flex items-center mx-8 text-sm"
                    >
                        <span
                            className={`inline-block w-2 h-2 rounded-full mr-2 ${alert.type === 'critical'
                                ? 'bg-red-500 animate-pulse'
                                : alert.type === 'warning' || alert.type === 'avarias'
                                    ? 'bg-amber-400'
                                    : 'bg-blue-400'
                                }`}
                        />
                        {alert.type === 'avarias' ? (
                            // Ícone em amber, texto "Avaria(s) Registrada(s)" em vermelho
                            <span>
                                <span className="text-amber-200">{alert.message.split(' Avaria')[0]} </span>
                                <span className="text-red-400 font-semibold">Avaria{alert.message.split(' Avaria')[1]}</span>
                            </span>
                        ) : (
                            <span className={
                                alert.type === 'critical'
                                    ? 'text-white font-semibold'
                                    : alert.type === 'warning'
                                        ? 'text-amber-200'
                                        : 'text-blue-200'
                            }>
                                {alert.message}
                            </span>
                        )}
                    </span>
                ))}
            </div>
        </div>
    );
}

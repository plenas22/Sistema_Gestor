import React from 'react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    color?: string;
    bgColor?: string;
    suffix?: string;
    trend?: 'up' | 'down' | 'neutral';
    className?: string;
}

export default function KpiCard({
    label,
    value,
    icon,
    color = 'text-emerald-600',
    bgColor = 'bg-emerald-50',
    suffix,
    className,
}: KpiCardProps) {
    return (
        <div
            className={cn(
                'flex items-center gap-4 p-6 bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow duration-300',
                className
            )}
        >
            <div className={cn('flex items-center justify-center w-11 h-11 rounded-lg', bgColor)}>
                <span className={cn(color)}>{icon}</span>
            </div>
            <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wide truncate">
                    {label}
                </span>
                <div className="flex items-baseline gap-1">
                    <span className={cn('text-xl font-bold', color)}>
                        {typeof value === 'number' ? value.toLocaleString('pt-BR') : value}
                    </span>
                    {suffix && (
                        <span className="text-xs text-slate-400 font-medium">{suffix}</span>
                    )}
                </div>
            </div>
        </div>
    );
}

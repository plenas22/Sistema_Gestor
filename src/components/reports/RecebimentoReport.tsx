'use client';

import React, { useMemo, useState } from 'react';
import {
    Package,
    Clock,
    AlertTriangle,
    CheckCircle,
    Calendar,
    Users,
    MapPin,
    BarChart2,
    XCircle,
    Target,
    Box,
    AlertOctagon,
    Droplets,
    Zap,
    Star,
    Maximize,
    ArrowLeft,
    Mail,
    Loader2
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { InboundRecord, SLAStatus } from '@/types/logistics';
import { isDAT } from '@/lib/calculations';

// Componente de Sucesso Customizado
const SuccessModal = ({ isOpen, onClose, message, theme = 'green' }: {
    isOpen: boolean,
    onClose: () => void,
    message: string,
    theme?: 'green' | 'orange' | 'purple'
}) => {
    if (!isOpen) return null;

    const themes = {
        green: {
            bg: 'bg-emerald-50',
            text: 'text-emerald-600',
            border: 'border-emerald-100',
            button: 'bg-emerald-600 hover:bg-emerald-700',
            icon: 'text-emerald-500'
        },
        orange: {
            bg: 'bg-orange-50',
            text: 'text-orange-600',
            border: 'border-orange-100',
            button: 'bg-orange-600 hover:bg-orange-700',
            icon: 'text-orange-500'
        },
        purple: {
            bg: 'bg-purple-50',
            text: 'text-purple-600',
            border: 'border-purple-100',
            button: 'bg-purple-600 hover:bg-purple-700',
            icon: 'text-purple-500'
        }
    };

    const activeTheme = themes[theme];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-300">
                <div className={`${activeTheme.bg} p-8 flex justify-center`}>
                    <div className="bg-white rounded-full p-4 shadow-sm relative group">
                        <CheckCircle size={48} className={`${activeTheme.icon} group-hover:scale-110 transition-transform`} />
                        <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${activeTheme.bg}`}></div>
                    </div>
                </div>
                <div className="p-6 text-center">
                    <h3 className="text-xl font-black text-slate-800 mb-2 uppercase tracking-tight">Sucesso!</h3>
                    <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                        {message}
                    </p>
                    <button
                        onClick={onClose}
                        className={`w-full py-3 rounded-xl text-white font-bold shadow-lg shadow-emerald-200/50 transition-all active:scale-95 ${activeTheme.button}`}
                    >
                        ENTENDI
                    </button>
                </div>
            </div>
        </div>
    );
};

// Componente KPI
const KpiCard = ({ title, value, meta, status, icon: Icon, color = "blue", rightValue, rightLabel }: {
    title: string,
    value: string,
    meta: React.ReactNode,
    status: string,
    icon: any,
    color?: string,
    rightValue?: string,
    rightLabel?: string
}) => {
    const colorClasses: Record<string, string> = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        red: "bg-red-50 text-red-600 border-red-100",
        green: "bg-emerald-50 text-emerald-600 border-emerald-200",
        orange: "bg-orange-50 text-orange-600 border-orange-200",
        purple: "bg-purple-50 text-purple-600 border-purple-100",
        gray: "bg-slate-50 text-slate-600 border-slate-100",
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 relative overflow-hidden group hover:shadow-md transition-all h-full">
            <div className={`w-8 h-8 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <Icon size={16} />
            </div>

            <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                    <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1 truncate">{title}</h3>
                    <div className="text-xl font-bold text-slate-800 tracking-tight">{value}</div>
                    <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                        {meta}
                    </div>
                </div>

                {rightValue && (
                    <div className="text-center pl-4 border-l border-slate-50">
                        <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">{rightLabel}</h3>
                        <div className="text-[22px] font-bold text-purple-600">{rightValue}</div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Componente Gráfico de Pareto
const ParetoChartVisual = ({ data }: { data: any[] }) => {
    const maxTotal = Math.max(...data.map(d => d.total), 1) * 1.1;

    return (
        <div className="w-full">
            {/* Legenda */}
            <div className="flex justify-end gap-3 text-[11px] font-bold text-slate-500 mb-4 flex-wrap">
                <div className="flex items-center gap-1"><div className="w-2 h-2 bg-red-500 rounded-sm"></div> Urgente</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 bg-amber-400 rounded-sm"></div> Atenção</div>
                <div className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-400 rounded-sm"></div> Monitorar</div>
                <div className="flex items-center gap-1"><div className="w-3 h-0.5 bg-indigo-500"></div> % Acumulada</div>
            </div>

            <div className="relative w-full h-[420px] mb-2">
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10" preserveAspectRatio="none">
                    <polyline
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="3"
                        vectorEffect="non-scaling-stroke"
                        points={data.map((d, i) => `${(i + 0.5) * (100 / data.length)},${100 - d.percent}`).join(' ')}
                    />
                </svg>

                <div className="flex h-full items-end justify-between gap-2 relative z-0">
                    {data.map((d, idx) => {
                        const heightPct = (d.total / maxTotal) * 100;
                        const barColor = d.statusColor === 'red' ? 'bg-red-500' : d.statusColor === 'yellow' ? 'bg-amber-400' : 'bg-emerald-400';

                        return (
                            <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                                <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] p-2 rounded z-20 whitespace-nowrap pointer-events-none text-center shadow-lg">
                                    <div className="font-bold">{d.name}</div>
                                    <div className="flex justify-center gap-3 mt-1">
                                        <span className="text-slate-300">Total: <span className="text-white">{d.total}</span></span>
                                        <span className="text-indigo-300">Acum: <span className="text-white">{d.percent}%</span></span>
                                    </div>
                                </div>

                                <div
                                    className="absolute w-2 h-2 bg-white border-2 border-indigo-500 rounded-full z-20 pointer-events-none"
                                    style={{ bottom: `calc(${d.percent}% - 4px)` }}
                                ></div>

                                <span className="text-[10px] font-bold text-slate-600 mb-1">{d.total}</span>

                                <div className={`w-full max-w-[40px] rounded-t-sm opacity-90 group-hover:opacity-100 transition-all ${barColor}`} style={{ height: `${heightPct}%` }}></div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex justify-between gap-2 px-1 border-t border-slate-100 pt-2 mb-4">
                {data.map((d, idx) => {
                    const labelX = d.name.split(' ')[0];
                    return (
                        <div key={idx} className="flex-1 text-[9px] text-slate-500 font-bold text-center truncate" title={d.name}>
                            {labelX}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const ConferenteTable = ({ data }: { data: any[] }) => {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
                <thead className="text-[10px] text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                    <tr>
                        <th className="px-3 py-3 rounded-tl-lg">Conferente</th>
                        <th className="px-3 py-3 text-center">Volume</th>
                        <th className="px-3 py-3 text-center">T. Médio</th>
                        <th className="px-3 py-3 text-center">SLA</th>
                        <th className="px-3 py-3 text-center text-red-500" title="Avarias"><AlertOctagon size={14} className="inline mx-auto" /></th>
                        <th className="px-3 py-3 text-center text-blue-500" title="Molhadura"><Droplets size={14} className="inline mx-auto" /></th>
                        <th className="px-3 py-3 text-center text-purple-500" title="Fastlog"><Users size={14} className="inline mx-auto" /></th>
                        <th className="px-3 py-3 text-right rounded-tr-lg">Avaliação</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((row, idx) => (
                        <tr key={idx} className="bg-white border-b border-slate-50 hover:bg-slate-50 transition-colors text-xs">
                            <td className="px-3 py-2.5 font-bold text-slate-700">{row.name}</td>
                            <td className="px-3 py-2.5 text-center font-medium">{row.volume.toLocaleString()}</td>
                            <td className="px-3 py-2.5 text-center font-mono">{row.tempo}</td>
                            <td className="px-3 py-2.5 text-center">
                                <span className={`px-2 py-0.5 rounded font-bold ${row.sla >= 90 ? 'bg-emerald-100 text-emerald-700' :
                                    row.sla >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                                    }`}>
                                    {row.sla}%
                                </span>
                            </td>
                            <td className="px-3 py-2.5 text-center font-bold text-red-600 bg-red-50/30">{row.avarias}</td>
                            <td className="px-3 py-2.5 text-center font-bold text-blue-600 bg-blue-50/30">{row.molhadura}</td>
                            <td className="px-3 py-2.5 text-center font-bold text-purple-600 bg-purple-50/30">{row.fastlog}</td>
                            <td className="px-3 py-2.5 text-right">
                                <div className="flex justify-end gap-0.5 text-yellow-400">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={12} fill={i < row.stars ? "currentColor" : "none"} className={i < row.stars ? "" : "text-slate-200"} />
                                    ))}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const LocationRow = ({ label, count, percent, color, alert }: any) => (
    <div className="w-full">
        <div className="flex justify-between text-xs mb-1.5">
            <span className="font-bold text-slate-700 uppercase tracking-wide">{label}</span>
            <span className="font-bold text-slate-600">{count} und <span className="text-slate-400 font-normal">({percent}%)</span></span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 mb-1.5">
            <div className={`h-2 rounded-full ${color}`} style={{ width: `${percent}%` }}></div>
        </div>
        <div className="text-[10px] text-slate-500 flex items-start gap-1.5 bg-slate-50 p-1.5 rounded">
            <AlertTriangle size={12} className="text-amber-500 shrink-0 mt-0.5" />
            <span className="leading-tight">{alert}</span>
        </div>
    </div>
);

interface RecebimentoReportProps {
    data: InboundRecord[];
    onBack: () => void;
}

export default function RecebimentoReport({ data: rawData, onBack }: RecebimentoReportProps) {
    const [timeRange, setTimeRange] = useState<'HOJE' | 'SEMANA' | 'MÊS'>('MÊS');
    const [sendingEmail, setSendingEmail] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [modalMessage, setModalMessage] = useState('');

    const handleEmailReport = async () => {
        const element = document.getElementById('report-content');
        if (!element) return;

        try {
            setSendingEmail(true);

            // html-to-image is much more robust than html2canvas for modern CSS
            const dataUrl = await toPng(element, {
                backgroundColor: '#f8fafc',
                quality: 0.95,
                cacheBust: true,
                filter: (node: any) => {
                    const exclusionClasses = ['no-print'];
                    // Use optional chaining and check if classList exists (it's an element)
                    return !exclusionClasses.some(cls =>
                        node.classList && node.classList.contains(cls)
                    );
                }
            });

            const response = await fetch('/api/email-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    image: dataUrl,
                    reportName: 'Recebimento',
                    period: timeRange
                })
            });

            const result = await response.json();
            if (response.ok) {
                setModalMessage(result.message);
                setShowSuccess(true);
            } else {
                alert('Erro: ' + result.message);
            }
        } catch (error) {
            console.error('Error sending email:', error);
            alert('Erro ao processar o relatório.');
        } finally {
            setSendingEmail(false);
        }
    };

    const data = useMemo(() => {
        return rawData.filter(r => {
            const dateStr = r.dataProg || r.createdAt || '';
            if (!dateStr) return false;

            // Robust local date parsing
            const parseLocalDate = (s: string) => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
                    const [y, m, d] = s.split('-').map(Number);
                    return new Date(y, m - 1, d);
                }
                return new Date(s);
            };

            const date = parseLocalDate(dateStr);
            const now = new Date();

            if (timeRange === 'HOJE') {
                return date.getFullYear() === now.getFullYear() &&
                    date.getMonth() === now.getMonth() &&
                    date.getDate() === now.getDate();
            }
            if (timeRange === 'SEMANA') {
                const oneWeekAgo = new Date();
                oneWeekAgo.setDate(now.getDate() - 7);
                // Reset time for comparison
                oneWeekAgo.setHours(0, 0, 0, 0);
                const compareDate = new Date(date);
                compareDate.setHours(0, 0, 0, 0);
                return compareDate >= oneWeekAgo;
            }
            // DEFAULT: MÊS (current month)
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        }).filter(r => !isDAT(r));
    }, [rawData, timeRange]);

    const stats = useMemo(() => {
        const totalQty = data.reduce((sum, r) => sum + (r.qtyPecas || 0), 0);
        const totalAvarias = data.reduce((sum, r) => sum + (r.avarias || 0), 0);
        const totalMolhadura = data.reduce((sum, r) => sum + (r.molhadura || 0), 0);
        const totalFastlog = data.reduce((sum, r) => sum + (r.fastlog || 0), 0);
        const totalContainers = new Set(data.filter(r => r.idContainer).map(r => r.idContainer)).size;

        const validTempo = data.filter(r => r.tempoGasto > 0);
        const avgTempo = validTempo.length > 0
            ? Math.round(validTempo.reduce((sum, r) => sum + r.tempoGasto, 0) / validTempo.length)
            : 0;

        const formatMinutes = (mins: number) => {
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        };

        // SLA calculation based on statusSLA: Total "Dentro do Prazo" / Total Records
        // Using lowercase includes for robustness as records might have different casing or spaces
        const withinSLA = data.filter(r => (r.statusSLA || '').toString().toLowerCase().includes('dentro')).length;
        const outsideSLA = data.filter(r => (r.statusSLA || '').toString().toLowerCase().includes('fora')).length;
        const totalRecords = data.length || 1;
        const slaPct = Math.round((withinSLA / totalRecords) * 100);

        // Pareto data (Fixed categories: Avarias, Molhadura, Fastlog)
        const paretoArr = [
            { name: 'Avarias', total: totalAvarias },
            { name: 'Molhadura', total: totalMolhadura },
            { name: 'Fastlog', total: totalFastlog }
        ].sort((a, b) => b.total - a.total);

        const paretoTotal = paretoArr.reduce((sum, d) => sum + d.total, 0);
        let runningTotal = 0;
        const paretoData = paretoArr.map((d, idx) => {
            runningTotal += d.total;
            const percent = paretoTotal > 0 ? Math.round((runningTotal / paretoTotal) * 100) : 0;
            return {
                ...d,
                percent,
                statusColor: percent <= 50 ? 'red' : percent <= 80 ? 'yellow' : 'green'
            };
        });

        // Data for "Top 10 Produtos com Mais Avarias" (Horizontal Bars)
        const productAvarias: Record<string, number> = {};
        data.forEach(r => {
            if (r.avarias > 0) {
                const prod = r.descricao || r.modelo || 'Sem Descrição';
                productAvarias[prod] = (productAvarias[prod] || 0) + r.avarias;
            }
        });

        const topProductsAvarias = Object.entries(productAvarias)
            .map(([label, count]) => ({
                label,
                count,
                percent: Math.round((count / (totalAvarias || 1)) * 100)
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10)
            .map((item, index) => {
                // Dynamic colors based on gravity (position in Top 10)
                let color = 'bg-indigo-500'; // Default
                if (index < 3) color = 'bg-red-500';      // Top 3: Critical
                else if (index < 6) color = 'bg-orange-500'; // Top 4-6: Warning
                else color = 'bg-amber-400';             // Others: Attention

                return { ...item, color };
            });

        // Conferentes data
        const confStats: Record<string, any> = {};
        data.forEach(r => {
            if (!r.conferente) return;
            if (!confStats[r.conferente]) {
                confStats[r.conferente] = { name: r.conferente, volume: 0, tempoTotal: 0, tempoCount: 0, avarias: 0, molhadura: 0, fastlog: 0 };
            }
            const s = confStats[r.conferente];
            s.volume += (r.qtyPecas || 0);
            s.avarias += (r.avarias || 0);
            s.molhadura += (r.molhadura || 0);
            s.fastlog += (r.fastlog || 0);
            if (r.tempoGasto > 0) {
                s.tempoTotal += r.tempoGasto;
                s.tempoCount++;
            }
        });

        const conferentesData = Object.values(confStats).map(s => {
            const issues = (s.avarias || 0) + (s.molhadura || 0) + (s.fastlog || 0);
            const slaVal = s.volume > 0 ? Math.max(0, Math.round(((s.volume - issues) / s.volume) * 100)) : 0;

            return {
                name: s.name,
                volume: s.volume,
                tempo: s.tempoCount > 0 ? formatMinutes(Math.round(s.tempoTotal / s.tempoCount)) : '00:00',
                sla: slaVal,
                avarias: s.avarias,
                molhadura: s.molhadura,
                fastlog: s.fastlog,
                stars: Math.max(1, Math.min(5, Math.ceil((slaVal / 100) * 5)))
            };
        }).sort((a: any, b: any) => b.volume - a.volume);

        // Location data
        const avInicio = data.reduce((sum, r) => sum + (r.avInicio || 0), 0);
        const avMeio = data.reduce((sum, r) => sum + (r.avMeio || 0), 0);
        const avFinal = data.reduce((sum, r) => sum + (r.avFinal || 0), 0);
        const locTotal = avInicio + avMeio + avFinal || 1;

        return {
            totalQty,
            totalAvarias,
            totalMolhadura,
            totalFastlog,
            totalContainers,
            avgTempo: formatMinutes(avgTempo),
            slaPct,
            withinSLA,
            outsideSLA,
            paretoData,
            topProductsAvarias,
            conferentesData,
            locationData: [
                { label: 'Início', count: avInicio, percent: Math.round((avInicio / locTotal) * 100), color: 'bg-emerald-500', alert: avInicio > locTotal * 0.4 ? 'Alta concentração de Avarias no início.' : 'Avarias normal no início.' },
                { label: 'Meio', count: avMeio, percent: Math.round((avMeio / locTotal) * 100), color: 'bg-orange-300', alert: avMeio > locTotal * 0.4 ? 'Alta concentração de Avarias no meio.' : 'Avarias normal no meio.' },
                { label: 'Final', count: avFinal, percent: Math.round((avFinal / locTotal) * 100), color: 'bg-red-400', alert: avFinal > locTotal * 0.4 ? 'Alta concentração de Avarias no fundo.' : 'Avarias normal no fundo.' },
            ]
        };
    }, [data]);

    return (
        <div id="report-content" className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-6 rounded-2xl">

            {/* Header */}
            <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2 no-print">
                        <button
                            onClick={onBack}
                            className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <span className="text-slate-400">Voltar para relatórios</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                        <Package className="text-indigo-600" size={28} />
                        Relatório de Recebimento
                    </h1>
                </div>

                <div className="flex items-center gap-3 no-print self-end md:self-center">
                    <button
                        onClick={handleEmailReport}
                        disabled={sendingEmail}
                        className={`flex items-center gap-2 px-4 py-2 bg-white text-slate-700 font-bold text-[10px] rounded-lg border border-slate-200 shadow-sm transition-all hover:bg-slate-50 disabled:opacity-50`}
                    >
                        {sendingEmail ? (
                            <Loader2 size={16} className="animate-spin text-indigo-500" />
                        ) : (
                            <Mail size={16} className="text-indigo-500" />
                        )}
                        {sendingEmail ? 'ENVIANDO...' : 'ENVIAR POR EMAIL'}
                    </button>

                    <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                        {(['HOJE', 'SEMANA', 'MÊS'] as const).map((r) => (
                            <button
                                key={r}
                                onClick={() => setTimeRange(r)}
                                className={`px-4 py-2 text-[10px] font-bold rounded-md transition-all ${timeRange === r
                                    ? 'bg-indigo-600 text-white shadow-md scale-105'
                                    : 'text-slate-500 hover:bg-slate-50'
                                    }`}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
                <KpiCard
                    title="Qtde Recebida"
                    value={stats.totalQty.toLocaleString()}
                    meta="Total de Peças"
                    rightLabel="Container"
                    rightValue={stats.totalContainers.toString()}
                    status="good"
                    icon={Package}
                    color="green"
                />
                <KpiCard title="Avarias Totais" value={stats.totalAvarias.toString()} meta="Identificadas na Carga" status={stats.totalAvarias < 200 ? "good" : "bad"} icon={AlertOctagon} color="red" />
                <KpiCard title="Molhadura" value={stats.totalMolhadura.toString()} meta="Identificadas na Carga" status={stats.totalMolhadura < 10 ? "good" : "bad"} icon={Droplets} color="blue" />
                <KpiCard title="Fastlog" value={stats.totalFastlog.toString()} meta="Causado por" status={stats.totalFastlog === 0 ? "good" : "bad"} icon={Users} color="purple" />
                <KpiCard title="Tempo Médio" value={stats.avgTempo} meta="Média por Container" status="ok" icon={Clock} color="orange" />
                <KpiCard
                    title="Taxa SLA (%)"
                    value={stats.slaPct + '%'}
                    meta={
                        <div className="flex flex-wrap gap-1 font-bold text-[8px] mt-0.5">
                            <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full border border-emerald-200">
                                {stats.withinSLA} - DENTRO DO PRAZO
                            </span>
                            <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full border border-red-200">
                                {stats.outsideSLA} - FORA DO PRAZO
                            </span>
                        </div>
                    }
                    status={stats.slaPct >= 90 ? "good" : "bad"}
                    icon={Target}
                    color="gray"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                {/* Gráfico de Pareto (Visual) */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                    <div className="flex justify-between items-center mb-2">
                        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                            <BarChart2 size={16} className="text-indigo-500" />
                            Pareto (Avarias, Molhadura, Fastlog)
                        </h2>
                        <div className="text-[10px] bg-slate-100 px-2 py-1 rounded font-bold text-slate-600">
                            Volume Total: {stats.totalQty.toLocaleString()} pçs
                        </div>
                    </div>

                    <ParetoChartVisual data={stats.paretoData} />

                    <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-800 flex items-center gap-2">
                        <div className="bg-white p-1 rounded-full shrink-0"><Target size={12} className="text-red-500" /></div>
                        <span><strong>Foco de Ação:</strong> Os tipos acima representam a maior parte das avarias. Atuar imediatamente nos itens críticos.</span>
                    </div>
                </div>

                {/* Top 10 Produtos com Mais Avarias */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                    <h2 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                        <Box size={16} className="text-indigo-500" />
                        Top 10 Produtos com Mais Avarias
                    </h2>
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                        {stats.topProductsAvarias.map((item, i) => (
                            <div key={i}>
                                <div className="flex justify-between text-[11px] mb-1 font-bold">
                                    <span className="text-slate-700 truncate max-w-[70%]">{i + 1}. {item.label}</span>
                                    <span className="text-slate-600 shrink-0">{item.count} und ({item.percent}%)</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2">
                                    <div
                                        className={`${item.color} h-2 rounded-full transition-all duration-500`}
                                        style={{ width: `${item.percent}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-6 p-3 bg-blue-50 border border-blue-100 rounded-lg text-[10px] text-blue-800 flex items-center gap-2">
                        <div className="bg-white p-1 rounded-full shrink-0"><Maximize size={12} className="text-blue-500" /></div>
                        <span>Produtos individuais com maior incidência de avarias no período.</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">

                {/* Coluna Esquerda - Tabela */}
                <div className="lg:col-span-8 space-y-6">
                    {/* Performance Individual (Tabela) */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                                <Users size={16} className="text-emerald-500" />
                                Performance Operacional por Conferente
                            </h2>
                        </div>

                        <ConferenteTable data={stats.conferentesData} />

                        <div className="mt-4 flex gap-4 text-[12px] text-slate-500 border-t border-slate-100 pt-3">
                            <span className="flex items-center gap-1"><AlertOctagon size={12} className="text-red-400" /> Avarias Identificadas</span>
                            <span className="flex items-center gap-1"><Droplets size={12} className="text-blue-400" /> Molhadura Identificadas</span>
                            <span className="flex items-center gap-1"><Users size={12} className="text-purple-400" /> Causado por Fastlog</span>
                        </div>
                    </div>
                </div>

                {/* Coluna Direita - Localidade e Alertas */}
                <div className="lg:col-span-4">

                    {/* Mapeamento no Container */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 h-full">
                        <h2 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2 uppercase tracking-wide">
                            <Maximize size={16} className="text-blue-500" />
                            Localidade da Avaria no Container
                        </h2>

                        <div className="flex flex-col justify-center h-full space-y-8 py-4">
                            {stats.locationData.map((loc, i) => (
                                <LocationRow
                                    key={i}
                                    label={loc.label}
                                    count={loc.count}
                                    percent={loc.percent}
                                    color={loc.color}
                                    alert={loc.alert}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Painel de Ação Imediata (Full Width at Bottom) */}
            <div className="bg-slate-800 rounded-xl shadow-lg p-5 text-white">
                <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wide">
                    <AlertTriangle size={16} className="text-red-400 animate-pulse" />
                    Painel de Ação Imediata
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {stats.conferentesData.filter(c => c.sla < 60 || c.avarias > 50).slice(0, 2).map((c, i) => (
                        <div key={i} className="flex gap-3 text-xs bg-red-500/10 p-2.5 rounded border border-red-500/20">
                            <Users size={16} className="text-red-400 shrink-0 mt-0.5" />
                            <div>
                                <strong className="text-red-300 block mb-0.5">CRÍTICO: {c.name}</strong>
                                {c.avarias} avarias + {c.sla}% SLA. Reciclagem URGENTE.
                            </div>
                        </div>
                    ))}

                    {stats.totalAvarias > 200 && (
                        <div className="flex gap-3 text-xs bg-red-500/10 p-2.5 rounded border border-red-500/20">
                            <Package size={16} className="text-red-400 shrink-0 mt-0.5" />
                            <div>
                                <strong className="text-red-300 block mb-0.5">ALERTA GERAL</strong>
                                Total de avarias ({stats.totalAvarias}) excedeu a meta de 200. Investigar causas raiz.
                            </div>
                        </div>
                    )}

                    <div className="flex gap-3 text-xs bg-yellow-500/10 p-2.5 rounded border border-yellow-500/20">
                        <Target size={16} className="text-yellow-400 shrink-0 mt-0.5" />
                        <div>
                            <strong className="text-yellow-300 block mb-0.5">FOCO OPERACIONAL</strong>
                            Manter o SLA acima de 90% é prioridade para este mês.
                        </div>
                    </div>
                </div>
            </div>

            <SuccessModal
                isOpen={showSuccess}
                onClose={() => setShowSuccess(false)}
                message={modalMessage}
                theme="green"
            />
        </div>
    );
}

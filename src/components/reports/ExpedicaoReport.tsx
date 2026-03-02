'use client';

import React, { useMemo, useState } from 'react';
import {
    Truck,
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
    Layers,
    ArrowRight,
    TrendingUp,
    ArrowLeft,
    Mail,
    Loader2
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { OutboundRecord, SLAStatus } from '@/types/logistics';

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
                        className={`w-full py-3 rounded-xl text-white font-bold shadow-lg transition-all active:scale-95 ${activeTheme.button}`}
                    >
                        ENTENDI
                    </button>
                </div>
            </div>
        </div>
    );
};

// Componente KPI
const KpiCard = ({ title, value, meta, status, icon: Icon, color = "blue", children }: {
    title: string,
    value: string,
    meta?: string,
    status: string,
    icon: any,
    color?: string,
    children?: React.ReactNode
}) => {
    const colorClasses: Record<string, string> = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        red: "bg-red-50 text-red-600 border-red-100",
        green: "bg-emerald-50 text-emerald-600 border-emerald-100",
        yellow: "bg-yellow-50 text-yellow-600 border-yellow-100",
        purple: "bg-purple-50 text-purple-600 border-purple-100",
    };

    return (
        <div className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm hover:shadow-md transition-all h-full flex flex-col justify-between">
            <div>
                <div className="flex justify-between items-start mb-1">
                    <div className={`p-1.5 rounded-lg ${colorClasses[color]}`}>
                        <Icon size={16} />
                    </div>
                </div>
                <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-0.5">{title}</h3>
                <div className="text-2xl font-bold text-slate-800 tracking-tight">{value}</div>
            </div>

            <div className="mt-1">
                {children}
                {meta && (
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 border-t border-slate-50 pt-0.5">
                        <Target size={10} /> Meta: {meta}
                    </div>
                )}
            </div>
        </div>
    );
};

// Componente de Barra de Produto (Lateral)
const ProductBar = ({ label, count, percent, color }: any) => (
    <div className="mb-3">
        <div className="flex justify-between text-xs mb-1 font-medium text-slate-600">
            <span>{label}</span>
            <span>{count} ({percent}%)</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2">
            <div className={`h-2 rounded-full ${color}`} style={{ width: `${percent}%` }}></div>
        </div>
    </div>
);

// Gráfico Top 10 Produtos (Barras Verticais)
const TopProductsChart = ({ data }: { data: any[] }) => {
    const maxQty = Math.max(...data.map(d => d.quantity), 1);

    return (
        <div className="h-80 flex items-end justify-between gap-2 mb-2 pt-10 px-2">
            {data.map((item, idx) => {
                const heightPercent = (item.quantity / maxQty) * 100;
                // Cores variadas para as barras
                const colors = ['bg-indigo-500', 'bg-blue-500', 'bg-purple-500', 'bg-cyan-500', 'bg-emerald-500', 'bg-indigo-400', 'bg-blue-400', 'bg-purple-400', 'bg-slate-400', 'bg-slate-300'];
                const barColor = colors[idx % colors.length];

                return (
                    <div key={idx} className="flex flex-col items-center flex-1 group h-full justify-end min-w-0">
                        <div className="relative w-full max-w-[40px] flex flex-col justify-end h-full">
                            <div
                                className={`w-full rounded-t ${barColor} shadow-sm transition-all duration-500 hover:opacity-80 hover:scale-105 relative group/bar`}
                                style={{ height: `${heightPercent}%` }}
                            >
                                {/* Valor em cima da barra (dinâmico) */}
                                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-500 whitespace-nowrap">
                                    {item.quantity}
                                </div>

                                <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] p-2 rounded pointer-events-none z-20 w-max text-center shadow-lg whitespace-nowrap">
                                    <div className="font-bold">{item.name}</div>
                                    <div>{item.quantity} Unidades</div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-3 text-[11px] text-slate-600 font-bold truncate w-full text-center px-1" title={item.name}>
                            {item.name}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

// Gráfico de Rosca (Qualidade)
const QualityDonutChart = ({ ok, nok, percent }: any) => {
    const radius = 54; // Aumentado (era 40)
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percent / 100) * circumference;

    return (
        <div className="flex flex-col items-center justify-center">
            <div className="relative w-62 h-62 flex items-center justify-center"> {/* Aumentado (era w-32 h-32) */}
                <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                    <circle
                        cx="64" cy="64" r={radius}
                        fill="transparent"
                        stroke="#fc7f7fff"
                        strokeWidth="20"
                    />
                    <circle
                        cx="64" cy="64" r={radius}
                        fill="transparent"
                        stroke="#1cd899ff"
                        strokeWidth="20"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        className="transition-all duration-1000"
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-black text-slate-800 tracking-tighter">{percent}%</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Geral</span>
                </div>
            </div>
            <div className="mt-8 flex gap-8 text-[11px] font-bold">
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                    <div className="flex flex-col">
                        <span className="text-slate-400 uppercase text-[8px] leading-tight">Sem Ocorrências</span>
                        <span className="text-slate-700">{ok} registros</span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-100"></div>
                    <div className="flex flex-col">
                        <span className="text-slate-400 uppercase text-[8px] leading-tight">Ocorrências</span>
                        <span className="text-slate-700">{nok} registros</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Componente de Performance do Conferente
const ConferenteRow = ({ name, conf1, conf2, total, time }: any) => {
    const p1 = total > 0 ? (conf1 / total) * 100 : 0;
    const p2 = total > 0 ? (conf2 / total) * 100 : 0;

    return (
        <div className="grid grid-cols-12 gap-4 items-center py-2 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors text-xs">
            <div className="col-span-3 font-bold text-slate-700 uppercase">{name}</div>
            <div className="col-span-6 flex flex-col justify-center">
                <div className="flex h-6 w-full rounded-full overflow-hidden bg-slate-100 shadow-inner">
                    <div
                        className="bg-blue-500 h-full flex items-center justify-center text-[10px] text-white font-bold transition-all duration-500"
                        style={{ width: `${p1}%` }}
                    >
                        {conf1 > 0 && conf1}
                    </div>
                    <div
                        className="bg-purple-400 h-full flex items-center justify-center text-[10px] text-white font-bold transition-all duration-500 border-l border-white/20"
                        style={{ width: `${p2}%` }}
                    >
                        {conf2 > 0 && conf2}
                    </div>
                </div>
            </div>
            <div className="col-span-1 text-center font-bold text-slate-700">{total}</div>
            <div className="col-span-2 text-center font-mono text-slate-600">{time}</div>
        </div>
    );
};

// Componente de Ocorrência
const OccurrenceRow = ({ type, client, vehicle, date, dt }: any) => (
    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 mb-2">
        <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-400"></div>
                <span className="font-bold text-slate-700 text-xs sm:text-sm uppercase">{type}</span>
            </div>
            {date && <span className="text-[10px] font-bold text-slate-400">{date}</span>}
        </div>
        <div className="text-[11px] text-slate-500 flex flex-col gap-1">
            <div className="flex items-start gap-1">
                <Users size={12} className="mt-0.5 shrink-0" />
                <span className="truncate"><strong>Cliente:</strong> {client}</span>
            </div>
            <div className="flex items-start gap-1">
                <Box size={12} className="mt-0.5 shrink-0" />
                <span className="truncate"><strong>DT:</strong> {dt}</span>
            </div>
            <div className="flex items-start gap-1">
                <Users size={12} className="mt-0.5 shrink-0" />
                <span className="truncate"><strong>Conf:</strong> {vehicle}</span>
            </div>
        </div>
    </div>
);

interface ExpedicaoReportProps {
    data: OutboundRecord[];
    onBack: () => void;
}

export default function DashboardExpedicao({ data: rawData, onBack }: ExpedicaoReportProps) {
    const [timeRange, setTimeRange] = useState<'HOJE' | 'SEMANA' | 'MÊS'>('MÊS');
    const [sendingEmail, setSendingEmail] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [modalMessage, setModalMessage] = useState('');

    const handleEmailReport = async () => {
        const element = document.getElementById('report-content');
        if (!element) return;

        try {
            setSendingEmail(true);

            // html-to-image is much more robust
            const dataUrl = await toPng(element, {
                backgroundColor: '#f8fafc',
                quality: 0.95,
                cacheBust: true,
                filter: (node: any) => {
                    const exclusionClasses = ['no-print'];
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
                    reportName: 'Expedição',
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
        });
    }, [rawData, timeRange]);

    const stats = useMemo(() => {
        const totalVehicles = data.length;

        // Average time (using tempoGasto1 and tempoGasto2)
        const validTempo = data.flatMap(r => [r.tempoGasto1, r.tempoGasto2]).filter(t => t > 0);
        const avgTempoMins = validTempo.length > 0
            ? Math.round(validTempo.reduce((sum, t) => sum + t, 0) / validTempo.length)
            : 0;

        const formatTime = (mins: number) => {
            const h = Math.floor(mins / 60);
            const m = mins % 60;
            const s = 0; // Simplified
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        };

        const validSLAItems = data.filter(r => r.statusSLA === SLAStatus.DENTRO || r.statusSLA === SLAStatus.FORA);
        const withinSLACount = validSLAItems.filter(r => r.statusSLA === SLAStatus.DENTRO).length;
        const totalLinesSLA = validSLAItems.length || 1;
        const slaPct = Math.round((withinSLACount / totalLinesSLA) * 100);

        // Nova lógica de Ocorrências: Sem Ocorrência = "NAO", Ocorrência = Outros textos
        const semOcorrenciaCount = data.filter(r => {
            const text = (r.ocorrencias || '').toUpperCase().trim();
            return text === 'NAO' || text === 'NÃO';
        }).length;

        const comOcorrenciaCount = data.filter(r => {
            const text = (r.ocorrencias || '').toUpperCase().trim();
            return text !== '' && text !== 'NAO' && text !== 'NÃO';
        }).length;

        const totalEvaluated = semOcorrenciaCount + comOcorrenciaCount || 1;
        const qualityPct = Math.round((semOcorrenciaCount / totalEvaluated) * 100);

        const occurrencesCount = comOcorrenciaCount;

        // Top Products
        const prodQty: Record<string, number> = {};
        data.forEach(r => {
            if (r.produto) {
                prodQty[r.produto] = (prodQty[r.produto] || 0) + (r.volumeM3 || 1); // Assuming volume as qty if not specified
            }
        });

        const topProducts = Object.entries(prodQty)
            .map(([name, quantity]) => ({ name, quantity }))
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 10);

        // Conferentes
        const confStats: Record<string, any> = {};
        data.forEach(r => {
            if (r.conferente1) {
                if (!confStats[r.conferente1]) confStats[r.conferente1] = { name: r.conferente1, conf1: 0, conf2: 0, total: 0, tempo: 0, count: 0 };
                confStats[r.conferente1].conf1++;
                confStats[r.conferente1].total++;
                if (r.tempoGasto1 > 0) { confStats[r.conferente1].tempo += r.tempoGasto1; confStats[r.conferente1].count++; }
            }
            if (r.conferente2) {
                if (!confStats[r.conferente2]) confStats[r.conferente2] = { name: r.conferente2, conf1: 0, conf2: 0, total: 0, tempo: 0, count: 0 };
                confStats[r.conferente2].conf2++;
                confStats[r.conferente2].total++;
                if (r.tempoGasto2 > 0) { confStats[r.conferente2].tempo += r.tempoGasto2; confStats[r.conferente2].count++; }
            }
        });

        const conferentes = Object.values(confStats).map((s: any) => ({
            name: s.name,
            conf1: s.conf1,
            conf2: s.conf2,
            total: s.total,
            time: s.count > 0 ? formatTime(Math.round(s.tempo / s.count)).substring(0, 5) : '00:00'
        })).sort((a, b) => b.total - a.total);

        // Ocorrências Individuais (excluindo NAO/NÃO)
        const topOccurrences = data
            .filter(r => {
                const text = (r.ocorrencias || '').toUpperCase().trim();
                return text && text !== 'NAO' && text !== 'NÃO';
            })
            .sort((a, b) => {
                const da = a.dataProg ? new Date(a.dataProg).getTime() : 0;
                const db = b.dataProg ? new Date(b.dataProg).getTime() : 0;
                return da - db;
            })
            .map(r => ({
                type: r.ocorrencias.trim(),
                client: r.cliente || 'N/I',
                dt: r.numeroTransporte || 'N/I',
                vehicle: [r.conferente1, r.conferente2].filter(Boolean).join(', ') || 'N/I',
                date: r.dataProg ? new Date(r.dataProg).toLocaleDateString('pt-BR').substring(0, 5) : ''
            }));

        // Mix de Produtos (Categorias)
        const categories: Record<string, number> = {
            'Linha Branca': 0,
            'TV': 0,
            'AC': 0,
            'Diversos/Frac': 0
        };

        data.forEach(r => {
            const prod = (r.produto || '').toUpperCase();
            if (prod.includes('TV') || prod.includes('LED') || prod.includes('QLED')) categories['TV']++;
            else if (prod.includes('AR COND') || prod.includes('AC') || prod.includes('ZAP')) categories['AC']++;
            else if (prod.includes('LAVADORA') || prod.includes('GELADEIRA') || prod.includes('FOGAO') || prod.includes('MICROONDAS')) categories['Linha Branca']++;
            else categories['Diversos/Frac']++;
        });

        const mixData = Object.entries(categories).map(([label, count]) => ({
            label,
            count,
            percent: Math.round((count / (data.length || 1)) * 100),
            color: label === 'Linha Branca' ? 'bg-indigo-500' : label === 'TV' ? 'bg-purple-500' : label === 'AC' ? 'bg-cyan-400' : 'bg-slate-400'
        })).sort((a, b) => b.count - a.count);

        // Vehicle types breakdown (for first KPI card)
        const vehicleTypes: Record<string, number> = {
            'TRUCKS': 0,
            'CARRETAS': 0,
            '608': 0,
            'BI-TREM': 0,
            'RET.FOB': 0,
            'CIF': 0,
            'FRAC.': 0
        };

        data.forEach(r => {
            const v = (r.veiculo || '').toUpperCase();
            const p = (r.prioridade || '').toUpperCase();

            if (v.includes('TRUCK')) vehicleTypes['TRUCKS']++;
            else if (v.includes('CARRETA') || v.includes('VANDERLEIA')) vehicleTypes['CARRETAS']++;
            else if (v.includes('608') || v.includes('3/4')) vehicleTypes['608']++;
            else if (v.includes('BI-TREM') || v.includes('BITREM')) vehicleTypes['BI-TREM']++;
            else if (p.includes('FOB')) vehicleTypes['RET.FOB']++;
            else if (p.includes('CIF')) vehicleTypes['CIF']++;
            else vehicleTypes['FRAC.']++;
        });

        const totalConf1 = conferentes.reduce((sum, c) => sum + (c.conf1 || 0), 0);
        const totalConf2 = conferentes.reduce((sum, c) => sum + (c.conf2 || 0), 0);
        const grandTotal = totalConf1 + totalConf2;

        return {
            totalVehicles,
            avgTempo: formatTime(avgTempoMins),
            slaPct,
            occurrences: occurrencesCount,
            topProducts,
            conferentes,
            totalConf1,
            totalConf2,
            grandTotal,
            topOccurrences,
            mixData,
            vehicleTypes,
            quality: {
                ok: semOcorrenciaCount,
                nok: comOcorrenciaCount,
                percent: qualityPct
            }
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
                        <Truck className="text-orange-600" size={28} />
                        EXPEDIÇÃO
                    </h1>
                </div>

                <div className="flex items-center gap-3 no-print self-end md:self-center">
                    <button
                        onClick={handleEmailReport}
                        disabled={sendingEmail}
                        className={`flex items-center gap-2 px-4 py-2 bg-white text-slate-700 font-bold text-[10px] rounded-lg border border-slate-200 shadow-sm transition-all hover:bg-slate-50 disabled:opacity-50`}
                    >
                        {sendingEmail ? (
                            <Loader2 size={16} className="animate-spin text-blue-500" />
                        ) : (
                            <Mail size={16} className="text-blue-500" />
                        )}
                        {sendingEmail ? 'ENVIANDO...' : 'ENVIAR POR EMAIL'}
                    </button>

                    <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                        {(['HOJE', 'SEMANA', 'MÊS'] as const).map((r) => (
                            <button
                                key={r}
                                onClick={() => setTimeRange(r)}
                                className={`px-4 py-2 text-[10px] font-bold rounded-md transition-all ${timeRange === r
                                    ? 'bg-blue-600 text-white shadow-md scale-105'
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <KpiCard
                    title="Veículos Expedidos" value={stats.totalVehicles.toString()} status="ok" icon={Truck} color="blue"
                >
                    <div className="mt-2 grid grid-cols-7 gap-1 border-t border-slate-50 pt-2">
                        {Object.entries(stats.vehicleTypes)
                            .filter(([_, count]) => count > 0)
                            .map(([label, count]) => (
                                <div key={label} className="text-center">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase leading-tight mb-1">{label}</div>
                                    <div className="text-[10px] font-bold text-slate-700">{count}</div>
                                </div>
                            ))}
                    </div>
                </KpiCard>

                <KpiCard
                    title="Tempo em Doca" value={stats.avgTempo.substring(0, 5)} meta="01:30" status="good" icon={Clock} color="green"
                />

                <KpiCard
                    title="Taxa SLA (%)" value={stats.slaPct + '%'} meta=">90%" status={stats.slaPct >= 90 ? "good" : "bad"} icon={Target} color="red"
                />

                <KpiCard
                    title="Ocorrências de Separação" value={(stats.quality.ok + stats.quality.nok).toString()} status={stats.occurrences === 0 ? "good" : "ok"} icon={AlertTriangle} color="yellow"
                >
                    <div className="mt-2 flex justify-between items-center border-t border-slate-50 pt-2 px-2">
                        <div className="flex items-center gap-2">
                            <div className="bg-red-500 p-1.5 rounded-lg text-white"><Box size={16} /></div>
                            <div className="text-center">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Identificadas</div>
                                <div className="text-lg font-bold text-red-600 leading-none">{stats.quality.nok}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="text-center">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Sem Ocorrências</div>
                                <div className="text-lg font-bold text-emerald-600 leading-none">{stats.quality.ok}</div>
                            </div>
                            <div className="bg-emerald-500 p-1.5 rounded-lg text-white"><Box size={16} /></div>
                        </div>
                    </div>
                </KpiCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
                {/* Top 10 Produtos Expedidos */}
                <div className="lg:col-span-8 bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                    <h2 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                        <TrendingUp size={16} className="text-indigo-500" />
                        Top 10 Produtos Expedidos
                    </h2>
                    <TopProductsChart data={stats.topProducts} />
                </div>

                {/* Categorias de Ocorrência */}
                <div className="lg:col-span-4 bg-white rounded-xl shadow-sm border border-slate-100 p-5 flex flex-col max-h-[380px]">
                    <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
                        <AlertTriangle size={16} className="text-orange-500" />
                        Detalhes das Ocorrências
                    </h2>
                    <div className="flex-1 overflow-y-auto scrollbar-thin pr-2 custom-scrollbar">
                        {stats.topOccurrences.length > 0 ? stats.topOccurrences.map((occ, i) => (
                            <OccurrenceRow
                                key={i}
                                type={occ.type}
                                client={occ.client}
                                vehicle={occ.vehicle}
                                date={occ.date}
                                dt={occ.dt}
                            />
                        )) : (
                            <div className="text-center py-8 text-slate-400 text-sm italic">
                                Nenhuma ocorrência registrada.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Performance e Qualidade */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
                {/* Dt's Expedidos*/}
                <div className="lg:col-span-8 bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                            <Layers size={14} className="text-indigo-500" />
                            Dt's Expedidos (1ª e 2ª Conferência)
                        </h2>
                        {/* Compact Legend */}
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded bg-cyan-600"></div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">1º Conferente</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded bg-purple-400"></div>
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">2º Conferente</span>
                            </div>
                        </div>
                    </div>



                    <div className="space-y-1">
                        {stats.conferentes.map((conf, idx) => <ConferenteRow key={idx} {...conf} />)}
                    </div>
                    <div className="mt-6 p-3 bg-blue-50 rounded-lg border border-blue-100 text-xs text-blue-800 flex items-center gap-2">
                        <div className="bg-white p-1 rounded-full"><ArrowRight size={12} className="text-blue-500" /></div>
                        <strong>Insight:</strong> O gráfico mostra a quantidade de DT's expedidos, para 1ª e 2ª Conferência
                    </div>
                </div>

                {/* QOcorrências (Donut) */}
                <div className="lg:col-span-4 bg-white rounded-xl shadow-sm border border-slate-100 p-5 flex flex-col">
                    <h2 className="text-sm font-bold text-slate-800 mb-8 flex items-center gap-2 uppercase tracking-wide">
                        <CheckCircle size={16} className="text-emerald-500" />
                        Ocorrências - %
                    </h2>
                    <div className="flex-1 flex items-center justify-center">
                        <QualityDonutChart {...stats.quality} />
                    </div>
                </div>
            </div>

            {/* Painel de Alertas */}
            <div className="bg-slate-800 rounded-xl shadow-lg p-5 text-white mb-6">
                <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wide">
                    <AlertTriangle size={16} className="text-red-400 animate-pulse" />
                    Painel de Ação Imediata
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {stats.conferentes.filter(c => c.total > 5).slice(0, 1).map((c, i) => (
                        <div key={i} className="flex items-center gap-4 text-[12px] bg-red-500/10 p-4 rounded-xl border border-red-500/20">
                            <Users size={16} className="text-red-400 shrink-0" />
                            <div>
                                <strong className="text-red-300 block leading-none uppercase tracking-tighter mb-2">EFICIÊNCIA: {c.name}</strong>
                                <span className="text-slate-300 leading-tight">Média de {c.time} vs Geral.</span>
                            </div>
                        </div>
                    ))}

                    <div className="flex items-center gap-3 text-[12px] bg-yellow-500/10 p-4 rounded-xl border border-yellow-500/20">
                        <Truck size={16} className="text-yellow-400 shrink-0" />
                        <div>
                            <strong className="text-yellow-300 block leading-none uppercase tracking-tighter mb-2">SLA EXPEDIÇÃO</strong>
                            <span className="text-slate-300 leading-tight">Atual: {stats.slaPct}% (Meta: 90%)</span>
                        </div>
                    </div>

                    {stats.occurrences > 0 ? (
                        <div className="flex items-center gap-3 text-[12px] bg-red-500/10 p-4 rounded-xl border border-red-500/20">
                            <AlertTriangle size={16} className="text-red-400 shrink-0" />
                            <div>
                                <strong className="text-red-300 block leading-none uppercase tracking-tighter mb-2">OCORRÊNCIAS</strong>
                                <span className="text-slate-300">{stats.occurrences} detectadas. Auditar.</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 text-[10px] bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20">
                            <CheckCircle size={16} className="text-emerald-400 shrink-0" />
                            <div>
                                <strong className="text-emerald-300 block leading-none uppercase tracking-tighter mb-1">QUALIDADE</strong>
                                <span className="text-slate-300">Nenhuma ocorrência hoje.</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <SuccessModal
                isOpen={showSuccess}
                onClose={() => setShowSuccess(false)}
                message={modalMessage}
                theme="orange"
            />
        </div>
    );
}

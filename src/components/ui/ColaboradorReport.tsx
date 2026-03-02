'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import {
    X,
    Calendar,
    TrendingUp,
    Award,
    Download,
    Loader2,
    ChevronLeft,
    Clock,
    UserX,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Radar,
    Tooltip as RechartsTooltip,
    Legend
} from 'recharts';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface Colaborador {
    id: string;
    nome: string;
    cargo: string;
    iniciais: string;
}

interface AttendanceRecord {
    id: string;
    data: string;
    colaborador: string;
    presenca: number;
    falta: number;
    atraso: number;
    saida_ant: number;
    falta_just: number;
    atestado: number;
    ferias: number;
    data_fim?: string;
}

interface ColaboradorReportProps {
    isOpen: boolean;
    onClose: () => void;
    colaborador: Colaborador | null;
}

const PRESENCA_COLORS: Record<string, string> = {
    'Presente': '#22c55e',
    'Atraso': '#eab308',
    'Falta': '#ef4444',
    'Saída Ant.': '#f97316',
    'Falta Just.': '#991b1b',
    'Férias': '#3b82f6',
    'Atestado': '#a855f7',
};

const CRITERIOS_LABELS: Record<string, string> = {
    pontualidade: 'Pontualidade',
    produtividade: 'Produtividade',
    qualid_trabal: 'Qualidade',
    trabl_equipe: 'Equipe',
    iniciativa: 'Iniciativa',
    compromete: 'Comprometimento',
};

export default function ColaboradorReport({ isOpen, onClose, colaborador }: ColaboradorReportProps) {
    const reportRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [presenceData, setPresenceData] = useState<any[]>([]);
    const [performanceData, setPerformanceData] = useState<any[]>([]);
    const [isExporting, setIsExporting] = useState(false);

    useEffect(() => {
        if (isOpen && colaborador) {
            fetchData();
        }
    }, [isOpen, colaborador]);

    async function fetchData() {
        if (!colaborador) return;
        setLoading(true);
        try {
            const [presencaRes, desempenhoRes] = await Promise.all([
                supabase
                    .from('lista_presenca')
                    .select('*')
                    .eq('nome', colaborador.nome)
                    .order('data', { ascending: false }),
                supabase
                    .from('desempenho')
                    .select('*')
                    .eq('nome', colaborador.nome)
                    .order('data', { ascending: false })
            ]);

            setPresenceData(presencaRes.data || []);
            setPerformanceData(desempenhoRes.data || []);
        } catch (error) {
            console.error('Error fetching report data:', error);
        } finally {
            setLoading(false);
        }
    }

    const metrics = useMemo(() => {
        if (!presenceData.length) return { presenceRate: 0, totalFaltas: 0, averageScore: 0 };

        // Helper para expandir registros (data_fim) em linhas individuais virtuais
        const virtualizeRecords = (records: AttendanceRecord[]) => {
            const virtual: AttendanceRecord[] = [];
            records.forEach(r => {
                if (r.data_fim && r.data_fim !== r.data) {
                    const start = new Date(r.data);
                    const end = new Date(r.data_fim);
                    const curr = new Date(start);
                    while (curr <= end) {
                        virtual.push({ ...r, data: curr.toISOString().split('T')[0] });
                        curr.setDate(curr.getDate() + 1);
                    }
                } else {
                    virtual.push(r);
                }
            });
            return virtual;
        };

        const virtualPresence = virtualizeRecords(presenceData);

        // Pesos consistentes com a página principal
        const weights = { presenca: 1.0, atraso: 0.7, saida_ant: 0.8, falta: 0.0, falta_just: 1.0, atestado: 1.0, ferias: 1.0 };

        // Filtramos férias do cálculo da taxa (neutro no denominador)
        const activeData = virtualPresence.filter(p => Number(p.ferias || 0) === 0);
        const totalDays = activeData.length || 1;

        const weightedSum = activeData.reduce((acc, p) => {
            if (Number(p.presenca || 0) > 0) return acc + weights.presenca;
            if (Number(p.atraso || 0) > 0) return acc + weights.atraso;
            if (Number(p.saida_ant || 0) > 0) return acc + weights.saida_ant;
            if (Number(p.falta_just || 0) > 0) return acc + weights.falta_just;
            if (Number(p.atestado || 0) > 0) return acc + weights.atestado;
            return acc; // Falta = 0
        }, 0);

        const presenceRate = (weightedSum / totalDays) * 100;
        const totalFaltas = activeData.filter(p => Number(p.falta || 0) === 0 && Number(p.presenca || 0) === 0 && Number(p.atraso || 0) === 0 && Number(p.saida_ant || 0) === 0 && Number(p.falta_just || 0) === 0 && Number(p.atestado || 0) === 0).length;

        const totalScores = performanceData.reduce((acc, curr) => acc + (curr.media || curr.scoreTotal || 0), 0);
        const averageScore = performanceData.length > 0 ? totalScores / performanceData.length : 0;

        return {
            presenceRate: presenceRate.toFixed(1),
            totalFaltas,
            averageScore: averageScore.toFixed(2),
            virtualPresence // Exportar para uso no pieData se necessário ou recalcular lá
        };
    }, [presenceData, performanceData]);

    const pieData = useMemo(() => {
        const counts: Record<string, number> = {
            'Presente': 0, 'Atraso': 0, 'Falta': 0, 'Saída Ant.': 0,
            'Falta Just.': 0, 'Férias': 0, 'Atestado': 0
        };

        // Recalculamos virtualPresence aqui de forma isolada ou usamos o do metrics se disponível
        // Para evitar bugs de dependência cruzada no memo, recalculamos rapido:
        const virtual: AttendanceRecord[] = [];
        presenceData.forEach(r => {
            if (r.data_fim && r.data_fim !== r.data) {
                const start = new Date(r.data);
                const end = new Date(r.data_fim);
                const curr = new Date(start);
                while (curr <= end) {
                    virtual.push({ ...r, data: curr.toISOString().split('T')[0] });
                    curr.setDate(curr.getDate() + 1);
                }
            } else {
                virtual.push(r);
            }
        });

        virtual.forEach(p => {
            if (Number(p.presenca || 0) > 0) counts['Presente']++;
            else if (Number(p.atraso || 0) > 0) counts['Atraso']++;
            else if (Number(p.saida_ant || 0) > 0) counts['Saída Ant.']++;
            else if (Number(p.falta_just || 0) > 0) counts['Falta Just.']++;
            else if (Number(p.atestado || 0) > 0) counts['Atestado']++;
            else if (Number(p.ferias || 0) > 0) counts['Férias']++;
            else if (p.falta !== null && Number(p.falta) === 0) counts['Falta']++;
        });

        return Object.entries(counts)
            .filter(([_, value]) => value > 0)
            .map(([name, value]) => ({ name, value }));
    }, [presenceData]);

    const radarData = useMemo(() => {
        if (!performanceData.length) return [];

        const latest = performanceData[0];
        return Object.entries(CRITERIOS_LABELS).map(([key, label]) => ({
            subject: label,
            A: latest[key] || 0,
            fullMark: 5,
        }));
    }, [performanceData]);

    const exportPDF = async () => {
        if (!reportRef.current) return;
        setIsExporting(true);
        try {
            const canvas = await html2canvas(reportRef.current, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                onclone: (doc) => {
                    const el = doc.getElementById('report-container');
                    if (el) {
                        el.style.backgroundColor = '#ffffff';
                        const items = el.getElementsByTagName('*');
                        for (let i = 0; i < items.length; i++) {
                            const item = items[i] as HTMLElement;
                            item.style.boxShadow = 'none';
                        }
                    }
                }
            });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Relatorio_${colaborador?.nome.replace(/\s+/g, '_')}.pdf`);
        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert('Erro ao gerar PDF. Verifique o console.');
        } finally {
            setIsExporting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose} />

            <div
                className="relative w-full max-w-5xl rounded-[40px] overflow-hidden max-h-[95vh] flex flex-col animate-in zoom-in-95 duration-200"
                style={{ backgroundColor: '#ffffff', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)' }}
            >
                {/* Header Controls */}
                <div
                    className="flex items-center justify-between px-8 py-4 border-b sticky top-0 z-10"
                    style={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9' }}
                >
                    <button onClick={onClose} className="flex items-center gap-2 text-slate-400 hover:text-slate-600 font-bold text-xs uppercase tracking-widest transition-all">
                        <ChevronLeft size={18} /> Voltar
                    </button>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={exportPDF}
                            disabled={isExporting}
                            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-emerald-600 shadow-lg shadow-emerald-200 transition-all active:scale-95 disabled:opacity-50"
                        >
                            {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                            {isExporting ? 'GERANDO...' : 'SALVAR PDF'}
                        </button>
                        <button onClick={onClose} className="p-2.5 rounded-xl bg-slate-100 text-slate-400 hover:text-slate-600 transition-all">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 scrollbar-thin" ref={reportRef} id="report-container" style={{ backgroundColor: '#ffffff' }}>
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <Loader2 className="animate-spin text-emerald-500" size={40} />
                            <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Compilando Relatório...</p>
                        </div>
                    ) : (
                        <div className="space-y-6" style={{ backgroundColor: '#ffffff' }}>
                            {/* Profile Card */}
                            <div className="p-8 rounded-[32px] border" style={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 rounded-[28px] overflow-hidden flex items-center justify-center text-white text-2xl font-black" style={{ backgroundColor: '#ef4444' }}>
                                        {colaborador?.iniciais}
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-black tracking-tighter uppercase leading-tight" style={{ color: '#1e293b' }}>{colaborador?.nome}</h1>
                                        <p className="text-sm font-bold uppercase tracking-widest mt-1" style={{ color: '#94a3b8' }}>{colaborador?.cargo}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-10">
                                    <div className="text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>Taxa Presença</p>
                                        <p className="text-2xl font-black tracking-tighter" style={{ color: '#10b981' }}>{metrics.presenceRate}%</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>Faltas</p>
                                        <p className="text-2xl font-black tracking-tighter" style={{ color: '#ef4444' }}>{metrics.totalFaltas}</p>
                                    </div>
                                    <div className="text-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>Média Geral</p>
                                        <p className="text-2xl font-black tracking-tighter" style={{ color: '#1e293b' }}>{metrics.averageScore}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Charts Grid */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Presence Donut */}
                                <div className="p-8 rounded-[32px] border" style={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9' }}>
                                    <div className="flex items-center gap-3 mb-8">
                                        <Calendar className="text-[#ef4444]" size={20} />
                                        <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: '#1e293b' }}>Lista de Presença</h3>
                                    </div>
                                    <div className="h-[280px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={pieData}
                                                    innerRadius={60}
                                                    outerRadius={80}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                    label={({ name, value }) => `${name}: ${value}`}
                                                >
                                                    {pieData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={PRESENCA_COLORS[entry.name] || '#cbd5e1'} />
                                                    ))}
                                                </Pie>
                                                <RechartsTooltip
                                                    contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#ffffff', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                                />
                                                <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Performance Radar */}
                                <div className="p-8 rounded-[32px] border" style={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9' }}>
                                    <div className="flex items-center gap-3 mb-8">
                                        <TrendingUp className="text-[#ef4444]" size={20} />
                                        <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: '#1e293b' }}>Competências Avaliadas</h3>
                                    </div>
                                    <div className="h-[280px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                                <PolarGrid stroke="#e2e8f0" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 800 }} />
                                                <PolarRadiusAxis angle={30} domain={[0, 5]} tick={false} axisLine={false} />
                                                <Radar
                                                    name="Avaliação"
                                                    dataKey="A"
                                                    stroke="#ef4444"
                                                    fill="#ef4444"
                                                    fillOpacity={0.15}
                                                    label={{ fill: '#000000ff', fontSize: 12, fontWeight: 'bold' }}
                                                />
                                                <RechartsTooltip />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>

                            {/* Recent History */}
                            <div className="p-8 rounded-[32px] border" style={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9' }}>
                                <div className="flex items-center gap-3 mb-6">
                                    <Clock className="text-[#ef4444]" size={20} />
                                    <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: '#1e293b' }}>Histórico Recente</h3>
                                </div>
                                <div className="space-y-3">
                                    {presenceData.slice(0, 10).map((p, i) => {
                                        let statusLabel = '—';
                                        let colorHex = '#94a3b8';
                                        if (Number(p.presenca || 0) > 0) { statusLabel = 'Presente'; colorHex = '#10b981'; }
                                        else if (Number(p.atraso || 0) > 0) { statusLabel = 'Atraso'; colorHex = '#f59e0b'; }
                                        else if (Number(p.saida_ant || 0) > 0) { statusLabel = 'Saída Ant.'; colorHex = '#f97316'; }
                                        else if (Number(p.falta_just || 0) > 0) { statusLabel = 'Falta Just.'; colorHex = '#991b1b'; }
                                        else if (Number(p.atestado || 0) > 0) { statusLabel = 'Atestado'; colorHex = '#a855f7'; }
                                        else if (Number(p.ferias || 0) > 0) { statusLabel = 'Férias'; colorHex = '#3b82f6'; }
                                        else if (p.falta !== null && Number(p.falta) === 0) { statusLabel = 'Falta'; colorHex = '#ef4444'; }

                                        const perf = performanceData.find(d => d.data === p.data);

                                        return (
                                            <div key={i} className="flex items-center justify-between p-4 rounded-2xl border transition-all" style={{ backgroundColor: '#f8fafc', borderColor: '#f1f5f9' }}>
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white border" style={{ borderColor: '#f1f5f9', color: colorHex }}>
                                                        {p.presenca ? <CheckCircle2 size={18} /> : p.falta || p.falta_just ? <UserX size={18} /> : <AlertCircle size={18} />}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-black uppercase tracking-widest" style={{ color: colorHex }}>{statusLabel}</p>
                                                        <p className="text-[10px] font-bold mt-0.5" style={{ color: '#94a3b8' }}>{new Date(p.data).toLocaleDateString('pt-BR')}</p>
                                                    </div>
                                                </div>
                                                {perf && (
                                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ backgroundColor: '#ecfdf5', borderColor: '#d1fae5' }}>
                                                        <Award size={12} className="text-[#10b981]" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#059669' }}>Nota: {perf.media.toFixed(2)}</span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                    {presenceData.length === 0 && (
                                        <div className="text-center py-10">
                                            <p className="text-xs font-bold text-slate-300 uppercase tracking-widest" style={{ color: '#cbd5e1' }}>Nenhum registro encontrado</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

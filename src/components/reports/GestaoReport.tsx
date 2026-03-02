'use client';

import React, { useMemo, useState } from 'react';
import {
    Users,
    Calendar,
    AlertTriangle,
    Award,
    ShieldAlert,
    Target,
    Activity,
    Star,
    UserCheck,
    Clock,
    ArrowLeft,
    Mail,
    Loader2
} from 'lucide-react';
import { toPng } from 'html-to-image';
import {
    PerformanceRecord,
    AttendanceRecord,
    WarningRecord
} from '@/types/logistics';
import { CheckCircle } from 'lucide-react';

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

// Componente de KPI Consolidado
const KpiCard = ({ title, value, meta, percentage, status, icon: Icon, color = "blue" }: any) => {
    const colorClasses: Record<string, string> = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        red: "bg-red-50 text-red-600 border-red-100",
        green: "bg-emerald-50 text-emerald-600 border-emerald-100",
        orange: "bg-orange-50 text-orange-600 border-orange-100",
        purple: "bg-purple-50 text-purple-600 border-purple-100",
    };

    const badgeColor = status === 'good' ? 'bg-emerald-100 text-emerald-700' : status === 'ok' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

    return (
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-3">
                <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
                    <Icon size={24} />
                </div>
                <div className={`px-2 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 ${badgeColor}`}>
                    {percentage}
                </div>
            </div>
            <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</h3>
            <div className="text-3xl font-black text-slate-800">{value}</div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 font-medium">
                <Target size={12} /> {meta}
            </div>
        </div>
    );
};

// Componente para Barras de Métrica (Desempenho Médio)
const MetricBar = ({ label, score, colorClass }: any) => {
    const percent = (score / 5) * 100;
    return (
        <div className="mb-4">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                <span>{label}</span>
                <span className="text-slate-500"><span className="text-slate-800">{score.toFixed(1)}</span> / 5.0</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div className={`h-2.5 rounded-full ${colorClass} transition-all duration-1000`} style={{ width: `${percent}%` }}></div>
            </div>
        </div>
    );
};

// Componente de Ranking Individual
const RankingRow = ({ position, name, cargo, score, isTop }: any) => (
    <div className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${isTop ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
            {position}
        </div>
        <div className="flex-1">
            <div className="font-bold text-slate-700 text-sm truncate uppercase">{name}</div>
            <div className="text-[9px] text-slate-400 uppercase tracking-wider">{cargo}</div>
        </div>
        <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded border border-slate-100">
            <Star size={12} className={isTop ? "text-amber-500 fill-amber-500" : "text-slate-400 fill-slate-400"} />
            <span className="font-black text-slate-700 text-sm">{score.toFixed(1)}</span>
        </div>
    </div>
);

interface GestaoReportProps {
    performance: PerformanceRecord[];
    attendance: AttendanceRecord[];
    warnings: WarningRecord[];
    onBack: () => void;
}

export default function GestaoReport({ performance: rawPerformance, attendance: rawAttendance, warnings: rawWarnings, onBack }: GestaoReportProps) {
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
                    reportName: 'Gestão',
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

    const { performance, attendance, warnings } = useMemo(() => {
        const filterFn = (item: any) => {
            const dateStr = item.data || item.createdAt || '';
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
        };

        return {
            performance: rawPerformance.filter(filterFn),
            attendance: rawAttendance.filter(filterFn),
            warnings: rawWarnings.filter(filterFn)
        };
    }, [rawPerformance, rawAttendance, rawWarnings, timeRange]);

    const stats = React.useMemo(() => {
        // Helper para expandir registros (data_fim) em linhas individuais virtuais
        const virtualizeRecords = (records: AttendanceRecord[]) => {
            const virtual: AttendanceRecord[] = [];
            records.forEach(r => {
                if (r.data_fim && r.data_fim !== r.data) {
                    const start = new Date(r.data);
                    const end = new Date(r.data_fim);
                    const curr = new Date(start);
                    while (curr <= end) {
                        virtual.push({
                            ...r,
                            data: curr.toISOString().split('T')[0]
                        });
                        curr.setDate(curr.getDate() + 1);
                    }
                } else {
                    virtual.push(r);
                }
            });
            return virtual;
        };

        const virtualAttendance = virtualizeRecords(attendance);

        // 1. Assiduidade (Baseada em pesos numéricos)
        const attendanceFiltered = virtualAttendance.filter(a => Number(a.ferias || 0) === 0);
        const totalRegistros = attendanceFiltered.length || 1;

        const weightedSum = attendanceFiltered.reduce((sum, a) => {
            if (Number(a.presenca || 0) > 0) return sum + Number(a.presenca);
            if (Number(a.atraso || 0) > 0) return sum + Number(a.atraso);
            if (Number(a.saida_ant || 0) > 0) return sum + Number(a.saida_ant);
            if (Number(a.falta_just || 0) > 0) return sum + Number(a.falta_just);
            if (Number(a.atestado || 0) > 0) return sum + Number(a.atestado);
            return sum; // Falta = 0.0 adiciona nada
        }, 0);

        const assiduidadePct = Math.round((weightedSum / totalRegistros) * 100);

        // Contagens para distribuição
        const presentes = virtualAttendance.filter(a => Number(a.presenca || 0) > 0).length;
        const faltas = virtualAttendance.filter(a => Number(a.falta || 0) === 0 && Number(a.presenca || 0) === 0 && Number(a.atraso || 0) === 0 && Number(a.saida_ant || 0) === 0 && Number(a.falta_just || 0) === 0 && Number(a.atestado || 0) === 0 && Number(a.ferias || 0) === 0).length;
        const faltasJust = virtualAttendance.filter(a => Number(a.falta_just || 0) > 0).length;
        const atrasosCount = virtualAttendance.filter(a => Number(a.atraso || 0) > 0).length;
        const saidaAntCount = virtualAttendance.filter(a => Number(a.saida_ant || 0) > 0).length;
        const atestados = virtualAttendance.filter(a => Number(a.atestado || 0) > 0).length;
        const feriasCount = virtualAttendance.filter(a => Number(a.ferias || 0) > 0).length;

        const totalAll = virtualAttendance.length || 1;

        const dist = {
            presencaPct: Math.round((presentes / totalAll) * 100),
            faltasPct: Math.round((faltas / totalAll) * 100),
            faltasJustPct: Math.round((faltasJust / totalAll) * 100),
            atrasosPct: Math.round((atrasosCount / totalAll) * 100),
            saidaAntPct: Math.round((saidaAntCount / totalAll) * 100),
            atestadosPct: Math.round((atestados / totalAll) * 100),
            feriasPct: Math.round((feriasCount / totalAll) * 100),
        };

        const faltasPct = dist.faltasPct;

        // 2. Desempenho
        const totalPerf = performance.length || 1;
        const avgScore = performance.reduce((sum, p) => sum + p.scoreTotal, 0) / totalPerf;

        const avgSkills = {
            comprometimento: performance.reduce((sum, p) => sum + p.compromete, 0) / totalPerf,
            trabalhoEquipe: performance.reduce((sum, p) => sum + (p.trab_equip || 0), 0) / totalPerf,
            qualidade: performance.reduce((sum, p) => sum + (p.qualid_trabal || 0), 0) / totalPerf,
            produtividade: performance.reduce((sum, p) => sum + p.produtividade, 0) / totalPerf,
            iniciativa: performance.reduce((sum, p) => sum + p.iniciativa, 0) / totalPerf,
            pontualidade: performance.reduce((sum, p) => sum + p.pontualidade, 0) / totalPerf,
        };

        // 3. Advertências (Mês Atual)
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const warningsMonth = warnings.filter(w => {
            const d = new Date(w.data);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        const isResolved = (status?: string) => status?.toUpperCase() === 'RESOLVIDO';
        const pendentes = warningsMonth.filter(w => !isResolved(w.status)).length;

        // 4. Atrasos
        const totalAtrasoHoras = virtualAttendance.filter(a => Number(a.atraso || 0) > 0).length;

        // Ranking
        const topPerformers = [...performance].sort((a, b) => b.scoreTotal - a.scoreTotal).slice(0, 3);
        const needsPDI = [...performance].sort((a, b) => a.scoreTotal - b.scoreTotal).slice(0, 3);

        return {
            dist,
            assiduidadePct,
            faltasPct,
            avgScore,
            avgSkills,
            warningsCount: warningsMonth.length,
            warningsTotal: warnings.length,
            warningsPendentes: pendentes,
            totalAtrasoHoras,
            topPerformers,
            needsPDI,
            recentWarnings: warnings.slice(0, 5)
        };
    }, [performance, attendance, warnings]);

    return (
        <div id="report-content" className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-6 lg:p-8 rounded-2xl">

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
                    <h1 className="text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-3">
                        <Users className="text-red-600" size={32} />
                        GESTÃO DE PESSOAL
                    </h1>
                </div>

                <div className="flex items-center gap-3 no-print self-end md:self-center">
                    <button
                        onClick={handleEmailReport}
                        disabled={sendingEmail}
                        className={`flex items-center gap-2 px-4 py-2 bg-white text-slate-700 font-bold text-[10px] rounded-lg border border-slate-200 shadow-sm transition-all hover:bg-slate-50 disabled:opacity-50`}
                    >
                        {sendingEmail ? (
                            <Loader2 size={16} className="animate-spin text-red-500" />
                        ) : (
                            <Mail size={16} className="text-red-500" />
                        )}
                        {sendingEmail ? 'ENVIANDO...' : 'ENVIAR POR EMAIL'}
                    </button>

                    <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                        {(['HOJE', 'SEMANA', 'MÊS'] as const).map((r) => (
                            <button
                                key={r}
                                onClick={() => setTimeRange(r)}
                                className={`px-4 py-2 text-[10px] font-bold rounded-md transition-all ${timeRange === r
                                    ? 'bg-red-600 text-white shadow-md scale-105'
                                    : 'text-slate-500 hover:bg-slate-50'
                                    }`}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* KPI Grid Estratégico */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    title="Taxa de Assiduidade" value={`${stats.assiduidadePct}%`} meta="Meta: > 96%"
                    percentage={`${stats.faltasPct}% Faltas`} status={stats.assiduidadePct >= 96 ? "good" : "ok"} icon={UserCheck} color="blue"
                />
                <KpiCard
                    title="Desempenho Geral" value={stats.avgScore.toFixed(1)} meta="Escala Máx: 5.0"
                    percentage={stats.avgScore >= 4 ? "Excelente" : stats.avgScore >= 3.5 ? "Bom" : "Atenção"} status={stats.avgScore >= 3.5 ? "good" : "ok"} icon={Award} color="green"
                />
                <KpiCard
                    title="Advertências (Mês)" value={stats.warningsCount.toString()} meta={`Total Acumulado: ${stats.warningsTotal}`}
                    percentage={stats.warningsCount > 2 ? "Alta" : "Normal"} status={stats.warningsCount > 2 ? "bad" : "good"} icon={ShieldAlert} color="red"
                />
                <KpiCard
                    title="Horas de Atraso" value={`${stats.totalAtrasoHoras}h`} meta="Impacto na Operação"
                    percentage={stats.totalAtrasoHoras > 10 ? "Atenção" : "Baixo"} status={stats.totalAtrasoHoras > 10 ? "bad" : "good"} icon={Clock} color="orange"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                {/* COLUNA ESQUERDA */}
                <div className="lg:col-span-8 space-y-6">

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Gráfico Analítico de Assiduidade */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                            <h2 className="text-sm font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                                <Activity size={18} className="text-indigo-500" />
                                Distribuição de Assiduidade
                            </h2>

                            <div className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div> Presença Regular</span>
                                        <span>{stats.dist.presencaPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${stats.dist.presencaPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-500"></div> Falta Injustificada</span>
                                        <span className="text-red-500">{stats.dist.faltasPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-red-500 h-1.5 rounded-full" style={{ width: `${stats.dist.faltasPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-800"></div> Falta Justificada</span>
                                        <span>{stats.dist.faltasJustPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-red-800 h-1.5 rounded-full" style={{ width: `${stats.dist.faltasJustPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div> Atrasos</span>
                                        <span>{stats.dist.atrasosPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-yellow-400 h-1.5 rounded-full" style={{ width: `${stats.dist.atrasosPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div> Saída Antecipada</span>
                                        <span>{stats.dist.saidaAntPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-orange-500 h-1.5 rounded-full" style={{ width: `${stats.dist.saidaAntPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div> Atestados</span>
                                        <span>{stats.dist.atestadosPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${stats.dist.atestadosPct}%` }}></div></div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                        <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> Férias</span>
                                        <span>{stats.dist.feriasPct}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5"><div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${stats.dist.feriasPct}%` }}></div></div>
                                </div>
                            </div>
                        </div>

                        {/* Radar de Competências (Barras) */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                            <h2 className="text-sm font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                                <Target size={18} className="text-emerald-500" />
                                Média de Desempenho (Equipe)
                            </h2>

                            <MetricBar label="Comprometimento" score={stats.avgSkills.comprometimento} colorClass="bg-emerald-500" />
                            <MetricBar label="Trabalho em Equipe" score={stats.avgSkills.trabalhoEquipe} colorClass="bg-emerald-400" />
                            <MetricBar label="Qualidade" score={stats.avgSkills.qualidade} colorClass="bg-indigo-400" />
                            <MetricBar label="Produtividade" score={stats.avgSkills.produtividade} colorClass="bg-amber-400" />
                            <MetricBar label="Iniciativa" score={stats.avgSkills.iniciativa} colorClass="bg-orange-400" />
                            <MetricBar label="Pontualidade" score={stats.avgSkills.pontualidade} colorClass="bg-red-400" />
                        </div>
                    </div>

                    {/* Ranking de Desempenho */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                                <Star size={18} className="text-amber-500" />
                                Ranking de Avaliação Individual
                            </h2>
                            <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded">Consolidado</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                            <div>
                                <h3 className="text-xs font-bold text-emerald-600 border-b border-emerald-100 pb-2 mb-2">TOP PERFORMERS</h3>
                                {stats.topPerformers.map((p, i) => (
                                    <RankingRow key={p.id} position={i + 1} name={p.colaborador} cargo={p.cargo} score={p.scoreTotal} isTop={true} />
                                ))}
                            </div>
                            <div>
                                <h3 className="text-xs font-bold text-red-500 border-b border-red-100 pb-2 mb-2 mt-6 md:mt-0">NECESSITAM PDI</h3>
                                {stats.needsPDI.map((p, i) => (
                                    <RankingRow key={p.id} position={i + 11} name={p.colaborador} cargo={p.cargo} score={p.scoreTotal} isTop={false} />
                                ))}
                            </div>
                        </div>
                    </div>

                </div>

                {/* COLUNA DIREITA */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-slate-800 rounded-xl shadow-lg border border-slate-700 p-6">
                        <h2 className="text-sm font-black text-white mb-6 flex items-center gap-2 uppercase tracking-wide">
                            <ShieldAlert size={18} className="text-red-400" />
                            Gestão Disciplinar
                        </h2>

                        <div className="flex gap-4 mb-6">
                            <div className="flex-1 bg-slate-700/50 p-3 rounded-lg text-center border border-slate-600">
                                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Mês Atual</div>
                                <div className="text-2xl font-black text-white">{stats.warningsCount}</div>
                            </div>
                            <div className="flex-1 bg-red-500/10 p-3 rounded-lg text-center border border-red-500/30">
                                <div className="text-[10px] text-red-300 font-bold uppercase tracking-wider mb-1">Pendentes</div>
                                <div className="text-2xl font-black text-red-400">{stats.warningsPendentes}</div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700 pb-2">Registro de Ocorrências</h3>
                            {stats.recentWarnings.length > 0 ? stats.recentWarnings.map(w => {
                                const isResolved = w.status?.toUpperCase() === 'RESOLVIDO';
                                return (
                                    <div key={w.id} className={`bg-slate-700/40 border ${isResolved ? 'border-emerald-500/30' : 'border-red-500/30'} rounded-lg p-3 relative overflow-hidden ${isResolved ? 'opacity-70' : ''}`}>
                                        <div className={`absolute top-0 left-0 w-1 h-full ${isResolved ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-xs font-bold text-white uppercase">{w.colaborador}</span>
                                            <span className={`text-[9px] font-black ${isResolved ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500 text-white'} px-1.5 py-0.5 rounded uppercase`}>
                                                {isResolved ? 'RESOLVIDO' : 'NÃO-RESOLVIDO'}
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-2">
                                            <Calendar size={10} /> {new Date(w.data).toLocaleDateString()}
                                        </div>
                                        <div className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                                            {w.descricao}
                                        </div>
                                    </div>
                                );
                            }) : (
                                <p className="text-xs text-slate-500 italic p-3 text-center">Nenhuma ocorrência registrada.</p>
                            )}
                        </div>
                    </div>

                    <div className="bg-red-50 rounded-xl border border-red-100 p-5">
                        <h3 className="text-sm font-black text-red-800 mb-2 flex items-center gap-2">
                            <AlertTriangle size={16} /> Plano de Ação
                        </h3>
                        <ul className="space-y-2 text-xs text-red-700 list-disc list-inside pl-4">
                            {stats.needsPDI.length > 0 ? stats.needsPDI.slice(0, 1).map(p => (
                                <li key={p.id}>Realizar feedback imediato com <strong>{p.colaborador}</strong> devido ao baixo desempenho ({p.scoreTotal.toFixed(1)}).</li>
                            )) : (
                                <li>Manter monitoramento contínuo da equipe.</li>
                            )}
                            {stats.warningsPendentes > 0 && (
                                <li>Tratar {stats.warningsPendentes} advertência(s) pendente(s) de assinatura/feedback.</li>
                            )}
                            <li>Focar em melhorar o índice de <strong>{Object.entries(stats.avgSkills).sort((a, b) => a[1] - b[1])[0][0]}</strong>.</li>
                        </ul>
                    </div>
                </div>
            </div>

            <SuccessModal
                isOpen={showSuccess}
                onClose={() => setShowSuccess(false)}
                message={modalMessage}
                theme="purple"
            />
        </div>
    );
}

'use client';

import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import KpiCard from '@/components/ui/KpiCard';
import {
    Package,
    CheckSquare,
    AlertTriangle,
    Droplets,
    Users,
    Clock,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
    LabelList,
} from 'recharts';
import { SLAStatus } from '@/types/logistics';

const COLORS = ['#ef4444', '#f97316', '#3b82f6', '#a855f7', '#10b981', '#f59e0b'];

export default function DashRecebimentoPage() {
    const { state } = useApp();
    const [timeRange, setTimeRange] = useState<'HOJE' | 'SEMANA' | 'MÊS'>('MÊS');
    const [quinzena, setQuinzena] = useState<1 | 2>(1);

    // Initial data filter based on timeRange
    const rawData = state.inboundData;

    // Robust local date parsing
    const parseLocalDate = (s: string) => {
        if (!s) return new Date(0);
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            const [y, m, d] = s.split('-').map(Number);
            return new Date(y, m - 1, d);
        }
        return new Date(s);
    };

    const data = rawData.filter(r => {
        const dateStr = r.dataProg || r.createdAt || '';
        if (!dateStr) return false;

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

    // KPIs
    const totalContainers = new Set(data.filter(r => r.idContainer).map(r => r.idContainer.trim())).size;
    const totalPecas = data.reduce((s, r) => s + (r.qtyPecas || 0), 0);
    const totalAvarias = data.reduce((s, r) => s + (r.totalAvarias || 0), 0);
    const totalMolhadura = data.reduce((s, r) => s + (r.molhadura || 0), 0);
    const totalFastlog = data.reduce((s, r) => s + (r.fastlog || 0), 0);
    // ... rest of calculations
    // KPIs (Total, Time)
    const validWithTime = data.filter(r => (Number(r.tempoGasto) || 0) > 0);
    const tempoMedioRaw = validWithTime.length > 0
        ? Math.round(validWithTime.reduce((s, r) => s + Number(r.tempoGasto), 0) / validWithTime.length)
        : 0;

    const formatMinutes = (mins: number) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };
    const tempoMedioFmt = formatMinutes(tempoMedioRaw);

    // Chart: Qtd Recebida vs Ocorrências (Global Totals)
    const qtdVsOcorrencias = [
        { name: 'Recebida', value: totalPecas, fill: '#f97316' },
        { name: 'Avarias', value: totalAvarias, fill: '#ef4444' },
        { name: 'Molhadura', value: totalMolhadura, fill: '#3b82f6' },
        { name: 'FASTLOG', value: totalFastlog, fill: '#a855f7' },
    ];

    // Chart: Avarias por Tipo (Donut)
    const locData = [
        { name: 'Início', value: data.reduce((s, r) => s + (r.avInicio || 0), 0) },
        { name: 'Meio', value: data.reduce((s, r) => s + (r.avMeio || 0), 0) },
        { name: 'Final', value: data.reduce((s, r) => s + (r.avFinal || 0), 0) },
    ];
    const locTotal = locData.reduce((s, d) => s + d.value, 0) || 1;
    const avariasPorTipo = locData.map(d => ({
        ...d,
        percent: Math.round((d.value / locTotal) * 100)
    }));

    // Chart: Conferentes
    const conferenteMap = new Map<string, number>();
    data.forEach((r) => {
        if (r.conferente) {
            conferenteMap.set(r.conferente, (conferenteMap.get(r.conferente) || 0) + 1);
        }
    });
    const conferentes = Array.from(conferenteMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

    // Dynamic stacked bar logic indexed by day of month
    const dailyDataMap = new Map<number, any>();
    data.forEach(r => {
        const d = parseLocalDate(r.dataProg || r.createdAt || '');
        const day = d.getDate();
        const month = d.getMonth() + 1;
        const dayKey = day;
        if (!dailyDataMap.has(dayKey)) {
            dailyDataMap.set(dayKey, {
                dayNum: day,
                dia: `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}`,
                avarias: 0,
                molhadura: 0,
                fastlog: 0
            });
        }
        const entry = dailyDataMap.get(dayKey);
        entry.avarias += Number(r.totalAvarias || 0);
        entry.molhadura += Number(r.molhadura || 0);
        entry.fastlog += Number(r.fastlog || 0);
    });

    const quinzenaData = Array.from(dailyDataMap.values())
        .sort((a, b) => a.dayNum - b.dayNum)
        .filter(d => quinzena === 1 ? d.dayNum <= 15 : d.dayNum > 15);

    // Ranking by shortest discharge time (performance top 12)
    const top12Data = data
        .filter((r) => (Number(r.tempoGasto) || 0) > 0)
        .sort((a, b) => (Number(a.tempoGasto) || 0) - (Number(b.tempoGasto) || 0))
        .slice(0, 12);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Dashboard — Recebimento</h1>
                    <p className="text-sm text-slate-500 mt-1">Indicadores e Análise Gerencial de Recebimento</p>
                </div>

                {/* Global Time Filter Toggle */}
                <div className="flex gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    {(['HOJE', 'SEMANA', 'MÊS'] as const).map((r) => (
                        <button
                            key={r}
                            onClick={() => setTimeRange(r)}
                            className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${timeRange === r
                                ? 'bg-white text-indigo-600 shadow-sm'
                                : 'text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            {r}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <KpiCard label="Containers" value={totalContainers} icon={<Package size={18} />} color="text-emerald-600" bgColor="bg-emerald-50" />
                <KpiCard label="Peças" value={totalPecas} icon={<CheckSquare size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="Avarias" value={totalAvarias} icon={<AlertTriangle size={18} />} color="text-red-600" bgColor="bg-red-50" />
                <KpiCard label="Molhadura" value={totalMolhadura} icon={<Droplets size={18} />} color="text-blue-600" bgColor="bg-blue-50" />
                <KpiCard label="Fastlog" value={totalFastlog} icon={<Users size={18} />} color="text-purple-600" bgColor="bg-purple-50" />
                <KpiCard label="Tempo Médio" value={tempoMedioFmt} icon={<Clock size={18} />} color="text-orange-600" bgColor="bg-orange-50" />
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Qtd Recebida vs Ocorrências */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wider">Quantidade Recebida vs Ocorrências</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={qtdVsOcorrencias} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
                                <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                                <YAxis hide domain={[0, 'auto']} />
                                <Tooltip
                                    contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                                    formatter={(value: any) => [Number(value || 0).toLocaleString('pt-BR'), 'Valor']}
                                />
                                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={70}>
                                    <LabelList dataKey="value" position="top" fill="#64748b" fontSize={11} fontWeight="bold" formatter={(v: any) => Number(v || 0).toLocaleString('pt-BR')} />
                                    {qtdVsOcorrencias.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Avarias por Tipo (Donut) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Localidade de Avarias</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={avariasPorTipo.filter(a => a.value > 0)}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={80}
                                    paddingAngle={3}
                                    dataKey="value"
                                    label={({ name, percent }) => `${name}: ${percent}%`}
                                >
                                    {avariasPorTipo.filter(a => a.value > 0).map((_, i) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Evolução Quinzenal (Stacked) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-semibold text-slate-700">Evolução Diária — Quinzena {quinzena}</h3>
                        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
                            <button onClick={() => setQuinzena(1)} className={`px-2 py-1 text-[10px] font-bold rounded ${quinzena === 1 ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>1ª Quinzena</button>
                            <button onClick={() => setQuinzena(2)} className={`px-2 py-1 text-[10px] font-bold rounded ${quinzena === 2 ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>2ª Quinzena</button>
                        </div>
                    </div>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={quinzenaData}>
                                <XAxis dataKey="dia" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                <YAxis hide />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                                <Bar dataKey="avarias" name="Avarias" stackId="a" fill="#ef4444">
                                    <LabelList dataKey="avarias" position="center" fill="#fff" fontSize={10} formatter={(v: any) => v > 0 ? v : ''} />
                                </Bar>
                                <Bar dataKey="molhadura" name="Molhadura" stackId="a" fill="#3b82f6">
                                    <LabelList dataKey="molhadura" position="center" fill="#fff" fontSize={10} formatter={(v: any) => v > 0 ? v : ''} />
                                </Bar>
                                <Bar dataKey="fastlog" name="Fastlog" stackId="a" fill="#a855f7" radius={[4, 4, 0, 0]}>
                                    <LabelList dataKey="fastlog" position="center" fill="#fff" fontSize={10} formatter={(v: any) => v > 0 ? v : ''} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Conferentes (Horizontal Bar) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Containers Descarregados - Conferentes (Total)</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={conferentes} layout="vertical">
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={120} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                                <Bar dataKey="count" name="Containers" fill="#10b981" radius={[0, 4, 4, 0]}>
                                    <LabelList dataKey="count" position="right" fill="#64748b" fontSize={14} offset={8} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Ranking Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-100/30">
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">🏆 Top 12 — Performance de Descarregamento</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-100 bg-slate-100/30">
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">#</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Container</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Peças</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Volume</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Tempo</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Status</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Avarias</th>
                                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Fastlog</th>
                            </tr>
                        </thead>
                        <tbody>
                            {top12Data.map((r, i) => (
                                <tr key={r.id || i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                                    <td className="px-4 py-2.5 text-xs font-semibold text-slate-400 text-center">{i + 1}</td>
                                    <td className="px-4 py-2.5 text-xs font-bold text-slate-700">{r.idContainer}</td>
                                    <td className="px-4 py-2.5 text-xs text-slate-600 text-center">{r.qtyPecas || 0}</td>
                                    <td className="px-4 py-2.5 text-xs text-slate-600 text-center">{r.volumeM3 || '—'}</td>
                                    <td className="px-4 py-2.5 text-xs text-indigo-600 font-mono font-bold text-center">
                                        {formatMinutes(Number(r.tempoGasto) || 0)}
                                    </td>
                                    <td className="px-4 py-2.5 text-center">
                                        <span className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border ${(r.statusSLA || '').toString().toUpperCase() === 'DENTRO DO PRAZO'
                                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                            : (r.statusSLA || '').toString().toUpperCase() === 'FORA DO PRAZO'
                                                ? 'bg-red-50 text-red-600 border-red-200'
                                                : 'bg-slate-100 text-slate-500 border-slate-200'
                                            }`}>
                                            {r.statusSLA || '—'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-xs text-red-600 font-bold text-center">{r.totalAvarias || 0}</td>
                                    <td className="px-4 py-2.5 text-xs text-purple-600 font-bold text-center">{r.fastlog || 0}</td>
                                </tr>
                            ))}
                            {top12Data.length === 0 && (
                                <tr><td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-400">Nenhum registro fora do SLA 🎉</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

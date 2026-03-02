'use client';

import React from 'react';
import { useApp } from '@/contexts/AppContext';
import KpiCard from '@/components/ui/KpiCard';
import {
    Truck,
    Clock,
    AlertTriangle,
    CheckCircle2,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    LineChart,
    Line,
} from 'recharts';

export default function DashExpedicaoPage() {
    const { state } = useApp();
    const data = state.outboundData;

    // KPIs
    const totalVeiculos = data.length;
    const trucks = data.filter(r => r.veiculo === 'Truck').length;
    const carretas = data.filter(r => r.veiculo === 'Carreta').length;
    const biTrem = data.filter(r => r.veiculo === 'BI-TREM').length;

    const comSLA = data.filter(r => r.tempoGasto1 > 0);
    const slaPercentage = comSLA.length > 0
        ? Math.round((comSLA.filter(r => r.statusSLA === 'Dentro do Prazo').length / comSLA.length) * 100)
        : 0;
    const tempoMedio = comSLA.length > 0
        ? Math.round(comSLA.reduce((s, r) => s + r.tempoGasto1 + r.tempoGasto2, 0) / comSLA.length)
        : 0;

    const comOcorrencia = data.filter(r => r.observacao && r.observacao.length > 0).length;
    const semOcorrencia = data.length - comOcorrencia;

    // Chart: Tipo de veículo
    const tipoVeiculo = [
        { name: 'Truck', count: trucks },
        { name: 'Carreta', count: carretas },
        { name: '808', count: data.filter(r => r.veiculo === '808').length },
        { name: 'BI-TREM', count: biTrem },
        { name: 'RETIRA-FOR', count: data.filter(r => r.veiculo === 'RETIRA-FOR').length },
        { name: 'CIF', count: data.filter(r => r.veiculo === 'CIF').length },
    ];

    // Chart: Conferentes 1 e 2
    const conf1Map = new Map<string, number>();
    const conf2Map = new Map<string, number>();
    data.forEach((r) => {
        if (r.conferente1) conf1Map.set(r.conferente1, (conf1Map.get(r.conferente1) || 0) + 1);
        if (r.conferente2) conf2Map.set(r.conferente2, (conf2Map.get(r.conferente2) || 0) + 1);
    });
    const allConf = new Set([...conf1Map.keys(), ...conf2Map.keys()]);
    const conferentesData = Array.from(allConf).map((name) => ({
        name,
        conf1: conf1Map.get(name) || 0,
        conf2: conf2Map.get(name) || 0,
    }));

    // Chart: Top 10 Produtos
    const prodMap = new Map<string, number>();
    data.forEach((r) => {
        if (r.produto) prodMap.set(r.produto, (prodMap.get(r.produto) || 0) + 1);
    });
    const topProdutos = Array.from(prodMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

    // Sparkline (veículos últimos 7 dias mock)
    const sparkline = [
        { day: 'Seg', veiculos: 4 },
        { day: 'Ter', veiculos: 6 },
        { day: 'Qua', veiculos: 3 },
        { day: 'Qui', veiculos: 7 },
        { day: 'Sex', veiculos: 5 },
        { day: 'Sáb', veiculos: 2 },
        { day: 'Dom', veiculos: 1 },
    ];

    // Ranking: Top 12 tempo de doca
    const ranking = [...data]
        .filter(r => r.tempoGasto1 > 0)
        .sort((a, b) => (b.tempoGasto1 + b.tempoGasto2) - (a.tempoGasto1 + a.tempoGasto2))
        .slice(0, 12);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">Dashboard — Expedição</h1>
                <p className="text-sm text-slate-500 mt-1">Indicadores e análise gerencial de expedição</p>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                            <Truck size={18} className="text-slate-600" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 uppercase font-medium">Veículos</p>
                            <p className="text-xl font-bold text-slate-800">{totalVeiculos}</p>
                        </div>
                    </div>
                    <div className="flex gap-2 text-[10px] text-slate-500">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">Truck: {trucks}</span>
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">Carreta: {carretas}</span>
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded">BI-TREM: {biTrem}</span>
                    </div>
                </div>

                <KpiCard
                    label="% SLA"
                    value={`${slaPercentage}%`}
                    icon={<Clock size={18} />}
                    color={slaPercentage >= 85 ? 'text-emerald-600' : 'text-red-600'}
                    bgColor={slaPercentage >= 85 ? 'bg-emerald-50' : 'bg-red-50'}
                />
                <KpiCard
                    label="Tempo Médio Doca"
                    value={`${tempoMedio} min`}
                    icon={<Clock size={18} />}
                    color="text-blue-600"
                    bgColor="bg-blue-50"
                />

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                            <AlertTriangle size={18} className="text-amber-600" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 uppercase font-medium">Ocorrências</p>
                        </div>
                    </div>
                    <div className="flex gap-3 text-xs">
                        <span className="flex items-center gap-1 text-red-600">
                            <AlertTriangle size={12} /> {comOcorrencia} identificadas
                        </span>
                        <span className="flex items-center gap-1 text-emerald-600">
                            <CheckCircle2 size={12} /> {semOcorrencia} sem
                        </span>
                    </div>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tipo de veículo */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Quantidade por Tipo</h3>
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={tipoVeiculo}>
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                <YAxis hide />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                                <Bar dataKey="count" name="Veículos" fill="#f97316" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Sparkline veículos */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Veículos — Última Semana</h3>
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={sparkline} margin={{ top: 10, right: 10, bottom: 5, left: 10 }}>
                                <XAxis dataKey="day" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                <YAxis hide />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                                <Line
                                    type="monotone"
                                    dataKey="veiculos"
                                    stroke="#f97316"
                                    strokeWidth={3}
                                    dot={{ r: 5, fill: '#f97316', strokeWidth: 2, stroke: '#fff' }}
                                    activeDot={{ r: 7 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Conferentes (Stacked) */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Conferentes 1º / 2º</h3>
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={conferentesData}>
                                <XAxis dataKey="name" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                                <YAxis hide />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                                <Bar dataKey="conf1" name="1º Conferente" stackId="a" fill="#f97316" />
                                <Bar dataKey="conf2" name="2º Conferente" stackId="a" fill="#fb923c" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Top 10 Produtos */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Top 10 Produtos</h3>
                    <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topProdutos} layout="vertical">
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={110} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                                <Bar dataKey="count" name="Quantidade" fill="#f97316" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Ranking Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 bg-orange-50/50">
                    <h3 className="text-sm font-semibold text-slate-700">🏆 Top 12 — Maior Tempo de Doca</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-slate-100">
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">#</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">DT</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">Transportadora</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">Veículo</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">1º Conf.</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">Tempo Total (min)</th>
                                <th className="px-4 py-2 text-[11px] font-semibold text-slate-500 uppercase">SLA</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ranking.map((r, i) => (
                                <tr key={r.id} className="border-b border-slate-50 last:border-0">
                                    <td className="px-4 py-2 text-sm font-semibold text-slate-400">{i + 1}</td>
                                    <td className="px-4 py-2 text-sm font-medium text-slate-700">{r.numeroTransporte}</td>
                                    <td className="px-4 py-2 text-sm text-slate-600">{r.transportadora}</td>
                                    <td className="px-4 py-2 text-sm text-slate-600">{r.veiculo}</td>
                                    <td className="px-4 py-2 text-sm text-slate-600">{r.conferente1 || '—'}</td>
                                    <td className="px-4 py-2 text-sm text-orange-600 font-semibold">{r.tempoGasto1 + r.tempoGasto2}</td>
                                    <td className="px-4 py-2">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${r.statusSLA === 'Dentro do Prazo' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                            }`}>
                                            {r.statusSLA}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {ranking.length === 0 && (
                                <tr><td colSpan={7} className="px-4 py-6 text-center text-sm text-slate-400">Nenhum dado disponível</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

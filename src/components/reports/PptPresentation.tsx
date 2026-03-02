'use client';

import React, { useState, useMemo } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Download,
    ArrowLeft,
    Package,
    Truck,
    AlertTriangle,
    Clock,
    BarChart3,
    CheckCircle2,
    LayoutDashboard,
    Droplets,
    Users,
    Activity,
    Box,
    FileText,
    Calendar,
    ArrowUpRight,
    Search,
    Database,
    Target
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    Legend,
    LabelList,
    ComposedChart,
    Line
} from 'recharts';
import { InboundRecord, OutboundRecord, SLAStatus } from '@/types/logistics';
import { toPng } from 'html-to-image';

interface PptPresentationProps {
    inboundData: InboundRecord[];
    outboundData: OutboundRecord[];
    onBack: () => void;
}

const COLORS_SLA = ['#10b981', '#ef4444', '#94a3b8']; // Green (Dentro), Red (Fora), Gray (Pendente)
const COLORS_AVARIAS = ['#ef4444', '#10acd3ff', '#a855f7']; // Red (Avarias), Gray (Molhadura), Purple (Fastlog)
const COLORS_OUTBOUND_SLA = ['#10b981', '#ef4444', '#94a3b8']; // Orange (Dentro), Red (Fora)

export default function PptPresentation({ inboundData, outboundData, onBack }: PptPresentationProps) {
    const [currentSlide, setCurrentSlide] = useState(1);
    const totalSlides = 8;

    // --- Complex Data Aggregation ---
    const stats = useMemo(() => {
        // Global Inbound
        const totalPecas = inboundData.reduce((s, r) => s + (r.qtyPecas || 0), 0);
        const totalContainers = new Set(inboundData.map(r => r.idContainer)).size;
        const totalAvariasOnly = inboundData.reduce((s, r) => s + (r.avarias || 0), 0);
        const totalMolhadura = inboundData.reduce((s, r) => s + (r.molhadura || 0), 0);
        const totalAvariasGlobal = inboundData.reduce((s, r) => s + (r.totalAvarias || 0), 0);
        const totalFastlog = inboundData.reduce((s, r) => s + (r.fastlog || 0), 0);
        const containersWithAvarias = new Set(inboundData.filter(r => (r.totalAvarias || 0) > 0).map(r => r.idContainer)).size;

        // Global Outbound
        const totalTransportes = new Set(outboundData.map(r => r.numeroTransporte)).size;
        const totalVolumeOut = outboundData.reduce((s, r) => s + (r.volumeM3 || 0), 0);

        const validLeadTimes = outboundData.map(r => (r.tempoGasto1 || 0) + (r.tempoGasto2 || 0)).filter(t => t > 0);
        const avgLeadTime = validLeadTimes.length > 0
            ? Math.round(validLeadTimes.reduce((s: number, t: number) => s + t, 0) / validLeadTimes.length)
            : 0;

        // SLA Normalization helper (handles variations in data)
        const normalize = (val: any) => String(val || '').toLowerCase().trim();
        const isDentro = (r: any) => {
            const status = normalize(r.statusSLA);
            if (status.includes('dentro') || status.includes('no prazo') || status === 'ok') return true;
            if (status.includes('fora') || status.includes('atraso')) return false;

            // Fallback for Inbound (minutes)
            if (r.tempoGasto !== undefined && r.sla !== undefined) {
                return Number(r.tempoGasto) > 0 && Number(r.tempoGasto) <= Number(r.sla);
            }
            // Fallback for Outbound (minutes)
            if ((r.tempoGasto1 || r.tempoGasto2) && r.sla) {
                const totalGasto = (Number(r.tempoGasto1) || 0) + (Number(r.tempoGasto2) || 0);
                return totalGasto > 0 && totalGasto <= Number(r.sla);
            }
            return false;
        };
        const isFora = (r: any) => {
            const status = normalize(r.statusSLA);
            if (status.includes('fora') || status.includes('atraso')) return true;
            if (status.includes('dentro') || status.includes('no prazo') || status === 'ok') return false;

            // Fallback for Inbound
            if (r.tempoGasto !== undefined && r.sla !== undefined) {
                return Number(r.tempoGasto) > Number(r.sla);
            }
            // Fallback for Outbound
            if ((r.tempoGasto1 || r.tempoGasto2) && r.sla) {
                const totalGasto = (Number(r.tempoGasto1) || 0) + (Number(r.tempoGasto2) || 0);
                return totalGasto > Number(r.sla);
            }
            return false;
        };

        const inboundSLA = inboundData.filter(r => isDentro(r)).length;
        const inboundSLAPerc = inboundData.length > 0 ? (inboundSLA / inboundData.length) * 100 : 0;
        const inboundSLAFora = inboundData.filter(r => isFora(r)).length;

        const outboundSLA = outboundData.filter(r => isDentro(r)).length;
        const outboundSLAFora = outboundData.filter(r => isFora(r)).length;
        const outboundSLAPerc = outboundData.length > 0 ? (outboundSLA / outboundData.length) * 100 : 0;

        // Inbound Details (Product Type)
        const typeMap = new Map<string, number>();
        inboundData.forEach(r => {
            const type = r.tipo || 'OUTROS';
            typeMap.set(type, (typeMap.get(type) || 0) + (r.qtyPecas || 0));
        });
        const productTypeData = Array.from(typeMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        // Avarias por Localidade
        const locData = [
            { name: 'INÍCIO', value: inboundData.reduce((s, r) => s + (r.avInicio || 0), 0) },
            { name: 'MEIO', value: inboundData.reduce((s, r) => s + (r.avMeio || 0), 0) },
            { name: 'FIM', value: inboundData.reduce((s, r) => s + (r.avFinal || 0), 0) },
            { name: 'MOLHADURA', value: totalMolhadura },
        ];

        // Top Models with Damages
        const modelMap = new Map<string, { model: string, totalAvarias: number, damages: number, molhadura: number, fastlog: number }>();
        inboundData.forEach(r => {
            const m = r.modelo || 'N/A';
            const cur = modelMap.get(m) || { model: m, totalAvarias: 0, damages: 0, molhadura: 0, fastlog: 0 };
            cur.totalAvarias += (r.totalAvarias || 0);
            cur.damages += (r.avarias || 0);
            cur.molhadura += (r.molhadura || 0);
            cur.fastlog += (r.fastlog || 0);
            modelMap.set(m, cur);
        });

        const topModels = Array.from(modelMap.values())
            .sort((a, b) => b.totalAvarias - a.totalAvarias)
            .slice(0, 12);

        // Outbound Details: Top Clients
        const clientMap = new Map<string, number>();
        outboundData.forEach(r => {
            const c = r.cliente || 'N/A';
            clientMap.set(c, (clientMap.get(c) || 0) + (r.volumeM3 || 0));
        });
        const topClients = Array.from(clientMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);

        // Outbound Details: Transport Types
        const vehicleMap = new Map<string, number>();
        outboundData.forEach(r => {
            const v = r.veiculo || 'N/A';
            vehicleMap.set(v, (vehicleMap.get(v) || 0) + 1);
        });
        const vehicleData = Array.from(vehicleMap.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 6);

        // Outbound Ocorrencias
        const totalOcorrencias = outboundData.filter(r => r.ocorrencias).length;

        return {
            totalPecas,
            totalContainers,
            totalAvariasOnly,
            totalMolhadura,
            totalAvariasGlobal,
            totalFastlog,
            inboundSLAPerc,
            totalTransportes,
            totalVolumeOut,
            outboundSLAPerc,
            avgLeadTime,
            productTypeData,
            locData,
            topModels,
            topClients,
            vehicleData,
            totalOcorrencias,
            inboundSLA,
            inboundSLAFora,
            outboundSLA,
            outboundSLAFora,
            containersWithAvarias
        };
    }, [inboundData, outboundData]);

    const handleNext = () => setCurrentSlide(prev => Math.min(prev + 1, totalSlides));
    const handlePrev = () => setCurrentSlide(prev => Math.max(prev - 1, 1));

    const handleExport = async () => {
        const element = document.getElementById('ppt-content');
        if (!element) return;
        try {
            // High resolution export
            const dataUrl = await toPng(element, {
                backgroundColor: '#ffffff',
                quality: 1,
                pixelRatio: 3, // Premium quality
                cacheBust: true,
                style: {
                    borderRadius: '0' // Ensure no rounded corners in the final file if desired
                }
            });
            const link = document.createElement('a');
            link.download = `TCL-SEMP-SLIDE-${currentSlide}.png`;
            link.href = dataUrl;
            link.click();
        } catch (error) {
            console.error('Export error:', error);
        }
    };

    const renderSlide = () => {
        switch (currentSlide) {
            case 1: // SLIDE 01: CAPA
                return (
                    <div className="flex h-full w-full overflow-hidden bg-white">
                        <div className="w-[55%] p-12 flex flex-col justify-between relative">
                            <div className="space-y-8">
                                <div className="flex items-center gap-4">
                                    <div className="bg-[#ef4444] px-4 py-2 rounded">
                                        <span className="text-white font-black text-2xl tracking-tighter">TCL SEMP</span>
                                    </div>
                                </div>
                                <div className="space-y-2 pt-12">
                                    <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
                                        <LayoutDashboard size={16} />
                                        <span>Relatório Gerencial</span>
                                    </div>
                                    <h1 className="text-[64px] font-black leading-[0.9] text-slate-900 tracking-tighter uppercase">
                                        CONTROLE<br />
                                        <span className="text-slate-800">LOGÍSTICO</span>
                                    </h1>
                                    <div className="h-2 w-32 bg-[#ef4444] mt-4" />
                                </div>
                            </div>
                            <div className="space-y-6">
                                <h2 className="text-3xl font-bold text-slate-700 uppercase">Fevereiro 2026</h2>
                                <p className="text-slate-500 max-w-sm text-sm uppercase font-bold leading-relaxed">
                                    Análise de Recebimento e Expedição: KPI's, Performance SLA, e Insights Operacionais
                                </p>
                                <div className="flex items-center gap-10 pt-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-red-50 rounded-lg"><Calendar className="text-[#ef4444]" size={20} /></div>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Período</span>
                                            <span className="font-bold text-slate-800 text-sm">Fevereiro 2026</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-red-50 rounded-lg"><BarChart3 className="text-[#ef4444]" size={20} /></div>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Departamento</span>
                                            <span className="font-bold text-slate-800 text-sm">Logística</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="w-[45%] relative bg-slate-900 border-l border-white/10">
                            <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 to-slate-950 opacity-100 z-10" />
                            <img
                                src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=2000"
                                className="absolute inset-0 w-full h-full object-cover"
                                alt="Warehouse"
                            />
                            <div className="relative z-20 h-full w-full p-8 flex flex-col items-center justify-center space-y-8">
                                <div className="bg-slate-800/80 backdrop-blur-md rounded-full w-52 h-52 border border-white/10 flex flex-col items-center justify-center text-white shadow-2xl">
                                    <span className="text-[9px] font-normal text-slate-400 uppercase tracking-widest mb-1">Total de Avarias</span>
                                    <span className="text-5xl font-black">{stats.totalAvariasGlobal.toLocaleString('pt-BR')}</span>
                                    <span className="text-[8px] font-normal text-emerald-400 mt-2 uppercase">Avarias + Molhadura</span>
                                </div>
                                <div className="w-full space-y-3">
                                    <div className="bg-slate-800/80 backdrop-blur-md p-6 rounded-xl border-l-[6px] border-l-emerald-500 flex justify-between items-center text-white">
                                        <div className="flex flex-col">
                                            <span className="text-[14px] font-normal uppercase tracking-widest">Recebimento</span>
                                            <span className="text-[8px] text-slate-400 font-normal uppercase">Quantidade Recebida</span>
                                        </div>
                                        <span className="text-2xl font-black">{stats.totalPecas.toLocaleString('pt-BR')}</span>
                                    </div>
                                    <div className="bg-slate-800/80 backdrop-blur-md p-6 rounded-xl border-l-[6px] border-l-orange-500 flex justify-between items-center text-white">
                                        <div className="flex flex-col">
                                            <span className="text-[14px] font-normal uppercase tracking-widest">Expedição</span>
                                            <span className="text-[8px] text-slate-400 font-normal uppercase">Veículos Expedidos</span>
                                        </div>
                                        <span className="text-2xl font-black">{stats.totalTransportes.toLocaleString('pt-BR')}</span>
                                    </div>
                                </div>
                                <div className="bg-slate-800/80 backdrop-blur-md rounded-full w-52 h-52 border border-white/10 flex flex-col items-center justify-center text-white shadow-2xl">
                                    <span className="text-[8px] font-normal text-slate-400 uppercase tracking-widest mb-1">M³ Expedido</span>
                                    <span className="text-[28px] font-black">{Math.round(stats.totalVolumeOut).toLocaleString('pt-BR')} m³</span>
                                    <span className="text-[8px] font-normal text-orange-400 mt-2 uppercase">Volumes Expedidos</span>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 2: // SLIDE 02: RESUMO LOGÍSTICO
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-blue-600 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Resumo Logístico</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Resultados KPIs - Fevereiro</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm border border-black/5">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-2 gap-10">
                            <div className="space-y-6">
                                <div className="flex items-center gap-3 text-emerald-600 font-black uppercase tracking-widest text-[11px]">
                                    <div className="bg-emerald-500/10 p-2 rounded-lg"><Package size={18} /></div>
                                    <span>Inbound (Recebimento)</span>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#10b981' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Quantidade Recebida</span>
                                        <span className="text-3xl font-black text-slate-900">{stats.totalPecas.toLocaleString('pt-BR')}</span>
                                        <div className="bg-emerald-50 text-emerald-700 text-[9px] font-black px-3 py-1 rounded-full w-fit uppercase">
                                            {stats.totalContainers} Containers
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#f59e0b' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">SLA no Prazo</span>
                                        <span className="text-3xl font-black text-slate-900">{stats.inboundSLAPerc.toFixed(1)}%</span>
                                        <div className="text-[9px] font-black text-amber-500 uppercase flex items-center gap-1">
                                            <AlertTriangle size={12} /> {stats.inboundSLAPerc >= 80 ? 'Dentro da Meta' : 'Abaixo da Meta'}
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-36 border-l-[6px]" style={{ borderLeftColor: '#ef4444' }}>
                                        <div className="flex justify-between items-start w-full">
                                            <span className="text-[9px] font-black text-slate-400 uppercase">Quantidade de Avarias</span>
                                            <AlertTriangle className="text-red-400" size={16} />
                                        </div>
                                        <div className="mt-2 space-y-1">
                                            <div className="flex justify-between items-baseline">
                                                <span className="text-red-500 text-[10px] font-black uppercase">Avarias:</span>
                                                <span className="text-slate-800 font-black text-xl">{stats.totalAvariasOnly}</span>
                                            </div>
                                            <div className="flex justify-between items-baseline border-t border-slate-50 pt-1">
                                                <span className="text-blue-500 text-[10px] font-black uppercase">Molhadura:</span>
                                                <span className="text-slate-800 font-black text-xl">{stats.totalMolhadura}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#a855f7' }}>
                                        <div className="flex justify-between items-start w-full">
                                            <span className="text-[9px] font-black text-purple-400 uppercase">Causado Por</span>
                                            <Users className="text-purple-400" size={16} />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-xl font-black text-purple-600 uppercase tracking-tighter">FASTLOG</span>
                                            <span className="text-2xl font-black text-slate-900">{stats.totalFastlog}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="flex items-center gap-3 text-orange-500 font-black uppercase tracking-widest text-[11px]">
                                    <div className="bg-orange-500/10 p-2 rounded-lg"><Truck size={18} /></div>
                                    <span>Outbound (Expedição)</span>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#f59e0b' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Transportes Expedidos</span>
                                        <span className="text-4xl font-black text-slate-900">{stats.totalTransportes}</span>
                                        <div className="h-4" />
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#10b981' }}>
                                        <div className="flex justify-between items-start w-full">
                                            <span className="text-[9px] font-black text-slate-400 uppercase">Total de Volume</span>
                                            <Box className="text-emerald-500" size={16} />
                                        </div>
                                        <span className="text-3xl font-black text-slate-900">{Math.round(stats.totalVolumeOut).toLocaleString('pt-BR')} <span className="text-lg text-slate-400 font-bold uppercase tracking-tighter">m³</span></span>
                                        <div className="h-4" />
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#2563eb' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Taxa de Expedição (SLA)</span>
                                        <span className="text-3xl font-black text-slate-900">{stats.outboundSLAPerc.toFixed(1)}%</span>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">{outboundData.length} Operações</span>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-36 border-l-[6px]" style={{ borderLeftColor: '#ef4444' }}>
                                        <div className="flex justify-between items-start w-full">
                                            <span className="text-[9px] font-black text-slate-400 uppercase">Lead Time (Médio)</span>
                                            <Clock className="text-red-400" size={16} />
                                        </div>
                                        <span className="text-3xl font-black text-red-600">
                                            {Math.floor(stats.avgLeadTime / 60).toString().padStart(2, '0')}:{(stats.avgLeadTime % 60).toString().padStart(2, '0')}
                                        </span>
                                        <span className="text-[8px] font-black text-red-600 uppercase tracking-widest">Acima da taxa SLA</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 3: // SLIDE 03: ANÁLISE DETALHADA INBOUND
                const slaDataIn = [
                    { name: 'DENTRO', value: stats.inboundSLA },
                    { name: 'FORA', value: stats.inboundSLAFora },
                ].filter(d => d.value > 0);
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-emerald-600 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Análise Detalhada - Inbound</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Performance de SLA e Composição de Volumes</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm border border-black/5">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-2 gap-8">
                            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-10">
                                    <div className="flex items-center gap-2">
                                        <Clock className="text-orange-500" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Performance SLA</span>
                                    </div>
                                    <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-[9px] font-black uppercase">
                                        Total: {inboundData.length} Operações
                                    </div>
                                </div>
                                <div className="flex-1 flex flex-col items-center justify-center relative">
                                    <ResponsiveContainer width="100%" height={220}>
                                        <PieChart>
                                            <Pie data={slaDataIn} cx="50%" cy="50%" innerRadius={70} outerRadius={95} paddingAngle={5} dataKey="value">
                                                {slaDataIn.map((entry, index) => <Cell key={index} fill={COLORS_SLA[index]} />)}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">DENTRO DO PRAZO</span>
                                        <div className="text-4xl font-black text-emerald-500">{stats.inboundSLAPerc.toFixed(1)}%</div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3 mt-6">
                                    <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100 flex items-center justify-between">
                                        <span className="text-[9px] font-black text-emerald-800 uppercase">Dentro do Prazo</span>
                                        <span className="font-black text-emerald-900 text-sm">{stats.inboundSLA}</span>
                                    </div>
                                    <div className="bg-red-50 p-2.5 rounded-xl border border-red-100 flex items-center justify-between">
                                        <span className="text-[9px] font-black text-red-800 uppercase">Fora do Prazo</span>
                                        <span className="font-black text-red-900 text-sm">{stats.inboundSLAFora}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-10">
                                    <div className="flex items-center gap-2">
                                        <Box className="text-emerald-500" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Quantidade por Tipo de Produto</span>
                                    </div>
                                    <div className="bg-slate-50 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">Unidade: Peças</div>
                                </div>
                                <div className="flex-1">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={stats.productTypeData} layout="vertical" margin={{ left: 10, right: 30 }}>
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontWeight: 'black', fontSize: 11 }} />
                                            <Tooltip />
                                            <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={28}>
                                                <LabelList dataKey="value" position="right" formatter={(v: any) => v?.toLocaleString('pt-BR')} style={{ fill: '#475569', fontSize: 12, fontWeight: 'black' }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 4: // SLIDE 04: ANÁLISE DE AVARIAS
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-red-600 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Análise de Avarias</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Inbound – Detalhamento de Ocorrências</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm border border-black/5">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-12 gap-6">
                            <div className="col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-6">
                                    <div className="flex items-center gap-2">
                                        <BarChart3 className="text-red-500" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Avarias por Localidade</span>
                                    </div>
                                    <div className="bg-red-100 text-red-700 px-3 py-2 rounded-full text-[9px] font-black uppercase">Total: {stats.totalAvariasGlobal}</div>
                                </div>
                                <div className="flex-1">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={stats.locData} margin={{ top: 20, right: 20, left: 10, bottom: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#0e0e0eff', fontWeight: 'black', fontSize: 12 }} />
                                            <YAxis hide />
                                            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={45}>
                                                {stats.locData.map((e, i) => <Cell key={i} fill={['#ef4444', '#64748b', '#94a3b8', '#3b82f6'][i]} />)}
                                                <LabelList dataKey="value" position="top" style={{ fill: '#1e293b', fontSize: 12, fontWeight: 'black' }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="col-span-6 flex flex-col gap-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between border-l-[6px] h-28" style={{ borderLeftColor: '#2563eb' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Taxa de Avarias</span>
                                        <span className="text-3xl font-black text-slate-900">{((stats.totalAvariasGlobal / (stats.totalPecas || 1)) * 100).toFixed(2)}%</span>
                                        <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full w-fit uppercase">{stats.containersWithAvarias} Containers</span>
                                    </div>
                                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between border-l-[6px] h-28" style={{ borderLeftColor: '#a855f7' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Causado por FASTLOG</span>
                                        <span className="text-3xl font-black text-slate-900">{stats.totalFastlog}</span>
                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Abaixo da Meta</span>
                                    </div>
                                </div>
                                <div className="flex-1 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col">
                                    <div className="flex items-center gap-2 mb-4">
                                        <div className="bg-orange-500 p-1.5 rounded-lg"><Package className="text-white" size={14} /></div>
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Top 10 Produtos Avariados</span>
                                    </div>
                                    <div className="flex-1">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={stats.topModels.slice(0, 10)} layout="vertical" margin={{ left: -10, right: 30 }}>
                                                <XAxis type="number" hide />
                                                <YAxis dataKey="model" type="category" width={80} axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 'black', fill: '#64748b' }} />
                                                <Bar dataKey="totalAvarias" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={22}>
                                                    <LabelList dataKey="totalAvarias" position="right" style={{ fontSize: 11, fontWeight: 'black', fill: '#475569' }} />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 5: // SLIDE 05: ANÁLISE MODELOS (GRID)
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-orange-500 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Análise Modelos</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Detalhamento de Avarias por Modelos</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-md p-5 overflow-hidden">
                            <div className="grid grid-cols-4 gap-4 h-full">
                                {stats.topModels.map((m, idx) => {
                                    const cData = [{ name: 'Avarias', value: m.damages }, { name: 'Molhadura', value: m.molhadura }, { name: 'Fastlog', value: m.fastlog }];
                                    const total = m.damages + m.molhadura + m.fastlog || 1;
                                    return (
                                        <div key={idx} className="bg-slate-50/70 rounded-2xl border border-slate-100 p-2.5 flex flex-col">
                                            <span className="text-[11px] font-black text-black-700 text-center mb-2 uppercase truncate px-1 border-b border-slate-200/50 pb-1">{m.model} - {m.totalAvarias}</span>
                                            <div className="flex-1">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={cData} margin={{ top: 15, bottom: 5 }}>
                                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'black', fill: '#0c0c0cff' }} />
                                                        <YAxis hide />
                                                        <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                                                            {cData.map((e, i) => <Cell key={i} fill={COLORS_AVARIAS[i]} />)}
                                                            <LabelList dataKey="value" position="top" style={{ fontSize: 11, fontWeight: 'black', fill: '#ff0000ff' }} formatter={(v: any) => total > 0 ? `${((v / total) * 100).toFixed(0)}%` : '0%'} />
                                                            <LabelList dataKey="value" position="center" style={{ fontSize: 11, fontWeight: 'black', fill: '#fff' }} />
                                                        </Bar>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                );

            case 6: // SLIDE 06: ANÁLISE DETALHADA - OUTBOUND
                const slaDataOut = [
                    { name: 'DENTRO', value: stats.outboundSLA },
                    { name: 'FORA', value: stats.outboundSLAFora },
                ].filter(d => d.value > 0);
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-orange-500 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Análise Detalhada - Outbound</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Performance de SLA e Top Clientes</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-2 gap-8">
                            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-10">
                                    <div className="flex items-center gap-2">
                                        <Clock className="text-orange-500" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Performance SLA</span>
                                    </div>
                                    <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-[9px] font-black uppercase">Total: {outboundData.length} Operações</div>
                                </div>
                                <div className="flex-1 flex flex-col items-center justify-center relative">
                                    <ResponsiveContainer width="100%" height={220}>
                                        <PieChart>
                                            <Pie data={slaDataOut} cx="50%" cy="50%" innerRadius={70} outerRadius={95} paddingAngle={5} dataKey="value">
                                                {slaDataOut.map((e, i) => <Cell key={i} fill={COLORS_OUTBOUND_SLA[i]} />)}
                                            </Pie>
                                            <Tooltip />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">DENTRO DO PRAZO</span>
                                        <div className="text-4xl font-black text-orange-500">{stats.outboundSLAPerc.toFixed(1)}%</div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3 mt-6">
                                    <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-100 flex items-center justify-between">
                                        <span className="text-[9px] font-black text-amber-800 uppercase">Dentro do Prazo</span>
                                        <span className="font-black text-amber-900 text-sm">{stats.outboundSLA}</span>
                                    </div>
                                    <div className="bg-red-50 p-2.5 rounded-xl border border-red-100 flex items-center justify-between">
                                        <span className="text-[9px] font-black text-red-800 uppercase">Fora do Prazo</span>
                                        <span className="font-black text-red-900 text-sm">{stats.outboundSLAFora}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-10">
                                    <div className="flex items-center gap-2">
                                        <Users className="text-blue-600" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Top 5 Clientes - por Volumes Expedidos</span>
                                    </div>
                                    <div className="bg-slate-50 text-slate-500 px-3 py-1 rounded-full text-[9px] font-black uppercase">Unidade: m³</div>
                                </div>
                                <div className="flex-1">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={stats.topClients} layout="vertical" margin={{ left: 10, right: 40 }}>
                                            <XAxis type="number" hide />
                                            <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontWeight: 'black', fontSize: 10 }} width={100} />
                                            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={22}>
                                                {stats.topClients.map((e, i) => <Cell key={i} fill={['#cbd5e1', '#94a3b8', '#3b82f6', '#2563eb', '#1e3a8a'][i]} />)}
                                                <LabelList dataKey="value" position="right" formatter={(v: any) => Math.round(v || 0).toLocaleString('pt-BR')} style={{ fill: '#475569', fontSize: 10, fontWeight: 'black' }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 7: // SLIDE 07: ANÁLISE DETALHADA TRANSPORTES
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-red-600 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Análise Detalhada Transportes</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Outbound – Detalhamento de Ocorrências</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-12 gap-6">
                            <div className="col-span-6 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                <div className="flex justify-between items-center mb-8">
                                    <div className="flex items-center gap-2">
                                        <Truck className="text-orange-500" size={20} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Veículos Expedidos - Tipos</span>
                                    </div>
                                    <div className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-[9px] font-black uppercase">Total Veículos: {stats.totalTransportes}</div>
                                </div>
                                <div className="flex-1">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={stats.vehicleData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontWeight: 'black', fontSize: 10 }} />
                                            <YAxis hide />
                                            <Bar dataKey="value" fill="#f76a0dff" radius={[6, 6, 0, 0]} barSize={40}>
                                                <LabelList dataKey="value" position="top" style={{ fill: '#1e293b', fontSize: 11, fontWeight: 'black' }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="col-span-6 flex flex-col gap-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between border-l-[6px] h-28" style={{ borderLeftColor: '#1e3a8a' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Total de DT's Expedidos</span>
                                        <span className="text-4xl font-black text-slate-900">{stats.totalTransportes}</span>
                                    </div>
                                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between border-l-[6px] h-28" style={{ borderLeftColor: '#ef4444' }}>
                                        <span className="text-[9px] font-black text-slate-400 uppercase">Total de Ocorrências</span>
                                        <span className="text-4xl font-black text-slate-900">{stats.totalOcorrencias}</span>
                                    </div>
                                </div>
                                <div className="flex-1 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col">
                                    <div className="flex items-center gap-2 mb-8">
                                        <FileText className="text-slate-400" size={18} />
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Ocorrências de Separação</span>
                                    </div>
                                    <div className="grid grid-rows-2 gap-4 h-full">
                                        <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-100">
                                            <div className="flex items-center gap-4">
                                                <div className="bg-white p-2 rounded-xl shadow-sm"><Box className="text-orange-400" size={24} /></div>
                                                <span className="text-xs font-black text-slate-700 uppercase">Ocorrências Identificadas</span>
                                            </div>
                                            <span className="text-3xl font-black text-red-500">{stats.totalOcorrencias}</span>
                                        </div>
                                        <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-100">
                                            <div className="flex items-center gap-4">
                                                <div className="bg-white p-2 rounded-xl shadow-sm"><CheckCircle2 className="text-emerald-500" size={24} /></div>
                                                <span className="text-xs font-black text-slate-700 uppercase">Sem Ocorrências</span>
                                            </div>
                                            <span className="text-3xl font-black text-emerald-600">{outboundData.length - stats.totalOcorrencias}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 8: // SLIDE 08: CONCLUSÕES FINAIS E MELHORIAS
                return (
                    <div className="h-full w-full bg-[#f8fafc] p-10 flex flex-col">
                        <div className="flex justify-between items-start mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-1.5 h-10 bg-red-600 rounded-full" />
                                <div className="flex flex-col">
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Conclusões Finais e Melhorias</h2>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Plano de Ação e Metas Estratégicas</span>
                                </div>
                            </div>
                            <div className="bg-[#ef4444] px-4 py-2 rounded shadow-sm">
                                <span className="text-white font-black text-sm tracking-tighter uppercase">TCL SEMP</span>
                            </div>
                        </div>
                        <div className="flex-1 grid grid-cols-12 gap-8">
                            <div className="col-span-5 space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Target className="text-blue-900" size={20} />
                                    <span className="text-xs font-black text-slate-800 uppercase tracking-tighter">Prioridades Operacionais</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 border-l-[6px] shadow-sm h-24 flex flex-col justify-center" style={{ borderLeftColor: '#ef4444' }}>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Inbound (Avarias)</span>
                                    <span className="text-[11px] font-black text-slate-700 uppercase leading-tight">Reduzir índice de avarias em <span className="text-red-500">15%</span> via treinamento.</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 border-l-[6px] shadow-sm h-24 flex flex-col justify-center" style={{ borderLeftColor: '#f59e0b' }}>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Expedição (SLA)</span>
                                    <span className="text-[11px] font-black text-slate-700 uppercase leading-tight">Melhorar Lead Time médio para <span className="text-orange-500">01:30</span> h:m.</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 border-l-[6px] shadow-sm h-24 flex flex-col justify-center" style={{ borderLeftColor: '#3b82f6' }}>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">FASTLOG Control</span>
                                    <span className="text-[11px] font-black text-slate-700 uppercase leading-tight">Auditoria semanal de causas para zerar reincidência.</span>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 border-l-[6px] shadow-sm h-24 flex flex-col justify-center" style={{ borderLeftColor: '#10b981' }}>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Qualidade Geral</span>
                                    <span className="text-[11px] font-black text-slate-700 uppercase leading-tight">Manter SLA de recebimento acima de <span className="text-emerald-500">95%</span>.</span>
                                </div>
                            </div>
                            <div className="col-span-7 flex flex-col">
                                <div className="bg-white rounded-[40px] p-8 border border-slate-200 shadow-sm flex-1 flex flex-col">
                                    <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                                        <div className="bg-blue-900 p-2 rounded-xl"><Database className="text-white" size={20} /></div>
                                        <span className="text-sm font-black text-slate-800 uppercase tracking-tighter">Diretrizes de Qualidade de Dados</span>
                                    </div>
                                    <div className="space-y-6 flex-1">
                                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 border-l-[6px]" style={{ borderLeftColor: '#ef4444' }}>
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Monitoramento Ativo</span>
                                            <p className="text-xs font-black text-slate-600 uppercase leading-relaxed">Implementação de checkpoint digital em cada estágio da conferência para garantir acuracidade de 100%.</p>
                                        </div>
                                        <div className="mt-auto pt-4">
                                            <div className="bg-[#1e293b] rounded-[30px] p-8 min-h-[160px] flex flex-col justify-center text-white relative overflow-hidden">
                                                <div className="absolute top-0 right-0 p-6 opacity-10"><BarChart3 size={80} /></div>
                                                <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] mb-4">Insights de Performance</span>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase mb-1">Avarias Acumuladas</span>
                                                        <span className="text-2xl font-black text-emerald-400">{stats.totalAvariasGlobal} <span className="text-xs font-bold text-slate-500">PÇS</span></span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase mb-1">Volume Expedido</span>
                                                        <span className="text-2xl font-black text-orange-400">{Math.round(stats.totalVolumeOut).toLocaleString('pt-BR')} <span className="text-xs font-bold text-slate-500 uppercase">m³</span></span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            default: return null;
        }
    };

    return (
        <div className="max-w-[1400px] mx-auto space-y-6 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 px-2 no-print">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-3 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 text-slate-600 transition-all shadow-sm active:scale-95"><ArrowLeft size={20} /></button>
                    <div>
                        <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Relatório de Apresentação</h1>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Modo de Apresentação PPT</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={handleExport} className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 font-black text-xs shadow-xl transition-all active:scale-95"><Download size={18} /> EXPORTAR SLIDE ATUAL</button>
                    <div className="flex items-center bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
                        <button onClick={handlePrev} disabled={currentSlide === 1} className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-30 disabled:hover:bg-transparent transition-all"><ChevronLeft size={24} /></button>
                        <div className="px-6 text-sm font-black text-slate-900 border-x border-slate-100 min-w-[100px] text-center">SLIDE <span className="text-xl">{currentSlide}</span> <span className="text-slate-300 mx-1">/</span> {totalSlides}</div>
                        <button onClick={handleNext} disabled={currentSlide === totalSlides} className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl disabled:opacity-30 disabled:hover:bg-transparent transition-all"><ChevronRight size={24} /></button>
                    </div>
                </div>
            </div>
            <div id="ppt-content" className="relative w-full aspect-[16/9] shadow-2xl rounded-[40px] overflow-hidden border border-white">
                {renderSlide()}
            </div>
            <div className="flex justify-center gap-3 no-print">
                {Array.from({ length: totalSlides }).map((_, i) => (
                    <button key={i} onClick={() => setCurrentSlide(i + 1)} className={`transition-all duration-300 h-2 rounded-full ${currentSlide === i + 1 ? 'bg-slate-900 w-12' : 'bg-slate-300 hover:bg-slate-400 w-2'}`} />
                ))}
            </div>
        </div>
    );
}

'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import KpiCard from '@/components/ui/KpiCard';
import { cn } from '@/lib/utils';
import { isInboundRowWarning, formatDateBR, formatDurationHM, formatTimeHM, formatQuantityBR, formatVolumeBR, parseQuantityBR, parseVolumeBR, isDAT, isDATValue } from '@/lib/calculations';


import { InboundRecord, SLAStatus, DockStatus } from '@/types/logistics';
import { supabase } from '@/lib/supabase';
import {
    Package, CheckSquare, AlertTriangle, Droplets, Users, Clock, X, Save, CheckCircle
} from 'lucide-react';
import SuccessModal from '@/components/ui/SuccessModal';

type FilterPeriod = 'hoje' | 'semana' | 'mes';

const inp = 'w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400';
const lbl = 'block text-xs font-medium text-slate-600 mb-1';

function calcTempo(inicio: string, fim: string): number {
    if (!inicio || !fim) return 0;
    const [h1, m1] = inicio.split(':').map(Number);
    const [h2, m2] = fim.split(':').map(Number);
    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diff < 0) diff += 24 * 60;
    return diff;
}

function formatTempo(mins: number): string {
    if (!mins) return '—';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}min` : `${m} min`;
}

// Convert minutes to HH:MM:SS string for Postgres 'time' columns
const toTimeStr = (mins: number) => {
    if (mins <= 0) return '00:00:00';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
};

// Convert empty string to null for DB compatibility (Postgres date/time types)
const toNull = (v: any) => (typeof v === 'string' && v.trim() === '') ? null : v;


export default function RecebimentoPage() {
    const { state, refreshData } = useApp();
    const [filter, setFilter] = useState<FilterPeriod>('hoje');
    const [editRow, setEditRow] = useState<InboundRecord | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<Partial<InboundRecord>>({});
    const [showSuccess, setShowSuccess] = useState(false);

    const filteredData = useMemo(() => {
        const now = new Date();
        const sorted = [...state.inboundData].sort((a, b) => {
            const dateA = a.dataProg || a.createdAt || '';
            const dateB = b.dataProg || b.createdAt || '';
            if (dateA !== dateB) return dateA.localeCompare(dateB);

            // Agrupar por container no mesmo dia
            const contA = (a.idContainer || '').trim();
            const contB = (b.idContainer || '').trim();
            if (contA !== contB) return contA.localeCompare(contB);

            const timeA = a.horarioProgramado || '';
            const timeB = b.horarioProgramado || '';
            return timeA.localeCompare(timeB);
        });

        const filtered = sorted.filter((r) => {
            const raw = r.dataProg || r.createdAt || '';
            if (!raw) return false;

            // Robust parsing for YYYY-MM-DD or ISO strings in local time
            const d = new Date(raw.includes('T') ? raw : raw + 'T00:00:00');
            if (isNaN(d.getTime())) return false;

            if (filter === 'hoje') {
                return d.getFullYear() === now.getFullYear() &&
                    d.getMonth() === now.getMonth() &&
                    d.getDate() === now.getDate();
            }
            if (filter === 'semana') {
                const weekAgo = new Date(now);
                weekAgo.setDate(weekAgo.getDate() - 7);
                weekAgo.setHours(0, 0, 0, 0);
                return d >= weekAgo;
            }
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });

        // Calcular numeração sequencial diária
        let lastDate = '';
        let currentSeq = 0;
        const dayContainerMap = new Map<string, number>();

        return filtered.map(r => {
            const dateStr = r.dataProg || '';
            const containerId = (r.idContainer || '').trim();

            if (dateStr !== lastDate) {
                lastDate = dateStr;
                currentSeq = 1;
                dayContainerMap.clear();
                if (containerId) dayContainerMap.set(containerId, currentSeq);
            } else if (containerId) {
                if (!dayContainerMap.has(containerId)) {
                    currentSeq++;
                    dayContainerMap.set(containerId, currentSeq);
                }
            }

            const seq = containerId ? (dayContainerMap.get(containerId) || currentSeq) : currentSeq;
            return { ...r, seqNum: seq };
        });
    }, [state.inboundData, filter]);

    const logisticsData = useMemo(() => filteredData.filter(r => !isDAT(r)), [filteredData]);

    const containerCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        logisticsData.forEach(r => {
            const id = r.idContainer?.trim();
            if (id) counts[id] = (counts[id] || 0) + 1;
        });
        return counts;
    }, [logisticsData]);

    const totalContainers = Object.keys(containerCounts).length;
    const totalPecas = logisticsData.reduce((s, r) => s + r.qtyPecas, 0);
    const totalAvarias = logisticsData.reduce((s, r) => s + (Number(r.avarias) || 0), 0);
    const totalMolhadura = logisticsData.reduce((s, r) => s + r.molhadura, 0);
    const totalFastlog = logisticsData.reduce((s, r) => s + r.fastlog, 0);
    const withTime = logisticsData.filter(r => (Number(r.tempoGasto) || 0) > 0);
    const tempoMedio = withTime.length > 0
        ? Math.round(withTime.reduce((s, r) => s + Number(r.tempoGasto), 0) / withTime.length)
        : 0;


    function openEdit(row: InboundRecord) {
        setEditRow(row);
        setForm({ ...row });
    }

    function closeEdit() { setEditRow(null); setForm({}); }

    async function handleSave() {
        if (!editRow) return;
        setSaving(true);
        try {
            const tempo = calcTempo(String(form.horaInicio ?? ''), String(form.horaFim ?? ''));
            const slaStatus = tempo <= 0 ? 'Pendente' : tempo <= 180 ? 'Dentro do Prazo' : 'Fora do Prazo';

            const totalAv = (Number(form.avarias) || 0) + (Number(form.molhadura) || 0);

            const { error: updateError } = await supabase.from('inbound_items').update({
                origem: form.origem,
                container_id: form.idContainer,
                nota_fiscal: form.numeroNF,
                cod_produto: form.codProduto,
                descricao: form.descricao,
                tipo: form.tipo,
                modelo: form.modelo,
                data_program: toNull(form.dataProg),
                horario_programado: toNull(form.horarioProgramado),
                obs: form.observacao, // DB 'obs' -> JS 'observacao'
                volume_m3: parseVolumeBR(String(form.volumeM3 ?? '')),
                quantidade: parseQuantityBR(String(form.qtyPecas ?? '')),
                doca: form.doca,
                chegada_paf: toNull(form.chegadaPAF),
                hora_inicio: toNull(form.horaInicio),
                hora_fim: toNull(form.horaFim),
                avarias: Number(form.avarias ?? 0),
                molhadura: Number(form.molhadura ?? 0),
                av_fim: Number(form.avInicio ?? 0), // DB 'av_fim' -> JS 'avInicio'
                av_meio: Number(form.avMeio ?? 0),
                av_inicio: Number(form.avFinal ?? 0), // DB 'av_inicio' -> JS 'avFinal'
                fastlog: Number(form.fastlog ?? 0),
                conferente: form.conferente,
                status_chegada_paf: form.statusChegadaPAF,
                observacao: form.obs, // DB 'observacao' -> JS 'obs'
                status_doca: form.statusDoca,
                total_avarias: totalAv,
                tempo_gasto: toTimeStr(Math.floor(tempo)),
                status_sla: slaStatus,
            }).eq('id', editRow.id);

            if (updateError) throw updateError;

            await refreshData();
            closeEdit();
            setShowSuccess(true);
        } catch (err: any) {
            console.error('save inbound error', err);
            window.alert('Erro ao salvar no banco de dados: ' + (err.message || 'Erro desconhecido'));

        } finally {
            setSaving(false);
        }
    }

    const slaLabel = (v: string) => {
        const val = v?.trim() || 'Pendente';
        const isDentro = val.toLowerCase().includes('dentro');
        const isFora = val.toLowerCase().includes('fora');

        if (isDentro) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700 border border-emerald-200">
                    {val}
                </span>
            );
        }
        if (isFora) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-100 text-red-700 border border-red-200">
                    {val}
                </span>
            );
        }

        return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-500 border border-slate-200">
                {val}
            </span>
        );
    };



    const columns = [
        { key: 'seqNum', label: 'Nº', w: '40px', render: (v: unknown) => String(v).padStart(2, '0') },
        { key: 'origem', label: 'ORIGEM' },
        {
            key: 'idContainer',
            label: 'ID CONTAINER',
            render: (v: unknown) => {
                const id = String(v || '').trim();
                const isDuplicate = containerCounts[id] > 1;
                return (
                    <span className={isDuplicate ? 'text-red-600 font-bold' : ''}>
                        {id || '—'}
                    </span>
                );
            }
        },
        { key: 'numeroNF', label: 'NOTA FISCAL', render: (v: unknown) => isDATValue(String(v)) ? 'DAT' : String(v || '—') },
        { key: 'codProduto', label: 'COD. PRODUTO', render: (v: unknown) => isDATValue(String(v)) ? 'DAT' : String(v || '—') },
        { key: 'descricao', label: 'DESCRIÇÃO', render: (v: unknown, r: InboundRecord) => isDAT(r) ? 'Cód. Não se Aplica' : String(v || '—') },
        { key: 'tipo', label: 'TIPO', render: (v: unknown, r: InboundRecord) => isDAT(r) ? '' : String(v || '—') },
        { key: 'modelo', label: 'MODELO', render: (v: unknown, r: InboundRecord) => isDAT(r) ? '' : String(v || '—') },
        { key: 'dataProg', label: 'DATA PROGRAMADA', render: (v: unknown) => formatDateBR(String(v || '')) },
        { key: 'horarioProgramado', label: 'HORA PROGRAM', render: (v: unknown) => formatTimeHM(String(v || '')) },
        { key: 'observacao', label: 'OBS.' }, // Supabase: obs
        { key: 'volumeM3', label: 'VOL. M³', render: (v: unknown) => formatVolumeBR(v as number) },
        { key: 'qtyPecas', label: 'QTY PÇS', render: (v: unknown) => formatQuantityBR(v as number) },

        { key: 'doca', label: 'DOCA', render: (v: unknown, _r: InboundRecord) => v || '—' },
        { key: 'chegadaPAF', label: 'CHEGADA NO PAF', render: (v: unknown, _r: InboundRecord) => v || '—' },
        { key: 'horaInicio', label: 'HORA INÍCIO', render: (v: unknown) => formatTimeHM(String(v || '')) },
        { key: 'horaFim', label: 'HORA FIM', render: (v: unknown) => formatTimeHM(String(v || '')) },
        {
            key: 'tempoGasto', label: 'TEMPO DESCARGA',
            render: (v: unknown) => typeof v === 'number' ? formatDurationHM(v) : v || '—',
        },
        { key: 'sla', label: 'SLA', render: (v: unknown) => typeof v === 'number' ? formatDurationHM(v) : v || '—' },
        { key: 'avarias', label: 'AVARIAS', render: (v: unknown, _r: InboundRecord) => v ?? '—' },
        { key: 'molhadura', label: 'MOLHADURA', render: (v: unknown, _r: InboundRecord) => v ?? '—' },
        { key: 'avInicio', label: 'AV_INICIO', render: (v: unknown, _r: InboundRecord) => v ?? '—' }, // Supabase av_fim
        { key: 'avMeio', label: 'AV_MEIO', render: (v: unknown, _r: InboundRecord) => v ?? '—' },
        { key: 'avFinal', label: 'AV_FIM', render: (v: unknown, _r: InboundRecord) => v ?? '—' },   // Supabase av_inicio
        { key: 'fastlog', label: 'FASTLOG', render: (v: unknown, _r: InboundRecord) => v ?? '—' },
        { key: 'conferente', label: 'CONFERENTE', render: (v: unknown, _r: InboundRecord) => v || '—' },
        { key: 'statusSLA', label: 'STATUS SLA', render: (v: unknown, _r: InboundRecord) => slaLabel(String(v ?? '')) },
        { key: 'statusChegadaPAF', label: 'STATUS CHEGADA NO PAF', render: (v: unknown, _r: InboundRecord) => v || '—' },
        { key: 'obs', label: 'OBS', render: (v: unknown, _r: InboundRecord) => v || '—' }, // Supabase observacao
        {
            key: 'statusDoca', label: 'STATUS_DOCA',
            render: (v: unknown) => {
                const val = String(v ?? '').trim();
                if (val.toLowerCase() === 'conferido') {
                    return (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700 border border-emerald-200">
                            {val}
                        </span>
                    );
                }
                return val || '—';
            }
        },
        { key: 'totalAvarias', label: 'TOTAL AVARIAS', render: (v: unknown, _r: InboundRecord) => v ?? '—' },
    ];

    const f = (key: keyof InboundRecord) => {
        const isProductCode = key === 'codProduto';
        const val = String(form[key] ?? '').trim();

        // Fields that trigger the "yellow row" condition
        const mandatoryFields = ['codProduto', 'qtyPecas', 'volumeM3', 'doca', 'conferente', 'horaInicio', 'horaFim'];
        const isMissing = mandatoryFields.includes(key) && val === '';

        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const newVal = e.target.value;
            setForm(prev => {
                const updated = { ...prev, [key]: newVal };

                if (isDATValue(newVal)) {
                    if (key === 'codProduto' || key === 'numeroNF') {
                        return {
                            ...updated,
                            descricao: 'Cód. Não se Aplica',
                            tipo: '',
                            modelo: ''
                        };
                    }
                }

                if (isProductCode && state.produtos) {
                    const found = state.produtos.find(p => p.codigo.toLowerCase() === newVal.toLowerCase());
                    if (found) {
                        return {
                            ...updated,
                            descricao: found.descricao,
                            tipo: found.tipo,
                            modelo: found.modelo
                        };
                    }
                }

                return updated;
            });
        };

        return (
            <input
                className={cn(inp, isMissing && "bg-red-50 border-red-200 focus:ring-red-400/40 focus:border-red-400")}
                value={String(form[key] ?? '')}
                onChange={handleChange}
            />
        );
    };

    const fn = (key: keyof InboundRecord) => {
        const val = form[key];
        const isMissing = (key === 'qtyPecas' || key === 'volumeM3') && (!val || Number(val) === 0);

        return (
            <input
                type="number"
                className={cn(inp, isMissing && "bg-red-50 border-red-200 focus:ring-red-400/40 focus:border-red-400")}
                value={String(form[key] ?? '')}
                onChange={e => setForm(prev => ({ ...prev, [key]: Number(e.target.value) }))}
            />
        );
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Recebimento</h1>
                    <p className="text-sm text-slate-500 mt-1">Operação de entrada de containers</p>
                </div>
                <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
                    {(['hoje', 'semana', 'mes'] as FilterPeriod[]).map((p) => (
                        <button key={p} onClick={() => setFilter(p)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === p ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            {p === 'hoje' ? 'Hoje' : p === 'semana' ? 'Semana' : 'Mês'}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <KpiCard label="Containers" value={totalContainers} icon={<Package size={18} />} color="text-emerald-600" bgColor="bg-emerald-50" />
                <KpiCard label="QTDe Recebida" value={formatQuantityBR(totalPecas)} icon={<CheckSquare size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="Avarias" value={totalAvarias} icon={<AlertTriangle size={18} />} color="text-red-600" bgColor="bg-red-50" />
                <KpiCard label="Molhadura" value={totalMolhadura} icon={<Droplets size={18} />} color="text-blue-600" bgColor="bg-blue-50" />
                <KpiCard label="Fastlog" value={totalFastlog} icon={<Users size={18} />} color="text-purple-600" bgColor="bg-purple-50" />
                <KpiCard label="Tempo Médio" value={formatDurationHM(tempoMedio)} icon={<Clock size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
            </div>

            {/* Legend */}
            <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="inline-block w-3 h-3 rounded bg-yellow-100 border border-yellow-300" />
                <span>Linha amarela = campos obrigatórios em falta (clique para editar)</span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-emerald-50">
                        <tr>
                            {columns.map(col => (
                                <th key={col.key} className="px-4 py-2.5 font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap border-b border-slate-200">
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredData.length === 0 ? (
                            <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-slate-400">Nenhum registro encontrado</td></tr>
                        ) : filteredData.map((row, i) => {
                            const warn = isInboundRowWarning(row);
                            return (
                                <tr key={row.id ?? i}
                                    onClick={() => openEdit(row)}
                                    className={`border-b border-slate-100 last:border-0 cursor-pointer transition-colors hover:brightness-95 ${warn ? 'bg-yellow-50' : 'bg-white hover:bg-slate-50/60'}`}>
                                    {columns.map(col => (
                                        <td key={col.key} className="px-4 py-2 text-slate-700 whitespace-nowrap">
                                            {col.render
                                                ? (col.render((row as unknown as Record<string, unknown>)[col.key], row) as React.ReactNode)
                                                : (() => { const v = (row as unknown as Record<string, unknown>)[col.key]; return (v !== null && v !== undefined && v !== '') ? String(v) : '—'; })()}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Edit Modal */}
            {editRow && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 bg-emerald-50 rounded-t-2xl">
                            <div>
                                <h2 className="text-base font-bold text-emerald-800">Editar Recebimento</h2>
                                <p className="text-xs text-emerald-600 mt-0.5">Container: <strong>{editRow.idContainer || '—'}</strong></p>
                            </div>
                            <button onClick={closeEdit} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"><X size={18} /></button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-5">
                            {/* Row 1 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Origem</label>{f('origem')}</div>
                                <div><label className={lbl}>ID Container</label>{f('idContainer')}</div>
                                <div><label className={lbl}>Nº NF</label>{f('numeroNF')}</div>
                                <div><label className={lbl}>Cód. Produto</label>{f('codProduto')}</div>
                            </div>
                            {/* Row 2 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div className="col-span-2"><label className={lbl}>Descrição</label>{f('descricao')}</div>
                                <div><label className={lbl}>Tipo</label>{f('tipo')}</div>
                                <div><label className={lbl}>Modelo</label>{f('modelo')}</div>
                            </div>
                            {/* Row 3 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Data Prog.</label>{f('dataProg')}</div>
                                <div><label className={lbl}>Hor. Programado</label>{f('horarioProgramado')}</div>
                                <div><label className={lbl}>OBS.</label>{f('observacao')}</div>
                                <div><label className={lbl}>Volume M³</label>{fn('volumeM3')}</div>
                            </div>
                            {/* Row 4 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>QTY PÇS</label>{fn('qtyPecas')}</div>
                                <div><label className={lbl}>Doca</label>{f('doca')}</div>
                                <div><label className={lbl}>Chegada PAF</label>{f('chegadaPAF')}</div>
                                <div><label className={lbl}>Conferente</label>{f('conferente')}</div>
                            </div>
                            {/* Row 5 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Hora Início</label>{f('horaInicio')}</div>
                                <div><label className={lbl}>Hora Fim</label>{f('horaFim')}</div>
                                <div><label className={lbl}>Avarias</label>{fn('avarias')}</div>
                                <div><label className={lbl}>Molhadura</label>{fn('molhadura')}</div>
                            </div>
                            {/* Row 6 */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Av_Início</label>{fn('avInicio')}</div>
                                <div><label className={lbl}>Av_Meio</label>{fn('avMeio')}</div>
                                <div><label className={lbl}>Av_Final</label>{fn('avFinal')}</div>
                                <div><label className={lbl}>FASTLOG</label>{fn('fastlog')}</div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-emerald-100 bg-emerald-50/50 rounded-b-2xl">
                            <button onClick={closeEdit} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                            <button onClick={handleSave} disabled={saving}
                                className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50 transition-colors">
                                <Save size={14} />
                                {saving ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SuccessModal
                isOpen={showSuccess}
                onClose={() => setShowSuccess(false)}
                message="As alterações no recebimento foram salvas com segurança no banco de dados."
            />
        </div>
    );
}

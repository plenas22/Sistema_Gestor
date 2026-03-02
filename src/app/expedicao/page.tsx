'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import KpiCard from '@/components/ui/KpiCard';
import { cn } from '@/lib/utils';
import { isOutboundRowWarning, formatDateBR, formatDurationHM, formatTimeHM, formatQuantityBR, formatVolumeBR, parseVolumeBR } from '@/lib/calculations';


import { OutboundRecord, SLAStatus } from '@/types/logistics';
import { supabase } from '@/lib/supabase';
import {
    Truck, Container, Layers, Zap, Clock, ArrowUpFromLine, Box, X, Save, CheckCircle
} from 'lucide-react';
import SuccessModal from '@/components/ui/SuccessModal';

type FilterPeriod = 'hoje' | 'semana' | 'mes';

const inp = 'w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-orange-400';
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


export default function ExpedicaoPage() {
    const { state, refreshData } = useApp();
    const [filter, setFilter] = useState<FilterPeriod>('hoje');
    const [editRow, setEditRow] = useState<OutboundRecord | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<Partial<OutboundRecord>>({});
    const [showSuccess, setShowSuccess] = useState(false);

    const filteredData = useMemo(() => {
        const now = new Date();
        const sorted = [...state.outboundData].sort((a, b) => {
            const dateA = a.dataProg || a.createdAt || '';
            const dateB = b.dataProg || b.createdAt || '';
            if (dateA !== dateB) return dateA.localeCompare(dateB);

            // Agrupar por transporte (DT) no mesmo dia
            const dtA = (a.numeroTransporte || '').trim();
            const dtB = (b.numeroTransporte || '').trim();
            if (dtA !== dtB) return dtA.localeCompare(dtB);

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
        return filtered.map(r => {
            const dateStr = r.dataProg || '';
            if (dateStr !== lastDate) {
                lastDate = dateStr;
                currentSeq = 1;
            } else {
                currentSeq++;
            }
            return { ...r, seqNum: currentSeq };
        });
    }, [state.outboundData, filter]);

    const trucks = filteredData.filter(r => r.veiculo?.toLowerCase() === 'truck').length;
    const carretas = filteredData.filter(r => r.veiculo?.toLowerCase() === 'carreta').length;
    const v808 = filteredData.filter(r => r.veiculo === '608' || r.veiculo === '808').length;
    const biTrem = filteredData.filter(r => r.veiculo?.toLowerCase() === 'bi-trem').length;
    const retiraFor = filteredData.filter(r => r.veiculo?.toLowerCase().includes('retira')).length;
    const cif = filteredData.filter(r => r.veiculo?.toLowerCase() === 'cif').length;
    const fracionado = filteredData.filter(r => r.veiculo?.toLowerCase() === 'fracionado').length;

    function openEdit(row: OutboundRecord) {
        setEditRow(row);
        setForm({ ...row });
    }
    function closeEdit() { setEditRow(null); setForm({}); }

    async function handleSave() {
        if (!editRow) return;
        setSaving(true);
        try {
            const tempo1 = calcTempo(String(form.horaInicio1 ?? ''), String(form.horaFim1 ?? ''));
            const slaStatus = tempo1 <= 0 ? 'Pendente' : tempo1 <= 180 ? 'Dentro do Prazo' : 'Fora do Prazo';


            const { error: updateError } = await supabase.from('outbound_items').update({
                num_transporte: form.numeroTransporte,
                prioridade: form.prioridade,
                transportadora: form.transportadora,
                veiculo: form.veiculo,
                data_prog: toNull(form.dataProg),
                horario_programado: toNull(form.horarioProgramado),
                cliente: form.cliente,
                cidade: form.cidade,
                produto: form.produto,
                volume_m3: parseVolumeBR(String(form.volumeM3 ?? '')),
                placa: form.placa,
                doca: form.doca,
                chegada_paf: toNull(form.chegadaPAF),
                conferente1: form.conferente1,
                hora_inicial: toNull(form.horaInicio1),
                conferente2: form.conferente2,
                hora_final: toNull(form.horaFim1),
                tempo_gasto: toTimeStr(Math.floor(tempo1)),
                sla: Number(form.sla ?? 0),
                status_sla: slaStatus,
                status_chegada_paf: form.statusChegadaPAF,
                observacao: form.observacao,
                status: form.status,
                ocorrencia_texto: form.ocorrencias,
            }).eq('id', editRow.id);

            if (updateError) throw updateError;

            await refreshData();
            closeEdit();
            setShowSuccess(true);
        } catch (err: any) {
            console.error('save outbound error', err);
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
        { key: 'seqNum', label: 'Nº', render: (v: unknown) => String(v).padStart(2, '0') },
        { key: 'numeroTransporte', label: 'TRANSPORTE (DT)' },
        { key: 'prioridade', label: 'PRIORIDADE', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'transportadora', label: 'TRANSPORTADORA', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'veiculo', label: 'VEÍCULO', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'dataProg', label: 'DATA PROGRAMADA', render: (v: unknown) => formatDateBR(String(v || '')) },
        { key: 'horarioProgramado', label: 'HORÁRIO PROGRAMADO', render: (v: unknown) => formatTimeHM(String(v || '')) },


        { key: 'cliente', label: 'CLIENTE', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'cidade', label: 'CIDADE', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'produto', label: 'PRODUTO', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'volumeM3', label: 'VOL. M³', render: (v: unknown) => formatVolumeBR(v as number) },

        { key: 'placa', label: 'PLACA', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'doca', label: 'DOCA', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'chegadaPAF', label: 'CHEGADA NO PAF', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'conferente1', label: '1º CONFERENTE', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'horaInicio1', label: 'HORA INICIAL', render: (v: unknown) => formatTimeHM(String(v || '')) },
        { key: 'conferente2', label: '2º CONFERENTE', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'horaFim1', label: 'HORA FINAL', render: (v: unknown) => formatTimeHM(String(v || '')) },
        {
            key: 'tempoGasto1', label: 'TEMPO EM DOCA',
            render: (v: unknown) => typeof v === 'number' ? formatDurationHM(v) : v || '—',
        },
        { key: 'sla', label: 'SLA', render: (v: unknown) => typeof v === 'number' ? formatDurationHM(v) : v || '—' },
        { key: 'statusSLA', label: 'STATUS SLA', render: (v: unknown, _r: OutboundRecord) => slaLabel(String(v ?? '')) },
        { key: 'statusChegadaPAF', label: 'STATUS CHEGADA NO PAF', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        { key: 'observacao', label: 'OBS.', render: (v: unknown, _r: OutboundRecord) => v || '—' },
        {
            key: 'status',
            label: 'STATUS',
            render: (_: unknown, row: OutboundRecord) => {
                if (row.status === 'expedido' || row.horaFim2) {
                    return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">Expedido</span>;
                } else if (row.horaInicio1 || row.status === 'em_conferencia') {
                    return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700">Em Conferência</span>;
                }
                return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-100 text-orange-700">Aguardando</span>;
            }
        },

        { key: 'ocorrencias', label: 'OCORRÊNCIAS', render: (v: unknown, _r: OutboundRecord) => v || '—' },
    ];

    const f = (key: keyof OutboundRecord) => {
        const val = String(form[key] ?? '').trim();
        const mandatoryFields = ['produto', 'conferente1', 'conferente2', 'doca', 'horaInicio1', 'horaFim1'];
        const isMissing = mandatoryFields.includes(key) && val === '';

        return (
            <input
                className={cn(inp, isMissing && "bg-red-50 border-red-200 focus:ring-red-400/40 focus:border-red-400")}
                value={String(form[key] ?? '')}
                onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
            />
        );
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Expedição</h1>
                    <p className="text-sm text-slate-500 mt-1">Operação de saída de veículos</p>
                </div>
                <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
                    {(['hoje', 'semana', 'mes'] as FilterPeriod[]).map((p) => (
                        <button key={p} onClick={() => setFilter(p)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === p ? 'bg-white text-orange-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                            {p === 'hoje' ? 'Hoje' : p === 'semana' ? 'Semana' : 'Mês'}
                        </button>
                    ))}
                </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <KpiCard label="Trucks" value={trucks} icon={<Truck size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="Carretas" value={carretas} icon={<Container size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="608" value={v808} icon={<Box size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="BI-TREM" value={biTrem} icon={<Layers size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
                <KpiCard label="RETIRA-FOR" value={retiraFor} icon={<ArrowUpFromLine size={18} />} color="text-blue-600" bgColor="bg-blue-50" />
                <KpiCard label="CIF" value={cif} icon={<Zap size={18} />} color="text-blue-600" bgColor="bg-blue-50" />
                <KpiCard label="Fracionado" value={fracionado} icon={<Clock size={18} />} color="text-slate-600" bgColor="bg-slate-100" />
            </div>

            {/* Legend */}
            <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="inline-block w-3 h-3 rounded bg-yellow-100 border border-yellow-300" />
                <span>Linha amarela = campos obrigatórios em falta (clique para editar)</span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-orange-50">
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
                            const warn = isOutboundRowWarning(row);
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
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-orange-100 bg-orange-50 rounded-t-2xl">
                            <div>
                                <h2 className="text-base font-bold text-orange-800">Editar Expedição</h2>
                                <p className="text-xs text-orange-600 mt-0.5">DT: <strong>{editRow.numeroTransporte || '—'}</strong></p>
                            </div>
                            <button onClick={closeEdit} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"><X size={18} /></button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-5">
                            {/* Row 1: Info geral */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4">
                                <div><label className={lbl}>Nº Transporte (DT)</label>{f('numeroTransporte')}</div>
                                <div><p className={lbl}>Transportadora</p><p className="text-sm text-slate-700">{editRow.transportadora || '—'}</p></div>
                                <div><p className={lbl}>Veículo</p><p className="text-sm text-slate-700">{editRow.veiculo || '—'}</p></div>
                                <div><p className={lbl}>Cliente</p><p className="text-sm text-slate-700">{editRow.cliente || '—'}</p></div>
                            </div>

                            {/* Row 2: Doca + Conferentes */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                <div><label className={lbl}>Doca</label>{f('doca')}</div>
                                <div><label className={lbl}>1º Conferente</label>{f('conferente1')}</div>
                                <div><label className={lbl}>2º Conferente</label>{f('conferente2')}</div>
                            </div>

                            {/* Row 3: Horários */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Hora Inicial</label>{f('horaInicio1')}</div>
                                <div><label className={lbl}>Hora Final</label>{f('horaFim1')}</div>
                                <div><label className={lbl}>Hora Início 2</label>{f('horaInicio2')}</div>
                                <div><label className={lbl}>Hora Fim 2</label>{f('horaFim2')}</div>
                            </div>

                            {/* Row 4: Dados Operacionais */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Prioridade</label>{f('prioridade')}</div>
                                <div><label className={lbl}>Data Programada</label>{f('dataProg')}</div>
                                <div><label className={lbl}>Horário Programado</label>{f('horarioProgramado')}</div>
                                <div><label className={lbl}>Cidade</label>{f('cidade')}</div>
                            </div>

                            {/* Row 5: Mais Dados */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Vol. M³</label>{f('volumeM3')}</div>
                                <div><label className={lbl}>Placa</label>{f('placa')}</div>
                                <div><label className={lbl}>Chegada no PAF</label>{f('chegadaPAF')}</div>
                                <div><label className={lbl}>SLA</label>{f('sla')}</div>
                            </div>

                            {/* Row 6: Status e Obs */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div><label className={lbl}>Status SLA</label>{f('statusSLA')}</div>
                                <div><label className={lbl}>Status PAF</label>{f('statusChegadaPAF')}</div>
                                <div><label className={lbl}>OBS.</label>{f('observacao')}</div>
                                <div><label className={lbl}>Status</label>{f('status')}</div>
                            </div>

                            {/* Row 7: Ocorrências */}
                            <div className="grid grid-cols-1 gap-4">
                                <div><label className={lbl}>Ocorrências</label>{f('ocorrencias')}</div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-orange-100 bg-orange-50/50 rounded-b-2xl">
                            <button onClick={closeEdit} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                            <button onClick={handleSave} disabled={saving}
                                className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors">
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
                message="As alterações na expedição foram salvas com segurança no banco de dados."
            />
        </div>
    );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ChevronLeft, ChevronRight, RotateCcw, Loader2, Calendar } from 'lucide-react';
import { getDayInfo, cn, isFutureDate } from '@/lib/utils';
import ColaboradorReport from '@/components/ui/ColaboradorReport';

/*
  Página de Presença - Polida para imagem 01
*/

/* ─── Types ─── */
interface Colaborador {
    id: string;
    nome: string;
    cargo: string;
    iniciais: string;
}

type PresencaCol = 'presenca' | 'atraso' | 'saida_ant' | 'falta' | 'falta_just' | 'ferias' | 'atestado';

interface CellData {
    status: PresencaCol;
    cor: string;
}

type CellKey = string; // `${nome}__${day}`

/* ─── Constants ─── */
interface StatusOption { label: string; key: PresencaCol; cor: string; }
const STATUS_OPTIONS: StatusOption[] = [
    { label: 'Presente', key: 'presenca', cor: '#22c55e' },
    { label: 'Atraso', key: 'atraso', cor: '#eab308' },
    { label: 'Falta', key: 'falta', cor: '#ef4444' },
    { label: 'Saída Ant.', key: 'saida_ant', cor: '#f97316' },
    { label: 'Falta Just.', key: 'falta_just', cor: '#991b1b' },
    { label: 'Férias', key: 'ferias', cor: '#3b82f6' },
    { label: 'Atestado', key: 'atestado', cor: '#a855f7' },
];

function getCorByStatus(key: PresencaCol): string {
    return STATUS_OPTIONS.find(o => o.key === key)?.cor ?? '#22c55e';
}

const MONTH_NAMES = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
];

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month + 1, 0).getDate();
}
function padDate(n: number) { return String(n).padStart(2, '0'); }
function isoDate(year: number, month: number, day: number) {
    return `${year}-${padDate(month + 1)}-${padDate(day)}`;
}
function brDate(year: number, month: number, day: number) {
    return `${padDate(day)}/${padDate(month + 1)}/${year}`;
}
function getInitials(nome: string): string {
    if (!nome) return '??';
    const parts = nome.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapColab(r: any): Colaborador {
    const nome = String(r.nome ?? r.name ?? '');
    const cargo = String(r.cargo ?? r.role ?? '');
    return {
        id: String(r.id),
        nome,
        cargo,
        iniciais: String(r.iniciais ?? '') || getInitials(nome),
    };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function detectStatus(row: any): PresencaCol | null {
    // Prioridade para quem tem valor > 0
    const positives: PresencaCol[] = ['presenca', 'atraso', 'saida_ant', 'falta_just', 'ferias', 'atestado'];
    for (const col of positives) {
        if (Number(row[col] || 0) > 0) return col;
    }
    // Se não achou nenhum positivo, verifica a falta (0.0)
    if (row.falta !== null && row.falta !== undefined && Number(row.falta) === 0) {
        return 'falta';
    }
    return null;
}

/* ─── Component ─── */
import { useApp } from '@/contexts/AppContext';

export default function PresencaPage() {
    const { state } = useApp();
    const { attendanceData, colaboradores: rawColaboradores, isLoading } = state;

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth());

    const [savingCell, setSavingCell] = useState<CellKey | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [feriasModalOpen, setFeriasModalOpen] = useState(false);
    const [feriasDays, setFeriasDays] = useState<number | string>(1);
    const [modalCell, setModalCell] = useState<{ colab: Colaborador; day: number } | null>(null);
    const [reportColab, setReportColab] = useState<Colaborador | null>(null);
    const [alertModal, setAlertModal] = useState<{ open: boolean; message: string }>({ open: false, message: '' });

    const colaboradores = (rawColaboradores || []).map(mapColab);
    const totalDays = getDaysInMonth(year, month);
    const days = Array.from({ length: totalDays }, (_, i) => i + 1);

    const cells = React.useMemo(() => {
        const map: Record<CellKey, CellData> = {};
        const startDate = isoDate(year, month, 1);
        const endDate = isoDate(year, month, totalDays);

        attendanceData.forEach((row: any) => {
            const startDateRow = row.data;
            const endDateRow = row.data_fim || row.data;

            const nome = String(row.colaborador || row.nome || '').trim();
            const status = detectStatus(row);

            if (status && nome) {
                // Parse com T12:00:00 para evitar que o fuso horário (ex: UTC-3) 
                // transforme 2026-03-01T00:00:00 em 2026-02-28T21:00:00
                const [sy, sm, sd] = startDateRow.split('-').map(Number);
                const [ey, em, ed] = endDateRow.split('-').map(Number);

                const start = new Date(sy, sm - 1, sd, 12, 0, 0);
                const end = new Date(ey, em - 1, ed, 12, 0, 0);
                const current = new Date(start);

                while (current <= end) {
                    const curYear = current.getFullYear();
                    const curMonth = current.getMonth(); // 0-indexed como no state 'month'
                    const curDay = current.getDate();

                    // Compara 0-indexed com 0-indexed
                    if (curYear === year && curMonth === month) {
                        map[`${nome}__${curDay}`] = { status, cor: getCorByStatus(status) };
                    }
                    current.setDate(current.getDate() + 1);
                }
            }
        });
        return map;
    }, [attendanceData, year, month, totalDays]);

    /* ── Modal ── */
    function handleCellClick(colab: Colaborador, day: number) {
        const key = `${colab.nome.trim()}__${day}`;
        const existing = cells[key];

        if (isFutureDate(year, month, day) && !existing) {
            setAlertModal({
                open: true,
                message: "Atenção: Não é possível registrar presença para datas futuras."
            });
            return;
        }
        setModalCell({ colab, day });
        setModalOpen(true);
    }

    async function handleSelectStatus(option: StatusOption) {
        if (!modalCell) return;
        const { colab, day } = modalCell;

        if (option.key === 'ferias') {
            setModalOpen(false);
            setFeriasModalOpen(true);
            return;
        }

        const key = `${colab.nome}__${day}`;
        setModalOpen(false);
        setSavingCell(key);

        // Pesos definidos pelo usuário
        const weights: Record<PresencaCol, number> = {
            presenca: 1.0,
            atraso: 0.7,
            saida_ant: 0.8,
            falta: 0.0,
            falta_just: 1.0,
            atestado: 1.0,
            ferias: 1.0
        };

        const payload = {
            nome: colab.nome,
            cargo: colab.cargo,
            data: isoDate(year, month, day),
            presenca: option.key === 'presenca' ? weights.presenca : null,
            atraso: option.key === 'atraso' ? weights.atraso : null,
            saida_ant: option.key === 'saida_ant' ? weights.saida_ant : null,
            falta: option.key === 'falta' ? weights.falta : null,
            falta_just: option.key === 'falta_just' ? weights.falta_just : null,
            ferias: null, // Já tratado no handleSaveFerias ou via return acima
            atestado: option.key === 'atestado' ? weights.atestado : null,
        };

        try {
            await supabase
                .from('lista_presenca')
                .upsert(payload, { onConflict: 'nome,data' });
        } catch (err) {
            console.error(err);
        } finally {
            setSavingCell(null);
        }
    }

    async function handleSaveFerias() {
        if (!modalCell) return;
        const { colab, day } = modalCell;
        setFeriasModalOpen(false);
        setSavingCell(`${colab.nome}__${day}`);

        const daysToSave = Number(feriasDays) || 1;
        const startDate = isoDate(year, month, day);
        // Calcula data_fim baseado na quantidade de dias escolhida (month já é 0-indexed no state)
        const endDateObj = new Date(year, month, day + daysToSave - 1, 12, 0, 0);
        const dataFim = isoDate(endDateObj.getFullYear(), endDateObj.getMonth(), endDateObj.getDate());

        const payload = {
            nome: colab.nome,
            cargo: colab.cargo,
            data: startDate,
            data_fim: dataFim,
            ferias: 1.0,
            presenca: null,
            atraso: null,
            saida_ant: null,
            falta: null,
            falta_just: null,
            atestado: null,
        };

        try {
            await supabase
                .from('lista_presenca')
                .upsert(payload, { onConflict: 'nome,data' });
        } catch (err) {
            console.error(err);
        } finally {
            setSavingCell(null);
            setFeriasDays(1);
        }
    }

    async function handleClearStatus() {
        if (!modalCell) return;
        const { colab, day } = modalCell;
        const key = `${colab.nome}__${day}`;
        setModalOpen(false);
        setSavingCell(key);
        try {
            await supabase
                .from('lista_presenca')
                .delete()
                .eq('nome', colab.nome)
                .eq('data', isoDate(year, month, day));
        } catch (err) {
            console.error(err);
        } finally {
            setSavingCell(null);
        }
    }

    return (
        <div className="flex flex-col h-[calc(100vh-100px)] p-6 bg-slate-50/30">
            {/* Header seguindo imagem 01 */}
            <div className="flex items-center gap-4 mb-4">
                <button onClick={() => { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }} className="p-3 rounded-[18px] bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all">
                    <ChevronLeft size={22} className="text-slate-600" />
                </button>
                <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tighter">
                    {MONTH_NAMES[month]} {year}
                </h1>
                <button onClick={() => { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }} className="p-3 rounded-[18px] bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all">
                    <ChevronRight size={22} className="text-slate-600" />
                </button>
            </div>

            {/* Legendas seguindo imagem 01 */}
            <div className="flex flex-wrap items-center gap-5 mb-8 px-1">
                {STATUS_OPTIONS.map(opt => (
                    <div key={opt.key} className="flex items-center gap-2.5">
                        <span className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: opt.cor }} />
                        <span className="text-[11px] text-slate-500 font-bold uppercase tracking-widest">{opt.label}</span>
                    </div>
                ))}
            </div>

            {/* Table */}
            {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="animate-spin text-emerald-500" size={32} />
                </div>
            ) : (
                <div className="flex-1 overflow-auto rounded-[24px] border border-slate-200 bg-white shadow-xl shadow-slate-200/50 scrollbar-thin">
                    <table className="text-xs border-collapse w-full">
                        <thead className="sticky top-0 z-30 bg-slate-50/90 backdrop-blur-md">
                            <tr>
                                <th className="sticky left-0 z-40 bg-slate-50 px-6 py-5 text-left text-slate-500 font-bold uppercase tracking-wider border-b border-r border-slate-200 min-w-[280px]">
                                    Colaborador
                                </th>
                                {days.map(d => {
                                    const info = getDayInfo(year, month, d);
                                    const colorClass = info.type === 'weekend' ? 'text-red-500' : info.type === 'holiday' ? 'text-emerald-600' : 'text-slate-400';
                                    return (
                                        <th key={d} className={cn("py-5 text-center font-bold border-b border-slate-200 w-11 min-w-[44px]", colorClass)} title={info.label}>
                                            {d}
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {colaboradores.map((colab, ri) => (
                                <tr key={colab.id} className="group hover:bg-slate-50/80 transition-all">
                                    <td
                                        className="sticky left-0 z-20 px-6 py-4 border-r border-slate-200 min-w-[280px] bg-white group-hover:bg-slate-50/80 transition-all cursor-pointer"
                                        onClick={() => setReportColab(colab)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 border border-slate-200/60 shadow-inner group-hover:border-emerald-200 transition-all">
                                                <span className="text-slate-500 text-[11px] font-bold uppercase tracking-tighter group-hover:text-emerald-500">{colab.iniciais}</span>
                                            </div>
                                            <div className="overflow-hidden">
                                                <p className="font-bold text-slate-700 truncate text-[13px] leading-tight uppercase tracking-tight group-hover:text-emerald-600 transition-all">{colab.nome}</p>
                                                <p className="text-[10px] text-slate-400 truncate uppercase mt-0.5 font-bold tracking-widest">{colab.cargo}</p>
                                            </div>
                                        </div>
                                    </td>
                                    {days.map(day => {
                                        const key = `${colab.nome.trim()}__${day}`;
                                        const cell = cells[key];
                                        const isSaving = savingCell === key;
                                        const info = getDayInfo(year, month, day);
                                        const specialBg = info.type === 'weekend' ? 'bg-red-50/40' : info.type === 'holiday' ? 'bg-emerald-50/40' : '';

                                        return (
                                            <td key={day} className={cn("p-1 px-1.5 align-middle", specialBg)}>
                                                <button
                                                    onClick={() => handleCellClick(colab, day)}
                                                    disabled={isSaving}
                                                    className={cn(
                                                        "w-10 h-9 rounded-[13px] flex items-center justify-center transition-all shadow-sm active:scale-90",
                                                        !cell && "bg-white/80 hover:bg-slate-200/70 border border-slate-100"
                                                    )}
                                                    style={{ backgroundColor: cell ? cell.cor : undefined }}
                                                >
                                                    {isSaving ? (
                                                        <Loader2 size={12} className="animate-spin text-white opacity-60" />
                                                    ) : cell ? (
                                                        <span className="w-2 h-2 rounded-full bg-white opacity-40 shadow-sm" />
                                                    ) : null}
                                                </button>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal */}
            {modalOpen && modalCell && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setModalOpen(false)}>
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm p-8" onClick={e => e.stopPropagation()}>
                        <div className="text-center mb-8">
                            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tighter leading-tight">{modalCell.colab.nome}</h2>
                            <p className="text-xs text-slate-400 font-bold mt-1 uppercase tracking-widest leading-none">{brDate(year, month, modalCell.day)}</p>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5">
                            {STATUS_OPTIONS.map(opt => (
                                <button
                                    key={opt.key}
                                    onClick={() => handleSelectStatus(opt)}
                                    className="flex items-center gap-4 px-6 py-4.5 rounded-[24px] hover:bg-slate-50 transition-all border-2 border-slate-50 hover:border-slate-100 group"
                                >
                                    <div className="w-5 h-5 rounded-full shadow-sm group-hover:scale-110 transition-transform" style={{ backgroundColor: opt.cor }} />
                                    <span className="text-[13px] font-bold uppercase tracking-widest text-slate-600">{opt.label}</span>
                                </button>
                            ))}
                            <button
                                onClick={handleClearStatus}
                                className="flex items-center gap-4 px-6 py-4.5 rounded-[24px] hover:bg-red-50 transition-all border-2 border-slate-50 hover:border-red-100 group mt-2"
                            >
                                <div className="w-5 h-5 rounded-full shadow-sm group-hover:scale-110 transition-transform bg-slate-200 group-hover:bg-red-500 flex items-center justify-center">
                                    <RotateCcw size={12} className="text-slate-500 group-hover:text-white" />
                                </div>
                                <span className="text-[13px] font-bold uppercase tracking-widest text-slate-400 group-hover:text-red-500">Apagar / Limpar</span>
                            </button>
                        </div>
                        <div className="mt-8 pt-6 border-t border-slate-100">
                            <button onClick={() => setModalOpen(false)} className="w-full py-4.5 bg-slate-100 text-slate-500 rounded-[22px] text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-all">
                                Voltar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Férias */}
            {feriasModalOpen && modalCell && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setFeriasModalOpen(false)}>
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm p-8" onClick={e => e.stopPropagation()}>
                        <div className="text-center mb-8">
                            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tighter leading-tight">Agendar Férias</h2>
                            <p className="text-[13px] text-slate-400 font-bold mt-2 uppercase tracking-tight">{modalCell.colab.nome}</p>
                            <p className="text-[10px] text-emerald-500 font-bold mt-1 uppercase tracking-widest leading-none">Início: {brDate(year, month, modalCell.day)}</p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">Quantidade de Dias</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={feriasDays}
                                    onChange={(e) => setFeriasDays(e.target.value)}
                                    className="w-full bg-slate-50 p-6 rounded-[24px] border-2 border-slate-100 text-3xl font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-100 text-center transition-all shadow-inner [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    placeholder="Ex: 30"
                                />
                            </div>

                            <div className="pt-4 space-y-3">
                                <button
                                    onClick={handleSaveFerias}
                                    className="w-full py-5 bg-blue-600 text-white rounded-[24px] text-xs font-bold uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                                >
                                    Confirmar Férias
                                </button>
                                <button
                                    onClick={() => setFeriasModalOpen(false)}
                                    className="w-full py-5 bg-slate-100 text-slate-500 rounded-[24px] text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-all"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Colaborador Report */}
            <ColaboradorReport
                isOpen={!!reportColab}
                onClose={() => setReportColab(null)}
                colaborador={reportColab}
            />

            {/* Modal de Alerta Customizado */}
            {alertModal.open && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setAlertModal({ open: false, message: '' })}>
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm p-8 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex flex-col items-center text-center">
                            <div className="w-16 h-16 rounded-3xl bg-amber-50 flex items-center justify-center mb-6 border border-amber-100 shadow-inner">
                                <Calendar size={32} className="text-amber-500" />
                            </div>
                            <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase mb-2">Bloqueio de Data</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed mb-8">
                                {alertModal.message}
                            </p>
                            <button
                                onClick={() => setAlertModal({ open: false, message: '' })}
                                className="w-full py-4 bg-slate-800 text-white rounded-[22px] text-xs font-black uppercase tracking-widest hover:bg-slate-700 shadow-xl shadow-slate-200 transition-all active:scale-95"
                            >
                                Entendi
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ChevronLeft, ChevronRight, X, Loader2 } from 'lucide-react';
import { getDayInfo, cn, isFutureDate } from '@/lib/utils';
import ColaboradorReport from '@/components/ui/ColaboradorReport';

/*
  Tabela desempenho (colunas REAIS detectadas no DB):
  id, nome, cargo, data, pontualidade, produtividade, qualid_trabal,
  trabl_equipe, iniciativa, compromete, media (gerada), created_at
*/

/* ─── Types ─── */
interface Colaborador {
    id: string;
    nome: string;
    cargo: string;
    iniciais: string;
}

interface ScoreSet {
    pontualidade: number;
    produtividade: number;
    qualid_trabal: number;
    trabl_equipe: number;
    iniciativa: number;
    compromete: number;
    media: number;
}

type CellKey = string; // `${nome}__${day}`

const CRITERIOS: { key: keyof Omit<ScoreSet, 'media'>; label: string }[] = [
    { key: 'pontualidade', label: 'Pontualidade' },
    { key: 'produtividade', label: 'Produtividade' },
    { key: 'qualid_trabal', label: 'Qualidade de Trabalho' }, // Mapeado para qualid_trabal no DB
    { key: 'trabl_equipe', label: 'Trabalho em Equipe' },    // Mapeado para trabl_equipe no DB
    { key: 'iniciativa', label: 'Iniciativa' },
    { key: 'compromete', label: 'Comprometimento' },
];

const DEFAULT_SCORES: Omit<ScoreSet, 'media'> = {
    pontualidade: 3, produtividade: 3, qualid_trabal: 3,
    trabl_equipe: 3, iniciativa: 3, compromete: 3,
};

const MONTH_NAMES = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
];

function getDaysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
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

// Cores baseadas na imagem 02
const scoreColorClass = (m: number) => m <= 2 ? 'bg-red-500 text-white' : m < 4 ? 'bg-yellow-400 text-slate-800' : 'bg-emerald-500 text-white';

/* ─── Component ─── */
import { useApp } from '@/contexts/AppContext';

export default function DesempenhoPage() {
    const { state } = useApp();
    const { performanceData, colaboradores: rawColaboradores, isLoading } = state;

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth());

    const [savingCell, setSavingCell] = useState<CellKey | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [modalCell, setModalCell] = useState<{ colab: Colaborador; day: number } | null>(null);
    const [reportColab, setReportColab] = useState<Colaborador | null>(null);
    const [scores, setScores] = useState<Omit<ScoreSet, 'media'>>(DEFAULT_SCORES);
    const [alertModal, setAlertModal] = useState<{ open: boolean; message: string }>({ open: false, message: '' });

    const colaboradores = (rawColaboradores || []).map(mapColab);
    const totalDays = getDaysInMonth(year, month);
    const days = Array.from({ length: totalDays }, (_, i) => i + 1);

    const cells = React.useMemo(() => {
        const map: Record<CellKey, ScoreSet> = {};
        const startDate = isoDate(year, month, 1);
        const endDate = isoDate(year, month, totalDays);

        performanceData.forEach(row => {
            if (row.data >= startDate && row.data <= endDate) {
                const day = parseInt(row.data.split('-')[2]);
                const nome = row.colaborador;
                if (day && nome) {
                    map[`${nome}__${day}`] = {
                        pontualidade: row.pontualidade,
                        produtividade: row.produtividade,
                        qualid_trabal: row.qualid_trabal,
                        trabl_equipe: row.trab_equip, // Note: trab_equip in global, trabl_equipe in local
                        iniciativa: row.iniciativa,
                        compromete: row.compromete,
                        media: row.scoreTotal
                    };
                }
            }
        });
        return map;
    }, [performanceData, year, month, totalDays]);

    /* ── Navigation ── */
    function prevMonth() {
        if (month === 0) { setMonth(11); setYear(y => y - 1); }
        else setMonth(m => m - 1);
    }
    function nextMonth() {
        if (month === 11) { setMonth(0); setYear(y => y + 1); }
        else setMonth(m => m + 1);
    }

    /* ── Modal & Save ── */
    function handleCellClick(colab: Colaborador, day: number) {
        const key: CellKey = `${colab.nome}__${day}`;
        const existing = cells[key];

        if (isFutureDate(year, month, day) && !existing) {
            setAlertModal({
                open: true,
                message: "Atenção: Não é possível avaliar desempenho para datas futuras."
            });
            return;
        }

        if (existing) {
            const { media: _, ...rest } = existing;
            setScores(rest);
        } else {
            setScores(DEFAULT_SCORES);
        }
        setModalCell({ colab, day });
        setModalOpen(true);
    }

    async function handleSaveNota() {
        if (!modalCell) return;
        const { colab, day } = modalCell;
        const key: CellKey = `${colab.nome}__${day}`;
        setModalOpen(false);
        setSavingCell(key);

        // Payload SEM a coluna 'media' (pois ela é gerada automaticamente pelo banco)
        const payload = {
            nome: colab.nome,
            cargo: colab.cargo,
            data: isoDate(year, month, day),
            pontualidade: scores.pontualidade,
            produtividade: scores.produtividade,
            qualid_trabal: scores.qualid_trabal,
            trabl_equipe: scores.trabl_equipe,
            iniciativa: scores.iniciativa,
            compromete: scores.compromete,
        };

        try {
            // Upsert e seleciona o registro para pegar a média calculada pelo DB
            const { error } = await supabase
                .from('desempenho')
                .upsert(payload, { onConflict: 'nome,data' });

            if (error) {
                throw error;
            }
        } catch (err) {
            console.error('[Desempenho] save error:', err);
            alert('Erro ao salvar no banco. Verifique as permissões.');
        } finally {
            setSavingCell(null);
        }
    }

    async function handleClearStatus() {
        if (!modalCell) return;
        const { colab, day } = modalCell;
        const key: CellKey = `${colab.nome}__${day}`;
        setModalOpen(false);
        setSavingCell(key);
        try {
            await supabase
                .from('desempenho')
                .delete()
                .eq('nome', colab.nome)
                .eq('data', isoDate(year, month, day));
        } catch (err) {
            console.error(err);
        } finally {
            setSavingCell(null);
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const currentMedia = parseFloat((Object.values(scores).reduce((a, b) => a + b, 0) / 6).toFixed(2));

    return (
        <div className="flex flex-col h-[calc(100vh-100px)] p-6 bg-slate-50/30">
            {/* Header com estilo da imagem 01/02 */}
            <div className="flex items-center gap-4 mb-6">
                <button onClick={prevMonth} className="p-3 rounded-[18px] bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all active:scale-95">
                    <ChevronLeft size={22} className="text-slate-600" />
                </button>
                <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tighter">
                    {MONTH_NAMES[month]} {year}
                </h1>
                <button onClick={nextMonth} className="p-3 rounded-[18px] bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all active:scale-95">
                    <ChevronRight size={22} className="text-slate-600" />
                </button>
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
                                        const key = `${colab.nome}__${day}`;
                                        const cell = cells[key];
                                        const isSaving = savingCell === key;
                                        const info = getDayInfo(year, month, day);
                                        const specialBg = info.type === 'weekend' ? 'bg-red-50/40' : info.type === 'holiday' ? 'bg-emerald-50/40' : '';

                                        return (
                                            <td key={day} className={cn("p-1 px-1.5 text-center align-middle", specialBg)}>
                                                <button
                                                    onClick={() => handleCellClick(colab, day)}
                                                    disabled={isSaving}
                                                    className={cn(
                                                        "w-10 h-9 rounded-[12px] flex items-center justify-center text-[10px] font-bold tracking-tighter transition-all shadow-sm active:scale-90",
                                                        cell ? scoreColorClass(cell.media) : "bg-white/80 hover:bg-slate-200/80 border border-slate-100"
                                                    )}
                                                >
                                                    {isSaving ? (
                                                        <Loader2 size={12} className="animate-spin" />
                                                    ) : cell ? (
                                                        cell.media.toFixed(2).replace('.', ',')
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
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm p-8 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="text-center mb-8">
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black tracking-widest uppercase border border-emerald-100">Avaliação Diária</span>
                            <h2 className="text-xl font-black text-slate-800 mt-2 tracking-tighter uppercase leading-tight">{modalCell.colab.nome}</h2>
                            <p className="text-xs text-slate-400 font-bold mt-1 uppercase tracking-widest leading-none">{brDate(year, month, modalCell.day)}</p>
                        </div>

                        <div className="space-y-6">
                            {CRITERIOS.map(({ key, label }) => {
                                const val = scores[key];
                                const dotColor = val >= 4 ? 'bg-emerald-500' : val <= 2 ? 'bg-red-500' : 'bg-yellow-400';
                                return (
                                    <div key={key}>
                                        <div className="flex items-center justify-between mb-2.5">
                                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
                                            <div className={`px-2 py-0.5 rounded-full ${dotColor} text-white text-[11px] font-black tabular-nums shadow-sm`}>
                                                {val.toFixed(1).replace('.', ',')}
                                            </div>
                                        </div>
                                        <input
                                            type="range" min={1} max={5} step={0.1} value={val}
                                            onChange={e => setScores(prev => ({ ...prev, [key]: parseFloat(e.target.value) }))}
                                            className="w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-100 accent-slate-800 transition-all"
                                            style={{
                                                background: `linear-gradient(to right, #334155 ${((val - 1) / 4) * 100}%, #f1f5f9 0%)`
                                            }}
                                        />
                                    </div>
                                );
                            })}
                        </div>

                        {/* Média */}
                        <div className={`mt-8 p-6 rounded-[32px] text-center border transition-all ${currentMedia >= 4 ? 'bg-emerald-50 border-emerald-100' : currentMedia <= 2 ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Média Calculada</p>
                            <p className={`text-4xl font-black tabular-nums tracking-tighter ${currentMedia >= 4 ? 'text-emerald-500' : currentMedia <= 2 ? 'text-red-500' : 'text-slate-800'}`}>
                                {currentMedia.toFixed(2).replace('.', ',')}
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 mt-8">
                            <div className="flex gap-3">
                                <button onClick={handleSaveNota} className="flex-1 py-4 bg-emerald-500 text-white rounded-[22px] text-xs font-black uppercase tracking-widest hover:bg-emerald-600 shadow-xl shadow-emerald-200 transition-all active:scale-95">
                                    Salvar Nota
                                </button>
                                <button onClick={handleClearStatus} className="flex-1 py-4 border-2 border-slate-100 text-slate-400 rounded-[22px] text-xs font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-all active:scale-95">
                                    Limpar Nota
                                </button>
                            </div>
                            <button onClick={() => setModalOpen(false)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-[22px] text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95">
                                Voltar
                            </button>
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
                                <ChevronRight size={32} className="text-amber-500 rotate-90" />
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

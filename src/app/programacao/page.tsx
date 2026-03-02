'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import Modal from '@/components/ui/Modal';
import { ScheduleIN, ScheduleOUT, ScheduleStatus } from '@/types/logistics';
import { generateId } from '@/lib/utils';
import { formatVolumeBR, parseVolumeBR } from '@/lib/calculations';

import {
    Search,
    Plus,
    Edit3,
    Trash2,
    ArrowDownToLine,
    ArrowUpFromLine,
    ClipboardPaste,
} from 'lucide-react';

/* ── Helpers ── */

const formatDateBR = (dateStr: string): string => {
    if (!dateStr) return '';
    // Handle yyyy-mm-dd → dd/mm/yyyy
    if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
};

/** Convert dd/mm/yyyy → yyyy-mm-dd for Supabase storage */
const parseDateBR = (dateStr: string): string => {
    if (!dateStr) return '';
    // Already in yyyy-mm-dd format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    // dd/mm/yyyy → yyyy-mm-dd
    const match = dateStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (match) return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
    return dateStr;
};

const todayISO = () => new Date().toLocaleDateString('en-CA');

const statusBadge = (status: ScheduleStatus) => {
    const map: Record<string, string> = {
        Programado: 'bg-blue-100 text-blue-700',
        Cancelado: 'bg-red-100 text-red-700',
    };
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${map[status] ?? 'bg-slate-100 text-slate-600'}`}>
            {status}
        </span>
    );
};

export default function ProgramacaoPage() {
    const {
        state,
        addScheduleIN,
        addScheduleOUT,
        updateScheduleIN,
        updateScheduleOUT,
        deleteScheduleIN,
        deleteScheduleOUT,
    } = useApp();

    const [search, setSearch] = useState('');

    // IN modals
    const [showAddIN, setShowAddIN] = useState(false);
    const [pasteTextIN, setPasteTextIN] = useState('');
    const [editIN, setEditIN] = useState<ScheduleIN | null>(null);
    const [formIN, setFormIN] = useState({ dataProgramada: todayISO(), container: '' });
    const [editStatusIN, setEditStatusIN] = useState<ScheduleStatus>(ScheduleStatus.PROGRAMADO);

    // OUT modals
    const [showAddOUT, setShowAddOUT] = useState(false);
    const [pasteTextOUT, setPasteTextOUT] = useState('');
    const [editOUT, setEditOUT] = useState<ScheduleOUT | null>(null);
    const [formOUT, setFormOUT] = useState({
        dataProgramada: todayISO(),
        transporte: '',
        prioridade: '',
        veiculo: '',
        cliente: '',
        produto: '',
        volume: 0,
    });
    const [editStatusOUT, setEditStatusOUT] = useState<ScheduleStatus>(ScheduleStatus.PROGRAMADO);

    // Delete
    const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'in' | 'out'; id: string } | null>(null);

    // Save feedback
    const [saving, setSaving] = useState(false);

    /* ── Filters ── */
    const filteredIN = useMemo(() => {
        if (!search) return state.schedulesIN;
        const term = search.toLowerCase();
        return state.schedulesIN.filter(
            (s) => s.container.toLowerCase().includes(term) || s.dataProgramada.includes(term)
        );
    }, [state.schedulesIN, search]);

    const filteredOUT = useMemo(() => {
        if (!search) return state.schedulesOUT;
        const term = search.toLowerCase();
        return state.schedulesOUT.filter(
            (s) =>
                s.transporte.toLowerCase().includes(term) ||
                s.cliente.toLowerCase().includes(term) ||
                s.produto.toLowerCase().includes(term)
        );
    }, [state.schedulesOUT, search]);

    /* ── Preview parsed lines ── */
    const parsedIN = useMemo(() => {
        if (!pasteTextIN.trim()) return [];
        return pasteTextIN.split('\n').filter(Boolean).map((line) => {
            const cols = line.split('\t');
            return {
                dataProgramada: parseDateBR((cols[0] ?? '').trim()),
                container: (cols[1] ?? '').trim(),
            };
        }).filter((r) => r.container);
    }, [pasteTextIN]);

    const parsedOUT = useMemo(() => {
        if (!pasteTextOUT.trim()) return [];
        return pasteTextOUT.split('\n').filter(Boolean).map((line) => {
            const cols = line.split('\t');
            return {
                dataProgramada: parseDateBR((cols[0] ?? '').trim()),
                transporte: (cols[1] ?? '').trim(),
                prioridade: (cols[2] ?? '').trim(),
                veiculo: (cols[3] ?? '').trim(),
                cliente: (cols[4] ?? '').trim(),
                produto: (cols[5] ?? '').trim(),
                volume: parseVolumeBR((cols[6] ?? '0').trim()),

            };
        }).filter((r) => r.transporte);
    }, [pasteTextOUT]);

    /* ── Save Batch IN ── */
    const handleSaveBatchIN = async () => {
        if (parsedIN.length === 0) return;
        setSaving(true);
        const items: ScheduleIN[] = parsedIN.map((r) => ({
            id: generateId(),
            dataProgramada: r.dataProgramada,
            container: r.container,
            status: ScheduleStatus.PROGRAMADO,
        }));
        await addScheduleIN(items);
        setSaving(false);
        setPasteTextIN('');
        setShowAddIN(false);
    };

    /* ── Save Batch OUT ── */
    const handleSaveBatchOUT = async () => {
        if (parsedOUT.length === 0) return;
        setSaving(true);
        const items: ScheduleOUT[] = parsedOUT.map((r) => ({
            id: generateId(),
            dataProgramada: r.dataProgramada,
            transporte: r.transporte,
            prioridade: r.prioridade,
            veiculo: r.veiculo,
            cliente: r.cliente,
            produto: r.produto,
            volume: r.volume,
            status: ScheduleStatus.PROGRAMADO,
        }));
        await addScheduleOUT(items);
        setSaving(false);
        setPasteTextOUT('');
        setShowAddOUT(false);
    };

    /* ── Edit IN ── */
    const openEditIN = (item: ScheduleIN) => {
        setFormIN({ dataProgramada: item.dataProgramada, container: item.container });
        setEditStatusIN(item.status);
        setEditIN(item);
    };

    const handleSaveEditIN = async () => {
        if (!editIN) return;
        setSaving(true);
        await updateScheduleIN(editIN.id, {
            dataProgramada: formIN.dataProgramada,
            container: formIN.container.trim(),
            status: editStatusIN,
        });
        setSaving(false);
        setEditIN(null);
    };

    /* ── Edit OUT ── */
    const openEditOUT = (item: ScheduleOUT) => {
        setFormOUT({
            dataProgramada: item.dataProgramada,
            transporte: item.transporte,
            prioridade: item.prioridade,
            veiculo: item.veiculo,
            cliente: item.cliente,
            produto: item.produto,
            volume: (item.volume || 0) / 1000,

        });
        setEditStatusOUT(item.status);
        setEditOUT(item);
    };

    const handleSaveEditOUT = async () => {
        if (!editOUT) return;
        setSaving(true);
        await updateScheduleOUT(editOUT.id, {
            dataProgramada: formOUT.dataProgramada,
            transporte: formOUT.transporte.trim(),
            prioridade: formOUT.prioridade,
            veiculo: formOUT.veiculo,
            cliente: formOUT.cliente,
            produto: formOUT.produto,
            volume: parseVolumeBR(String(formOUT.volume)),

            status: editStatusOUT,
        });
        setSaving(false);
        setEditOUT(null);
    };

    /* ── Delete ── */
    const handleDelete = () => {
        if (!deleteConfirm) return;
        if (deleteConfirm.type === 'in') deleteScheduleIN(deleteConfirm.id);
        else deleteScheduleOUT(deleteConfirm.id);
        setDeleteConfirm(null);
    };

    /* ── Shared input style ── */
    const inputCls = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400';
    const labelCls = 'block text-xs font-medium text-slate-600 mb-1';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Programação</h1>
                    <p className="text-sm text-slate-500 mt-1">Agendamento de containers e transportes</p>
                </div>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder="Buscar container, transporte ou cliente..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400"
                />
            </div>

            {/* ═══════════════════ RECEBIMENTO (IN) ═══════════════════ */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-emerald-50/50">
                    <div className="flex items-center gap-2">
                        <ArrowDownToLine size={16} className="text-emerald-600" />
                        <h2 className="text-sm font-semibold text-slate-700">Recebimento (IN)</h2>
                        <span className="ml-1 text-xs font-semibold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                            {filteredIN.length}
                        </span>
                    </div>
                    <button
                        onClick={() => { setPasteTextIN(''); setShowAddIN(true); }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
                    >
                        <Plus size={14} /> Adicionar
                    </button>
                </div>

                <div className="overflow-x-auto max-h-[370px] overflow-y-auto">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-50 text-left">
                                <th className="px-4 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Data Programada</th>
                                <th className="px-4 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">ID Container</th>
                                <th className="px-4 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Status</th>
                                <th className="px-4 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider w-20">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredIN.map((item) => (
                                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="px-4 py-3 text-slate-700">{formatDateBR(item.dataProgramada)}</td>
                                    <td className="px-4 py-3 font-medium text-slate-800">{item.container}</td>
                                    <td className="px-4 py-3">{statusBadge(item.status)}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => openEditIN(item)} className="p-1 text-slate-400 hover:text-blue-600 transition-colors">
                                                <Edit3 size={14} />
                                            </button>
                                            <button onClick={() => setDeleteConfirm({ type: 'in', id: item.id })} className="p-1 text-slate-400 hover:text-red-600 transition-colors">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredIN.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-400">
                                        Nenhum container programado
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ═══════════════════ EXPEDIÇÃO (OUT) ═══════════════════ */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-orange-50/50">
                    <div className="flex items-center gap-2">
                        <ArrowUpFromLine size={16} className="text-orange-600" />
                        <h2 className="text-sm font-semibold text-slate-700">Expedição (OUT)</h2>
                        <span className="ml-1 text-xs font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                            {filteredOUT.length}
                        </span>
                    </div>
                    <button
                        onClick={() => { setPasteTextOUT(''); setShowAddOUT(true); }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                    >
                        <Plus size={14} /> Adicionar
                    </button>
                </div>

                <div className="overflow-x-auto max-h-[370px] overflow-y-auto">
                    <table className="w-full text-sm">
                        <thead className="sticky top-0 z-10">
                            <tr className="bg-slate-50 text-left">
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Data Prog.</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Transporte (DT)</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Prioridade</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Veículo</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Cliente</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Produto</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Volume(M³)</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider">Status</th>
                                <th className="px-3 py-2.5 font-semibold text-slate-600 text-xs uppercase tracking-wider w-20">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredOUT.map((item) => (
                                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{formatDateBR(item.dataProgramada)}</td>
                                    <td className="px-3 py-3 font-medium text-slate-800">{item.transporte}</td>
                                    <td className="px-3 py-3 text-slate-600">{item.prioridade}</td>
                                    <td className="px-3 py-3 text-slate-600">{item.veiculo}</td>
                                    <td className="px-3 py-3 text-slate-600">{item.cliente}</td>
                                    <td className="px-3 py-3 text-slate-600">{item.produto}</td>
                                    <td className="px-3 py-3 text-slate-600">{formatVolumeBR(item.volume)}</td>

                                    <td className="px-3 py-3">{statusBadge(item.status)}</td>
                                    <td className="px-3 py-3">
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => openEditOUT(item)} className="p-1 text-slate-400 hover:text-blue-600 transition-colors">
                                                <Edit3 size={14} />
                                            </button>
                                            <button onClick={() => setDeleteConfirm({ type: 'out', id: item.id })} className="p-1 text-slate-400 hover:text-red-600 transition-colors">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredOUT.length === 0 && (
                                <tr>
                                    <td colSpan={9} className="px-4 py-6 text-center text-sm text-slate-400">
                                        Nenhum transporte programado
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ═══════════════════ MODAL: ADD IN (PASTE MODE) ═══════════════════ */}
            <Modal isOpen={showAddIN} onClose={() => setShowAddIN(false)} title="Adicionar Recebimento — Colar do Email" size="lg">
                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-slate-500 text-xs bg-slate-50 px-3 py-2 rounded-lg">
                        <ClipboardPaste size={14} />
                        <span>Copie do email e cole abaixo. Formato por linha (separado por TAB):</span>
                    </div>
                    <div className="text-xs font-mono bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg border border-emerald-200">
                        DATA PROGRAMADA &nbsp;⇥&nbsp; ID CONTAINER
                        <br />
                        <span className="text-emerald-500">Ex: 17/02/2026 ⇥ CNTR-20250201</span>
                    </div>
                    <textarea
                        value={pasteTextIN}
                        onChange={(e) => setPasteTextIN(e.target.value)}
                        placeholder="Cole os dados aqui..."
                        className="w-full h-40 p-3 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none font-mono"
                    />
                    {parsedIN.length > 0 && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden">
                            <div className="bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                                Prévia: {parsedIN.length} linha(s) detectada(s)
                            </div>
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-slate-100">
                                        <th className="px-3 py-1.5 text-left">Data</th>
                                        <th className="px-3 py-1.5 text-left">Container</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {parsedIN.slice(0, 10).map((r, i) => (
                                        <tr key={i} className="border-t border-slate-100">
                                            <td className="px-3 py-1.5">{formatDateBR(r.dataProgramada)}</td>
                                            <td className="px-3 py-1.5 font-medium">{r.container}</td>
                                        </tr>
                                    ))}
                                    {parsedIN.length > 10 && (
                                        <tr><td colSpan={2} className="px-3 py-1.5 text-slate-400">...e mais {parsedIN.length - 10} linhas</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setShowAddIN(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                        <button
                            onClick={handleSaveBatchIN}
                            disabled={parsedIN.length === 0 || saving}
                            className="px-4 py-2 text-sm font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50"
                        >
                            {saving ? 'Salvando...' : `Salvar ${parsedIN.length} container(s)`}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* ═══════════════════ MODAL: ADD OUT (PASTE MODE) ═══════════════════ */}
            <Modal isOpen={showAddOUT} onClose={() => setShowAddOUT(false)} title="Adicionar Expedição — Colar do Email" size="xl">
                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-slate-500 text-xs bg-slate-50 px-3 py-2 rounded-lg">
                        <ClipboardPaste size={14} />
                        <span>Copie do email e cole abaixo. Formato por linha (separado por TAB):</span>
                    </div>
                    <div className="text-xs font-mono bg-orange-50 text-orange-700 px-3 py-2 rounded-lg border border-orange-200 overflow-x-auto">
                        DATA PROG. &nbsp;⇥&nbsp; TRANSPORTE &nbsp;⇥&nbsp; PRIORIDADE &nbsp;⇥&nbsp; VEÍCULO &nbsp;⇥&nbsp; CLIENTE &nbsp;⇥&nbsp; PRODUTO &nbsp;⇥&nbsp; VOLUME
                        <br />
                        <span className="text-orange-500">Ex: 17/02/2026 ⇥ DT-2025-010 ⇥ 1 ⇥ Carreta ⇥ Magazine Luiza ⇥ TV 55&quot; ⇥ 35,000</span>
                    </div>
                    <textarea
                        value={pasteTextOUT}
                        onChange={(e) => setPasteTextOUT(e.target.value)}
                        placeholder="Cole os dados aqui..."
                        className="w-full h-40 p-3 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500/30 resize-none font-mono"
                    />
                    {parsedOUT.length > 0 && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden">
                            <div className="bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                                Prévia: {parsedOUT.length} linha(s) detectada(s)
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="bg-slate-100">
                                            <th className="px-2 py-1.5 text-left">Data</th>
                                            <th className="px-2 py-1.5 text-left">Transporte</th>
                                            <th className="px-2 py-1.5 text-left">Prioridade</th>
                                            <th className="px-2 py-1.5 text-left">Veículo</th>
                                            <th className="px-2 py-1.5 text-left">Cliente</th>
                                            <th className="px-2 py-1.5 text-left">Produto</th>
                                            <th className="px-2 py-1.5 text-left">Vol.</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {parsedOUT.slice(0, 10).map((r, i) => (
                                            <tr key={i} className="border-t border-slate-100">
                                                <td className="px-2 py-1.5">{formatDateBR(r.dataProgramada)}</td>
                                                <td className="px-2 py-1.5 font-medium">{r.transporte}</td>
                                                <td className="px-2 py-1.5">{r.prioridade}</td>
                                                <td className="px-2 py-1.5">{r.veiculo}</td>
                                                <td className="px-2 py-1.5">{r.cliente}</td>
                                                <td className="px-2 py-1.5">{r.produto}</td>
                                                <td className="px-2 py-1.5">{formatVolumeBR(r.volume)}</td>

                                            </tr>
                                        ))}
                                        {parsedOUT.length > 10 && (
                                            <tr><td colSpan={7} className="px-2 py-1.5 text-slate-400">...e mais {parsedOUT.length - 10} linhas</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setShowAddOUT(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                        <button
                            onClick={handleSaveBatchOUT}
                            disabled={parsedOUT.length === 0 || saving}
                            className="px-4 py-2 text-sm font-medium bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
                        >
                            {saving ? 'Salvando...' : `Salvar ${parsedOUT.length} transporte(s)`}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* ═══════════════════ MODAL: EDIT IN ═══════════════════ */}
            <Modal isOpen={!!editIN} onClose={() => setEditIN(null)} title="Editar Recebimento" size="md">
                <div className="space-y-4">
                    <div>
                        <label className={labelCls}>Data Programada</label>
                        <input
                            type="date"
                            value={formIN.dataProgramada}
                            onChange={(e) => setFormIN({ ...formIN, dataProgramada: e.target.value })}
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>ID Container</label>
                        <input
                            type="text"
                            value={formIN.container}
                            onChange={(e) => setFormIN({ ...formIN, container: e.target.value })}
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Status</label>
                        <select
                            value={editStatusIN}
                            onChange={(e) => setEditStatusIN(e.target.value as ScheduleStatus)}
                            className={inputCls}
                        >
                            <option value={ScheduleStatus.PROGRAMADO}>PROGRAMADO</option>
                            <option value={ScheduleStatus.CANCELADO}>CANCELADO</option>
                        </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setEditIN(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                        <button onClick={handleSaveEditIN} disabled={saving} className="px-4 py-2 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50">
                            {saving ? 'Salvando...' : 'Salvar Alterações'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* ═══════════════════ MODAL: EDIT OUT ═══════════════════ */}
            <Modal isOpen={!!editOUT} onClose={() => setEditOUT(null)} title="Editar Expedição" size="lg">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>Data Programada</label>
                            <input
                                type="date"
                                value={formOUT.dataProgramada}
                                onChange={(e) => setFormOUT({ ...formOUT, dataProgramada: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Transporte (DT)</label>
                            <input
                                type="text"
                                value={formOUT.transporte}
                                onChange={(e) => setFormOUT({ ...formOUT, transporte: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>Prioridade</label>
                            <input
                                type="text"
                                value={formOUT.prioridade}
                                onChange={(e) => setFormOUT({ ...formOUT, prioridade: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Veículo</label>
                            <input
                                type="text"
                                value={formOUT.veiculo}
                                onChange={(e) => setFormOUT({ ...formOUT, veiculo: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>Cliente</label>
                            <input
                                type="text"
                                value={formOUT.cliente}
                                onChange={(e) => setFormOUT({ ...formOUT, cliente: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Produto</label>
                            <input
                                type="text"
                                value={formOUT.produto}
                                onChange={(e) => setFormOUT({ ...formOUT, produto: e.target.value })}
                                className={inputCls}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>Volume (M³)</label>
                            <input
                                type="number"
                                min={0}
                                step={0.01}
                                value={formOUT.volume || ''}
                                onChange={(e) => setFormOUT({ ...formOUT, volume: Number(e.target.value) })}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Status</label>
                            <select
                                value={editStatusOUT}
                                onChange={(e) => setEditStatusOUT(e.target.value as ScheduleStatus)}
                                className={inputCls}
                            >
                                <option value={ScheduleStatus.PROGRAMADO}>PROGRAMADO</option>
                                <option value={ScheduleStatus.CANCELADO}>CANCELADO</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setEditOUT(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                        <button onClick={handleSaveEditOUT} disabled={saving} className="px-4 py-2 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50">
                            {saving ? 'Salvando...' : 'Salvar Alterações'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* ═══════════════════ MODAL: DELETE CONFIRM ═══════════════════ */}
            <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirmar Exclusão" size="sm">
                <div className="space-y-4">
                    <p className="text-sm text-slate-600">
                        Deseja realmente excluir este item de{' '}
                        <strong>{deleteConfirm?.type === 'in' ? 'Recebimento' : 'Expedição'}</strong>?
                    </p>
                    <div className="flex justify-end gap-2">
                        <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                        <button onClick={handleDelete} className="px-4 py-2 text-sm font-medium bg-red-500 text-white rounded-lg hover:bg-red-600">Excluir</button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

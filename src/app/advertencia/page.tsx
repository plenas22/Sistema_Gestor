'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
    Plus,
    AlertCircle,
    CheckCircle2,
    Clock,
    Calendar,
    Loader2,
    X,
    MessageSquare,
    User,
    Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─── Types ─── */
interface Advertencia {
    id: string;
    data: string; // ISO: YYYY-MM-DD
    colaborador: string;
    descricao: string;
    status: 'NÃO-RESOLVIDO' | 'RESOLVIDO';
}

interface Colaborador {
    id: string;
    nome: string;
}

/* ─── Utils ─── */
const formatDateBR = (isoDate: string) => {
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
};

/* ─── Components ─── */
const KpiCard = ({ label, value, icon: Icon, colorClass }: { label: string, value: number | string, icon: any, colorClass: string }) => (
    <div className="bg-white rounded-[24px] p-6 border border-slate-100 shadow-sm flex items-center justify-between">
        <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
            <p className={cn("text-3xl font-bold tracking-tighter", colorClass)}>{value}</p>
        </div>
        <div className={cn("p-4 rounded-2xl bg-slate-50", colorClass.replace('text-', 'text-'))}>
            <Icon size={24} className="opacity-50" />
        </div>
    </div>
);

import { useApp } from '@/contexts/AppContext';

export default function AdvertenciaPage() {
    const { state } = useApp();
    const { warningData: advertencias, colaboradores, isLoading } = state;

    const [modalOpen, setModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form state
    const [newColab, setNewColab] = useState('');
    const [newDesc, setNewDesc] = useState('');

    // Custom confirm modal
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [idToDelete, setIdToDelete] = useState<string | null>(null);

    /* ── Actions ── */
    const handleSave = async () => {
        if (!newColab || !newDesc) {
            alert('Preencha todos os campos!');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                colaborador: newColab,
                descricao: newDesc,
                data: new Date().toLocaleDateString('en-CA'), // YYYY-MM-DD local
                status: 'NÃO-RESOLVIDO'
            };

            const { error } = await supabase
                .from('advertencia')
                .insert([payload]);

            if (error) {
                console.error('Supabase error details:', error);
                throw error;
            }

            setModalOpen(false);
            setNewColab('');
            setNewDesc('');
        } catch (err: any) {
            console.error('Error saving advertencia:', err);
            const msg = err.message || 'Erro desconhecido';
            const detail = err.details || '';
            alert(`Erro ao salvar: ${msg}${detail ? ` (${detail})` : ''}`);
        } finally {
            setSaving(false);
        }
    };

    const handleResolve = async (id: string) => {
        try {
            const { error } = await supabase
                .from('advertencia')
                .update({ status: 'RESOLVIDO' })
                .eq('id', id);

            if (error) throw error;
        } catch (err) {
            console.error('Error updating status:', err);
        }
    };

    const handleDelete = async (id: string) => {
        setIdToDelete(id);
        setConfirmModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!idToDelete) return;

        setSaving(true);
        try {
            const { error } = await supabase
                .from('advertencia')
                .delete()
                .eq('id', idToDelete);

            if (error) throw error;
            setConfirmModalOpen(false);
            setIdToDelete(null);
        } catch (err) {
            console.error('Error deleting advertencia:', err);
            alert('Erro ao excluir advertência');
        } finally {
            setSaving(false);
        }
    };

    /* ── Metrics ── */
    const metrics = {
        total: advertencias.length,
        pendentes: advertencias.filter(a => a.status === 'NÃO-RESOLVIDO').length,
        resolvidas: advertencias.filter(a => a.status === 'RESOLVIDO').length,
        esteMes: advertencias.filter(a => {
            const d = new Date(a.data);
            const now = new Date();
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).length
    };

    return (
        <div className="flex flex-col h-[calc(100vh-100px)] p-6 bg-slate-50/30 overflow-auto scrollbar-thin">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tighter">Advertências</h1>
                <button
                    onClick={() => setModalOpen(true)}
                    className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-[16px] flex items-center gap-2 font-bold text-sm uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-red-200"
                >
                    <Plus size={18} /> Nova Advertência
                </button>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                <KpiCard label="Total" value={metrics.total} icon={AlertCircle} colorClass="text-slate-800" />
                <KpiCard label="Pendentes" value={metrics.pendentes} icon={Clock} colorClass="text-red-500" />
                <KpiCard label="Resolvidas" value={metrics.resolvidas} icon={CheckCircle2} colorClass="text-emerald-500" />
                <KpiCard label="Este Mês" value={metrics.esteMes} icon={Calendar} colorClass="text-orange-500" />
            </div>

            {/* List */}
            {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="animate-spin text-red-500" size={32} />
                </div>
            ) : (
                <div className="space-y-6 pb-10">
                    {advertencias.length === 0 ? (
                        <div className="bg-white rounded-[32px] p-20 text-center border-2 border-dashed border-slate-100">
                            <AlertCircle size={48} className="mx-auto text-slate-200 mb-4" />
                            <p className="text-slate-400 font-bold uppercase tracking-widest">Nenhuma advertência registrada</p>
                        </div>
                    ) : (
                        advertencias.map((ad) => (
                            <div key={ad.id} className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm relative overflow-hidden group">
                                {/* Delete Button */}
                                <button
                                    onClick={() => handleDelete(ad.id)}
                                    className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                    title="Excluir"
                                >
                                    <Trash2 size={18} />
                                </button>

                                {/* Status Header */}
                                <div className="flex items-center gap-3 mb-4">
                                    <div className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center shadow-inner",
                                        ad.status === 'RESOLVIDO' ? "bg-emerald-50 text-emerald-500" : "bg-red-50 text-red-500"
                                    )}>
                                        <AlertCircle size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800 tracking-tight leading-none mb-1.5 uppercase">Advertência</h3>
                                        <div className={cn(
                                            "inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold tracking-widest uppercase",
                                            ad.status === 'RESOLVIDO' ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                                        )}>
                                            {ad.status}
                                        </div>
                                    </div>
                                </div>

                                {/* Info Grid */}
                                <div className="grid grid-cols-2 gap-6 mb-4 ml-12">
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Colaborador</p>
                                        <p className="font-bold text-slate-700 uppercase tracking-tight text-sm">{ad.colaborador}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Data</p>
                                        <p className="font-bold text-slate-700 text-sm">{formatDateBR(ad.data)}</p>
                                    </div>
                                </div>

                                {/* Description */}
                                <div className="bg-slate-50/80 rounded-[16px] p-4 ml-12 mb-4 text-sm text-slate-600 leading-relaxed font-medium">
                                    {ad.descricao}
                                </div>

                                {/* Actions */}
                                {ad.status === 'NÃO-RESOLVIDO' && (
                                    <div className="ml-12">
                                        <button
                                            onClick={() => handleResolve(ad.id)}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-[14px] text-xs font-bold uppercase tracking-widest transition-all active:scale-95 shadow-md shadow-emerald-100"
                                        >
                                            Resolver
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={() => setModalOpen(false)}>
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-lg p-10 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 tracking-tighter uppercase leading-none">Nova Advertência</h2>
                                <p className="text-xs text-slate-400 font-bold mt-2 uppercase tracking-widest">Preencha os detalhes abaixo</p>
                            </div>
                            <button onClick={() => setModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                                <X size={24} className="text-slate-400" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Colaborador Select */}
                            <div>
                                <label className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 ml-1">
                                    <User size={14} /> Colaborador
                                </label>
                                <select
                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-[20px] px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:border-red-200 transition-all appearance-none cursor-pointer"
                                    value={newColab}
                                    onChange={e => setNewColab(e.target.value)}
                                >
                                    <option value="">Selecione o colaborador...</option>
                                    {colaboradores.map(c => (
                                        <option key={c.id} value={c.nome}>{c.nome}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Descrição Textarea */}
                            <div>
                                <label className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 ml-1">
                                    <MessageSquare size={14} /> Descrição
                                </label>
                                <textarea
                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-[24px] px-5 py-4 text-sm font-medium text-slate-700 focus:outline-none focus:border-red-200 transition-all min-h-[150px] resize-none"
                                    placeholder="Descreva o motivo da advertência..."
                                    value={newDesc}
                                    onChange={e => setNewDesc(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex gap-4 mt-10">
                            <button
                                onClick={() => setModalOpen(false)}
                                className="flex-1 py-4.5 bg-slate-100 text-slate-500 rounded-[22px] text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="flex-1 py-4.5 bg-red-600 text-white rounded-[22px] text-xs font-bold uppercase tracking-widest hover:bg-red-700 shadow-xl shadow-red-200 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {saving ? <Loader2 className="animate-spin mx-auto" size={18} /> : 'Salvar Advertência'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {confirmModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={() => setConfirmModalOpen(false)}>
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-sm p-8 animate-in zoom-in-95 duration-200 text-center" onClick={e => e.stopPropagation()}>
                        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                            <Trash2 size={32} />
                        </div>
                        <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tighter mb-2">Excluir Advertência?</h2>
                        <p className="text-sm text-slate-500 mb-8 font-medium">Esta ação não pode ser desfeita. Tem certeza que deseja remover este registro?</p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmModalOpen(false)}
                                className="flex-1 py-3.5 bg-slate-100 text-slate-500 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={saving}
                                className="flex-1 py-3.5 bg-red-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-red-700 shadow-xl shadow-red-200 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {saving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Excluir'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

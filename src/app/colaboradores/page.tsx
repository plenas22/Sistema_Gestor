'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Users, Search, User, Plus, Pencil, Trash2, X, Loader2, Briefcase } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';

interface Colaborador {
    id: string;
    nome: string;
    cargo: string;
    iniciais: string;
}

function getInitials(nome: string): string {
    if (!nome) return '??';
    const parts = nome.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Map raw Supabase row to Colaborador
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRow(r: any): Colaborador {
    const nome = String(r.nome ?? r.name ?? r.colaborador ?? '');
    const cargo = String(r.cargo ?? r.role ?? r.funcao ?? r.funcão ?? r.position ?? '');
    const iniciais = String(r.iniciais ?? r.initials ?? '') || getInitials(nome);
    return { id: String(r.id), nome, cargo, iniciais };
}

export default function ColaboradoresPage() {
    const { state, refreshData } = useApp();
    const [search, setSearch] = useState('');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingColab, setEditingColab] = useState<Colaborador | null>(null);
    const [formData, setFormData] = useState({ nome: '', cargo: '' });

    // Custom confirm modal
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [idToDelete, setIdToDelete] = useState<string | null>(null);

    const colaboradores = (state.colaboradores || []).map(mapRow);
    const loading = state.isLoading;
    const error = null; // Error is handled globally in context if needed

    const filtered = colaboradores.filter((c: Colaborador) =>
        c.nome?.toLowerCase().includes(search.toLowerCase()) ||
        c.cargo?.toLowerCase().includes(search.toLowerCase())
    );

    const handleOpenModal = (colab?: Colaborador) => {
        if (colab) {
            setEditingColab({ ...colab });
            setFormData({ nome: colab.nome, cargo: colab.cargo });
        } else {
            setEditingColab(null);
            setFormData({ nome: '', cargo: '' });
        }
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!formData.nome || !formData.cargo) {
            alert('Preencha nome e cargo!');
            return;
        }

        setIsSaving(true);
        try {
            const payload = {
                nome: formData.nome,
                cargo: formData.cargo
            };

            if (editingColab && editingColab.id && editingColab.id !== 'undefined') {
                // UPDATE
                const { error } = await supabase
                    .from('colaboradores')
                    .update(payload)
                    .eq('id', editingColab.id);
                if (error) throw error;
            } else {
                // INSERT - Gerando um UUID novo explicitamente para evitar conflitos
                const newId = crypto.randomUUID();
                const { error } = await supabase
                    .from('colaboradores')
                    .insert([{ ...payload, id: newId }]);
                if (error) throw error;
            }

            setIsModalOpen(false);
            setEditingColab(null); // Limpa o estado após salvar
            setFormData({ nome: '', cargo: '' });
            // Não precisa de loadData(), o Realtime vai atualizar via AppContext
        } catch (err: any) {
            console.error('Error saving colaborador:', err);
            alert(`Erro ao salvar: ${err.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        setIdToDelete(id);
        setConfirmModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!idToDelete) return;

        setIsSaving(true);
        try {
            await Promise.allSettled([
                supabase.from('colaboradores').delete().eq('id', idToDelete),
                supabase.from('conferentes').delete().eq('id', idToDelete),
                supabase.from('lista_presenca').delete().eq('id', idToDelete),
                supabase.from('desempenho').delete().eq('id', idToDelete)
            ]);

            setConfirmModalOpen(false);
            setIdToDelete(null);
            // refreshData() is called by the Realtime listener in AppContext
        } catch (err: any) {
            console.error('Error deleting colaborador:', err);
            alert(`Erro ao excluir: ${err.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tighter">Colaboradores</h1>
                    <p className="text-sm text-slate-500 mt-1 uppercase tracking-widest text-[10px] font-bold">Base de colaboradores da equipe</p>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => handleOpenModal()}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl flex items-center gap-2 font-bold text-xs uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-emerald-100"
                    >
                        <Plus size={16} /> Novo Colaborador
                    </button>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                        <input
                            type="text"
                            placeholder="Buscar..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-400/20 focus:border-emerald-400 w-48 transition-all"
                        />
                    </div>
                </div>
            </header>

            {/* Stats */}
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] uppercase font-bold tracking-wider">
                    <Users size={14} />
                    {colaboradores.length} colaboradores cadastrados
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">
                    ⚠️ {error}
                </div>
            )}

            {/* Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64 text-slate-400">
                    <div className="text-center">
                        <Loader2 className="animate-spin text-emerald-500 mx-auto mb-3" size={32} />
                        <p className="text-sm font-bold uppercase tracking-widest">Carregando...</p>
                    </div>
                </div>
            ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-slate-400 bg-white rounded-[32px] border border-slate-100 shadow-sm">
                    <User size={40} className="mb-3 opacity-30" />
                    <p className="text-sm font-bold uppercase tracking-widest">
                        {error ? 'Erro ao carregar colaboradores' : 'Nenhum colaborador encontrado'}
                    </p>
                    {search && <p className="text-xs mt-1 uppercase tracking-widest font-bold opacity-50">Tente ajustar sua busca</p>}
                </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
                    {filtered.map(c => (
                        <div
                            key={c.id}
                            className="bg-white rounded-[24px] border border-slate-100 p-5 flex flex-col items-center gap-3 hover:shadow-xl hover:border-emerald-100 transition-all duration-300 relative group"
                        >
                            {/* Actions Overlay */}
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => handleOpenModal(c)}
                                    className="p-1.5 bg-slate-50 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors shadow-sm"
                                    title="Editar"
                                >
                                    <Pencil size={12} />
                                </button>
                                <button
                                    onClick={() => handleDelete(c.id)}
                                    className="p-1.5 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shadow-sm"
                                    title="Excluir"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>

                            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner border border-emerald-100">
                                <span className="text-lg font-bold tracking-tighter">{c.iniciais}</span>
                            </div>
                            <div className="text-center w-full">
                                <p className="text-xs font-bold text-slate-800 leading-tight uppercase tracking-tight truncate px-1">{c.nome}</p>
                                {c.cargo && (
                                    <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-widest font-bold truncate px-1">{c.cargo}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md p-8 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800 tracking-tighter uppercase leading-none">
                                    {editingColab ? 'Editar Colaborador' : 'Novo Colaborador'}
                                </h2>
                                <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase tracking-widest">Preencha os dados abaixo</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
                                    <User size={12} /> Nome Completo
                                </label>
                                <input
                                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-300 transition-all"
                                    placeholder="Ex: Alexandre Fernandes"
                                    value={formData.nome}
                                    onChange={e => setFormData({ ...formData, nome: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
                                    <Briefcase size={12} /> Cargo / Função
                                </label>
                                <input
                                    className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-300 transition-all"
                                    placeholder="Ex: Conferente"
                                    value={formData.cargo}
                                    onChange={e => setFormData({ ...formData, cargo: e.target.value })}
                                />
                                <p className="text-[9px] text-slate-400 mt-2 ml-1 font-medium lowercase italic">As iniciais serão geradas automaticamente pelo sistema.</p>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-10">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 py-3.5 bg-slate-100 text-slate-500 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="flex-1 py-3.5 bg-emerald-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-100 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Salvar'}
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
                        <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tighter mb-2">Excluir Colaborador?</h2>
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
                                disabled={isSaving}
                                className="flex-1 py-3.5 bg-red-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-red-700 shadow-xl shadow-red-200 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {isSaving ? <Loader2 className="animate-spin mx-auto" size={16} /> : 'Excluir'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

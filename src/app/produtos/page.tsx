'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import DataTable from '@/components/ui/DataTable';
import Modal from '@/components/ui/Modal';
import { Product } from '@/types/logistics';
import { generateId } from '@/lib/utils';
import {
    Search,
    Plus,
    Trash2,
    Edit,
    Package,
    UploadCloud,
    X,
    AlertCircle,
    CheckCircle2,
} from 'lucide-react';

export default function ProdutosPage() {
    const { state, addProducts, updateProduct, deleteProduct } = useApp();
    const { produtos, isLoading } = state;

    // State for Search
    const [searchTerm, setSearchTerm] = useState('');

    // State for Individual Modal
    const [showForm, setShowForm] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [form, setForm] = useState<Omit<Product, 'id'>>({
        codigo: '',
        descricao: '',
        modelo: '',
        tipo: '',
    });

    // State for Bulk Modal
    const [showBulk, setShowBulk] = useState(false);
    const [pasteText, setPasteText] = useState('');

    // State for Delete Confirmation
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    // State for Loading/Feedback
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);

    // Filtered Products
    const filteredProducts = useMemo(() => {
        return produtos.filter((p) =>
            p.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.descricao.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.modelo.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [produtos, searchTerm]);

    // Parse Bulk Text
    const parsedBulk = useMemo(() => {
        if (!pasteText.trim()) return [];
        return pasteText.split('\n').filter(Boolean).map((line) => {
            const cols = line.split('\t');
            if (cols.length < 2) return null; // Need at least code and description
            return {
                id: generateId(),
                codigo: (cols[0] ?? '').trim(),
                descricao: (cols[1] ?? '').trim(),
                modelo: (cols[2] ?? '').trim(),
                tipo: (cols[3] ?? '').trim(),
            } as Product;
        }).filter((p): p is Product => p !== null && p.codigo !== '');
    }, [pasteText]);

    // Handlers
    const handleOpenAdd = () => {
        setEditMode(false);
        setSelectedId(null);
        setForm({ codigo: '', descricao: '', modelo: '', tipo: '' });
        setShowForm(true);
    };

    const handleOpenEdit = (p: Product) => {
        setEditMode(true);
        setSelectedId(p.id);
        setForm({
            codigo: p.codigo,
            descricao: p.descricao,
            modelo: p.modelo,
            tipo: p.tipo,
        });
        setShowForm(true);
    };

    const handleSave = async () => {
        if (!form.codigo || !form.descricao) return;
        setSaving(true);
        try {
            if (editMode && selectedId) {
                await updateProduct(selectedId, form);
            } else {
                await addProducts([{ ...form, id: generateId() }]);
            }
            setShowForm(false);
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        } catch (error) {
            console.error('Error saving product:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleSaveBulk = async () => {
        if (parsedBulk.length === 0) return;
        setSaving(true);
        try {
            await addProducts(parsedBulk);
            setShowBulk(false);
            setPasteText('');
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        } catch (error) {
            console.error('Error saving bulk products:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await deleteProduct(deleteId);
            setShowDeleteConfirm(false);
            setDeleteId(null);
        } catch (error) {
            console.error('Error deleting product:', error);
        }
    };

    const columns = [
        { label: 'Código', key: 'codigo' },
        { label: 'Descrição', key: 'descricao' },
        { label: 'Modelo', key: 'modelo' },
        { label: 'Tipo', key: 'tipo' },
        {
            label: 'Ações',
            key: 'id',
            render: (val: any, row: Product) => (
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => handleOpenEdit(row)}
                        className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 transition-colors rounded-md"
                        title="Editar"
                    >
                        <Edit size={16} />
                    </button>
                    <button
                        onClick={() => {
                            setDeleteId(row.id);
                            setShowDeleteConfirm(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors rounded-md"
                        title="Excluir"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )
        },
    ];

    const inputCls = "w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all";
    const labelCls = "block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider";

    return (
        <div className="space-y-5">
            {/* Header */}
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Gestão de Produtos</h1>
                    <p className="text-sm text-slate-500 mt-1">Base de dados mestre de produtos e modelos</p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative mr-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Buscar..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 pr-4 py-1.5 bg-slate-100 border-transparent rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-emerald-400/40 focus:border-emerald-400 w-48 transition-all"
                        />
                    </div>

                    <button
                        onClick={() => setShowBulk(true)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold hover:bg-slate-700 transition-all shadow-sm"
                    >
                        <UploadCloud size={14} />
                        Importar Lote
                    </button>

                    <button
                        onClick={handleOpenAdd}
                        className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition-all shadow-sm"
                    >
                        <Plus size={14} />
                        Novo Produto
                    </button>
                </div>
            </header>

            {/* Table Area */}
            <div
                className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
                style={{ maxHeight: 'calc(100vh - 220px)', overflowY: 'auto' }}
            >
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
                        {filteredProducts.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="px-4 py-20 text-center">
                                    <div className="flex flex-col items-center justify-center text-slate-400">
                                        <div className="p-4 bg-slate-50 rounded-full mb-3">
                                            <Search size={32} />
                                        </div>
                                        <p className="text-sm font-medium">Nenhum produto encontrado</p>
                                        {searchTerm && <p className="text-xs mt-1">Tente ajustar sua busca</p>}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredProducts.map((row, i) => (
                                <tr
                                    key={row.id ?? i}
                                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors"
                                >
                                    {columns.map(col => (
                                        <td key={col.key} className="px-4 py-2 text-slate-700 whitespace-nowrap">
                                            {col.render
                                                ? (col.render(row[col.key as keyof Product], row) as React.ReactNode)
                                                : String(row[col.key as keyof Product] ?? '—')}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Feedbacks */}
            {showSuccess && (
                <div className="fixed bottom-8 right-8 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <div className="bg-emerald-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-2 font-semibold text-sm">
                        <CheckCircle2 size={18} />
                        Operação realizada com sucesso!
                    </div>
                </div>
            )}


            {/* Modal: Form (Add/Edit) */}
            <Modal
                title={editMode ? 'Editar Produto' : 'Cadastrar Novo Produto'}
                isOpen={showForm}
                onClose={() => setShowForm(false)}
            >
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={labelCls}>Código SKA</label>
                            <input
                                type="text"
                                value={form.codigo}
                                onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })}
                                placeholder="EX: TV50P735"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Tipo</label>
                            <input
                                type="text"
                                value={form.tipo}
                                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                                placeholder="EX: TV, AC, etc"
                                className={inputCls}
                            />
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Descrição Completa</label>
                        <input
                            type="text"
                            value={form.descricao}
                            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                            placeholder="EX: TV LED 50 4K TCL"
                            className={inputCls}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Modelo / Variante</label>
                        <input
                            type="text"
                            value={form.modelo}
                            onChange={(e) => setForm({ ...form, modelo: e.target.value })}
                            placeholder="EX: 50P735"
                            className={inputCls}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                        <button
                            onClick={handleSave}
                            disabled={saving || !form.codigo || !form.descricao}
                            className="px-6 py-2 bg-emerald-500 text-white rounded-lg text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-emerald-500/20"
                        >
                            {saving ? 'Salvando...' : 'Salvar'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Bulk Paste */}
            <Modal
                title="Importar Produtos em Lote"
                isOpen={showBulk}
                onClose={() => setShowBulk(false)}
                size="xl"
            >
                <div className="space-y-4">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-3">
                        <AlertCircle className="text-amber-500 shrink-0" size={20} />
                        <p className="text-xs text-amber-800 leading-relaxed">
                            Cole aqui os dados copiados de uma planilha ou e-mail.
                            O formato deve ser 4 colunas separadas por TAB:
                            <br /><span className="font-mono bg-white inline-block px-1 mt-1 font-bold">CÓDIGO [TAB] DESCRIÇÃO [TAB] MODELO [TAB] TIPO</span>
                        </p>
                    </div>

                    <div className="relative">
                        <textarea
                            className="w-full h-64 p-4 text-xs font-mono bg-white text-slate-700 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none shadow-inner"
                            placeholder={"Cole aqui... Exemplo:\n942146\tTAC-09CTG2-INV\t09K\tAC\n942339\tTV LED 43 TCL 43S5400A\t43''\tTV"}
                            value={pasteText}
                            onChange={(e) => setPasteText(e.target.value)}
                        />

                        {pasteText && (
                            <button
                                onClick={() => setPasteText('')}
                                className="absolute right-3 top-3 p-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-md transition-colors"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {parsedBulk.length > 0 && (
                        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-inner">
                            <div className="bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 uppercase tracking-tighter border-b border-slate-200">
                                Prévia: {parsedBulk.length} produto(s) detectado(s)
                            </div>
                            <div className="max-h-48 overflow-auto">
                                <table className="w-full text-[10px]">
                                    <thead>
                                        <tr className="bg-slate-100 text-slate-400 border-b border-slate-200">
                                            <th className="px-2 py-1.5 text-left">CÓDIGO</th>
                                            <th className="px-2 py-1.5 text-left">DESCRIÇÃO</th>
                                            <th className="px-2 py-1.5 text-left">MODELO</th>
                                            <th className="px-2 py-1.5 text-left">TIPO</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white">
                                        {parsedBulk.slice(0, 50).map((p, i) => (
                                            <tr key={i} className="border-b border-slate-50">
                                                <td className="px-2 py-1.5 font-bold text-slate-700">{p.codigo}</td>
                                                <td className="px-2 py-1.5 text-slate-600">{p.descricao}</td>
                                                <td className="px-2 py-1.5 text-slate-600">{p.modelo}</td>
                                                <td className="px-2 py-1.5 text-slate-600 uppercase">{p.tipo}</td>
                                            </tr>
                                        ))}
                                        {parsedBulk.length > 50 && (
                                            <tr>
                                                <td colSpan={4} className="px-2 py-2 text-center text-slate-400 italic bg-slate-50/50">
                                                    ... e mais {parsedBulk.length - 50} itens
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <button onClick={() => setShowBulk(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                        <button
                            onClick={handleSaveBulk}
                            disabled={saving || parsedBulk.length === 0}
                            className="px-6 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md"
                        >
                            {saving ? 'Importando...' : `Confirmar Importação (${parsedBulk.length})`}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Delete Confirm */}
            <Modal
                title="Excluir Produto"
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                size="sm"
            >
                <div className="space-y-6">
                    <div className="flex gap-4">
                        <div className="p-3 bg-rose-100 text-rose-600 rounded-full shrink-0 h-fit">
                            <Trash2 size={24} />
                        </div>
                        <div>
                            <p className="font-bold text-slate-800">Tem certeza que deseja excluir?</p>
                            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                                Esta ação é irreversível. O produto será removido permanentemente da base de dados mestre.
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button onClick={() => setShowDeleteConfirm(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancelar</button>
                        <button
                            onClick={handleDelete}
                            className="px-6 py-2 bg-rose-500 text-white rounded-lg text-sm font-semibold hover:bg-rose-600 transition-all shadow-md shadow-rose-500/20"
                        >
                            Excluir Definitivamente
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

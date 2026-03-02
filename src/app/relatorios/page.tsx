'use client';

import React, { useState, useEffect } from 'react';
import {
    FileText,
    ArrowDownToLine,
    ArrowUpFromLine,
    Download,
    Loader2,
    Users,
    Truck,
    BoxIcon,
    BookmarkX,
    BoxSelectIcon,
    Box,
    Sliders,
    ArrowLeft,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { InboundRecord, OutboundRecord, PerformanceRecord, AttendanceRecord, WarningRecord } from '@/types/logistics';
import RecebimentoReport from '@/components/reports/RecebimentoReport';
import ExpedicaoReport from '@/components/reports/ExpedicaoReport';
import GestaoReport from '@/components/reports/GestaoReport';
import PptPresentation from '@/components/reports/PptPresentation';

import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const reports = [
    {
        title: 'Relatório de Recebimento',
        description: 'Análise completa de containers recebidos, avarias, conferentes e SLA.',
        icon: <Box size={24} />,
        color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        type: 'inbound',
    },
    {
        title: 'Relatório de Expedição',
        description: 'Análise completa de veículos expedidos, tempo de doca e conferentes.',
        icon: <Truck size={24} />,
        color: 'bg-orange-50 text-orange-600 border-orange-200',
        type: 'outbound',
    },
    {
        title: 'Relatório de Gestão de Pessoal',
        description: 'Análise completa de Gestão de Pessoal, Presença e Desempenho  dos Colaboradores.',
        icon: <Users size={24} />,
        color: 'bg-red-50 text-red-600 border-red-200',
        type: 'gestao',
    },
    {
        title: 'Apresentação PPT',
        description: 'Apresentação em slides Gerencial, probelmas e Soluções.',
        icon: <Sliders size={24} />,
        color: 'bg-blue-50 text-blue-600 border-blue-200',
        type: 'ppt',
    },
];

export default function RelatoriosPage() {
    const { state } = useApp();
    const {
        inboundData,
        outboundData,
        performanceData,
        attendanceData,
        warningData,
        isLoading
    } = state;

    const [view, setView] = useState<'selection' | 'inbound' | 'outbound' | 'gestao' | 'ppt'>('selection');
    const [isExporting, setIsExporting] = useState(false);

    const handleExportPDF = async (type: 'inbound' | 'outbound') => {
        setIsExporting(true);
        // Wait for selection to change and component to render
        setView(type);

        setTimeout(async () => {
            const element = document.getElementById('report-content');
            if (!element) {
                setIsExporting(false);
                return;
            }

            try {
                // Ensure tailwind styles are applied and images loaded
                const canvas = await html2canvas(element, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    backgroundColor: '#f8fafc', // match bg-slate-50
                    ignoreElements: (el) => el.classList.contains('no-print'),
                });

                const imgData = canvas.toDataURL('image/png');
                const pdf = new jsPDF('p', 'mm', 'a4');
                const imgProps = pdf.getImageProperties(imgData);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                pdf.save(`relatorio-${type}-${new Date().toISOString().split('T')[0]}.pdf`);
            } catch (error) {
                console.error('Erro ao exportar PDF:', error);
                alert('Erro ao gerar PDF. Tente visualizar primeiro e depois exportar.');
            } finally {
                setIsExporting(false);
            }
        }, 800);
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <Loader2 className="animate-spin text-emerald-600" size={40} />
                <p className="text-slate-500 font-medium">Carregando dados reais...</p>
            </div>
        );
    }

    if (view === 'inbound') {
        return <RecebimentoReport data={inboundData} onBack={() => setView('selection')} />;
    }

    if (view === 'outbound') {
        return <ExpedicaoReport data={outboundData} onBack={() => setView('selection')} />;
    }

    if (view === 'gestao') {
        return (
            <GestaoReport
                performance={performanceData}
                attendance={attendanceData}
                warnings={warningData}
                onBack={() => setView('selection')}
            />
        );
    }

    if (view === 'ppt') {
        return (
            <PptPresentation
                inboundData={inboundData}
                outboundData={outboundData}
                onBack={() => setView('selection')}
            />
        );
    }


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-800">Relatórios</h1>
                <p className="text-sm text-slate-500 mt-1">Gere e exporte relatórios analíticos com base em dados reais</p>
            </div>

            {/* Report Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {reports.map((report) => (
                    <div
                        key={report.type}
                        className={`relative overflow-hidden rounded-2xl border bg-white p-6 hover:shadow-lg transition-all duration-300 group`}
                    >
                        {/* Decorative corner */}
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-slate-50 to-transparent rounded-bl-full" />

                        <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl ${report.color} mb-4`}>
                            {report.icon}
                        </div>

                        <h3 className="text-lg font-semibold text-slate-800 mb-1">{report.title}</h3>
                        <p className="text-sm text-slate-500 mb-4">{report.description}</p>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setView(report.type as any)}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors group-hover:bg-emerald-600"
                            >
                                <FileText size={14} />
                                Visualizar
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleExportPDF(report.type as any);
                                }}
                                disabled={isExporting}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50"
                            >
                                {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                Exportar PDF
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Info section */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <FileText size={16} className="text-blue-600" />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-blue-800">Sobre os Relatórios</h4>
                        <p className="text-sm text-blue-600 mt-0.5">
                            Os relatórios acima são gerados dinamicamente a partir dos dados registrados no banco de dados.
                            Clique em <strong>Visualizar</strong> para uma análise interativa ou <strong>Exportar PDF</strong> para gerar um arquivo pronto para impressão.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

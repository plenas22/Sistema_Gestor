import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import ExcelJS from 'exceljs';
import nodemailer from 'nodemailer';

const BACKUP_RECIPIENT = 'plen.clean@gmail.com';

// Helper to format date DD/MM/YYYY
function formatDateBR(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    try {
        if (dateStr.includes('-') && dateStr.length >= 10) {
            const parts = dateStr.split('T')[0].split('-');
            if (parts.length === 3 && parts[0].length === 4) {
                return `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
        }
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    } catch {
        return dateStr;
    }
}

// Helper to format time HH:mm
function formatTimeHM(timeStr: string | null | undefined): string {
    if (!timeStr) return '—';
    if (timeStr.includes(':')) {
        const parts = timeStr.split(':');
        return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
    }
    return timeStr;
}

// Helper to calculate time difference in minutes from HH:MM
function calcTempoMinutes(inicio: string | null, fim: string | null): number {
    if (!inicio || !fim) return 0;
    try {
        const [h1, m1] = inicio.split(':').map(Number);
        const [h2, m2] = fim.split(':').map(Number);
        if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return 0;
        let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff < 0) diff += 24 * 60;
        return diff;
    } catch {
        return 0;
    }
}

// Helper to convert minutes to HH:mm
function formatDuration(minutes: any, inicio: string | null = null, fim: string | null = null): string {
    let min = Number(minutes);
    if (isNaN(min) || min <= 0) {
        // Fallback to calculation from inicio/fim
        min = calcTempoMinutes(inicio, fim);
    }

    if (min <= 0) return '00:00';
    const h = Math.floor(min / 60);
    const m = min % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export async function POST(req: NextRequest) {
    try {
        const { period } = await req.json();

        // 0. Read SMTP config
        console.log('--- DEBUG BACKUP SMTP ---');
        console.log('SMTP_HOST:', process.env.SMTP_HOST);
        console.log('SMTP_PORT:', process.env.SMTP_PORT);
        console.log('SMTP_USER:', process.env.SMTP_USER ? 'Configurado' : 'MISSING');
        console.log('SMTP_PASS:', process.env.SMTP_PASS ? 'Configurado' : 'MISSING');
        console.log('-------------------------');

        const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
        const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
        const SMTP_USER = process.env.SMTP_USER;
        const SMTP_PASS = process.env.SMTP_PASS;

        if (!SMTP_USER || !SMTP_PASS) {
            console.error('SMTP Error: Configuração incompleta:', {
                user: !!SMTP_USER,
                pass: !!SMTP_PASS
            });
            return NextResponse.json({
                message: `SMTP não configurado. (USER: ${SMTP_USER ? 'OK' : 'Faltando'}, PASS: ${SMTP_PASS ? 'OK' : 'Faltando'})`
            }, { status: 500 });
        }
        const now = new Date();
        let startDate: Date;
        let endDate: Date;

        if (period === 'atual') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now);
        } else {
            startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            endDate = new Date(now.getFullYear(), now.getMonth(), 0);
        }

        const startISO = startDate.toISOString().split('T')[0];
        const endISO = endDate.toISOString().split('T')[0];

        // 2. Fetch Data from Supabase
        // Fetch with a broad OR to ensure we get everything scheduled OR created in the period
        const { data: inbound, error: inError } = await supabase
            .from('inbound_items')
            .select('*')
            .or(`created_at.gte.${startISO},data_program.gte.${startISO}`)
            .order('created_at', { ascending: true });

        const { data: outbound, error: outError } = await supabase
            .from('outbound_items')
            .select('*')
            .or(`created_at.gte.${startISO},data_prog.gte.${startISO}`)
            .order('created_at', { ascending: true });

        if (inError || outError) {
            console.error('Database fetch error:', inError || outError);
            throw new Error('Falha ao buscar dados no banco de dados');
        }

        // Post-fetch filtering in JS for reliability
        const filteredInbound = (inbound || []).filter(r => {
            const date = (r.data_program || r.data_prog || r.created_at || '').split('T')[0];
            return date >= startISO && date <= endISO;
        });

        const filteredOutbound = (outbound || []).filter(r => {
            const date = (r.data_prog || r.data_programada || r.created_at || '').split('T')[0];
            return date >= startISO && date <= endISO;
        });

        // 3. Generate Excel with ExcelJS
        const workbook = new ExcelJS.Workbook();

        // --- INBOUND SHEET ---
        const sheetIn = workbook.addWorksheet('Inbound');
        const headersIn = [
            'Nº', 'ORIGEM', 'ID CONTAINER', 'Nº NF', 'Cód. Produto', 'DESCRIÇÃO', 'TIPO', 'MODELO',
            'DATA PROG', 'Horário Programado', 'OBS.', 'Volume M³', 'QTY PÇS', 'Doca', 'Chegada no PAF',
            'Hora inicio', 'Hora fim', 'Tempo Gasto no Descarregamento', 'SLA', 'Avarias', 'Molhadura',
            'Av_Inicio', 'Av_Meio', 'Av_Final', 'FASTLOG', 'Conferente', 'Status SLA',
            'Status da Chegada no PAF', 'Observação', 'Status_Doca', 'TOTAL AVARIAS'
        ];

        const headerRowIn = sheetIn.addRow(headersIn);
        headerRowIn.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6EFCE' } };
            cell.font = { bold: true, color: { argb: 'FF006100' } };
            cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
        });

        filteredInbound.forEach((r, i) => {
            sheetIn.addRow([
                i + 1,
                r.origem || '',
                r.container_id || r.container || '',
                r.nota_fiscal || '',
                r.cod_produto || '',
                r.descricao || '',
                r.tipo || '',
                r.modelo || '',
                formatDateBR(r.data_program || r.data_prog),
                formatTimeHM(r.horario_programado),
                r.obs || '',
                r.volume_m3 || r.volume || 0,
                r.quantidade || 0,
                r.doca || '',
                formatTimeHM(r.chegada_paf),
                formatTimeHM(r.hora_inicio),
                formatTimeHM(r.hora_fim),
                formatDuration(r.tempo_gasto, r.hora_inicio, r.hora_fim),
                '01:30',
                r.avarias || 0,
                r.molhadura || 0,
                r.av_fim || r.registro_inicio || 0,
                r.av_meio || r.registro_meio || 0,
                r.av_inicio || r.registro_inv || r.registro_fim || 0,
                r.fastlog || 0,
                r.conferente || '',
                r.status_sla || '',
                r.status_chegada_paf || '',
                r.observacao || '',
                r.status_doca || '',
                r.total_avarias || 0
            ]);
        });

        sheetIn.columns.forEach(column => {
            let maxLen = 10;
            column.eachCell!({ includeEmpty: true }, (cell) => {
                const len = cell.value ? cell.value.toString().length : 0;
                if (len > maxLen) maxLen = len;
            });
            column.width = maxLen + 2;
        });

        // --- OUTBOUND SHEET ---
        const sheetOut = workbook.addWorksheet('Outbound');
        const headersOut = [
            'Nº', 'NºTransporte (DT)', 'Transportadora', 'Veículo', 'DATA PROG', 'Horário Programado',
            'Cliente', 'Cidade', 'Produto', 'M³', 'Placa', 'Doca', 'Chegada no PAF', 'Hora inicial',
            'Hora final', 'Tempo Gasto no Carregamento', 'SLA', '1º Conferente', '2º Conferente',
            'Status do SLA', 'Status da Chegada no PAF', 'Observação', 'STATUS_OCORRENCIAS'
        ];

        const headerRowOut = sheetOut.addRow(headersOut);
        headerRowOut.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEB9C' } };
            cell.font = { bold: true, color: { argb: 'FF9C6500' } };
            cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
        });

        filteredOutbound.forEach((r, i) => {
            sheetOut.addRow([
                i + 1,
                r.num_transporte || r.transporte || '',
                r.transportadora || '',
                r.veiculo || '',
                formatDateBR(r.data_prog || r.data_programada),
                formatTimeHM(r.horario_programado),
                r.cliente || '',
                r.cidade || '',
                r.produto || '',
                r.volume_m3 || 0,
                r.placa || '',
                r.doca || '',
                formatTimeHM(r.chegada_paf),
                formatTimeHM(r.hora_inicial || r.hora_inicio1),
                formatTimeHM(r.hora_final || r.hora_fim1),
                formatDuration(r.tempo_gasto, r.hora_inicial || r.hora_inicio1, r.hora_final || r.hora_fim1),
                '01:30',
                r.conferente1 || '',
                r.conferente2 || '',
                r.status_sla || '',
                r.status_chegada_paf || '',
                r.observacao || '',
                r.status_ocorrencias || ''
            ]);
        });

        sheetOut.columns.forEach(column => {
            let maxLen = 10;
            column.eachCell!({ includeEmpty: true }, (cell) => {
                const len = cell.value ? cell.value.toString().length : 0;
                if (len > maxLen) maxLen = len;
            });
            column.width = maxLen + 2;
        });

        // 4. Send Email
        if (!SMTP_USER || !SMTP_PASS) {
            return NextResponse.json({ message: 'SMTP não configurado.' }, { status: 500 });
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const transporter = nodemailer.createTransport({
            host: SMTP_HOST, port: SMTP_PORT, secure: false,
            auth: { user: SMTP_USER, pass: SMTP_PASS }
        });

        await transporter.sendMail({
            from: `"TCL SEMP Logística" <${SMTP_USER}>`,
            to: BACKUP_RECIPIENT,
            subject: `Backup Logística - Período: ${period === 'atual' ? 'Mês Atual' : 'Mês Anterior'}`,
            text: `Relatório completo de ${period === 'atual' ? 'Mês Atual' : 'Mês Anterior'}. Dados do Recebimento e Expedição corrigidos.`,
            attachments: [
                {
                    filename: `Backup_Logistica_${period}.xlsx`,
                    content: Buffer.from(buffer),
                },
            ],
        });

        return NextResponse.json({ message: 'Backup enviado com sucesso!' });
    } catch (error: any) {
        console.error('Backup error:', error);
        return NextResponse.json({ message: error.message || 'Erro no backup' }, { status: 500 });
    }
}

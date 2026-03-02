import { supabase } from './supabase'
import type {
    InboundRecord,
    OutboundRecord,
    ScheduleIN,
    ScheduleOUT,
    Product,
    Alert,
    PerformanceRecord,
    AttendanceRecord,
    WarningRecord,
} from '@/types/logistics'

import { SLAStatus, DockStatus, ScheduleStatus } from '@/types/logistics'

/* ──────────────────────────────────────────
   Helpers
   ────────────────────────────────────────── */

function logSupabaseError(label: string, error: unknown) {
    const e = error as Record<string, unknown>
    console.error(`${label}:`, e?.message ?? e?.details ?? JSON.stringify(error))
}

/** 
 * Returns today's date in local YYYY-MM-DD format.
 * Prevents UTC timezone rollover issues after 9 PM local time (-03:00).
 */
function getTodayLocal(): string {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}


// Helper to calculate time difference in minutes from HH:MM or HH:MM:SS strings
function calcTempoMinutes(inicio: string, fim: string): number {
    if (!inicio || !fim) return 0;
    const [h1, m1] = inicio.split(':').map(Number);
    const [h2, m2] = fim.split(':').map(Number);
    if (isNaN(h1) || isNaN(m1) || isNaN(h2) || isNaN(m2)) return 0;
    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diff < 0) diff += 24 * 60;
    return diff;
}

/* ──────────────────────────────────────────
   Conferentes (lookup)
   ────────────────────────────────────────── */

export async function fetchConferentes(): Promise<string[]> {
    const { data, error } = await supabase
        .from('conferentes')
        .select('nome')
        .order('nome')

    if (error) {
        logSupabaseError('fetchConferentes error', error)
        return []
    }
    return (data ?? []).map((c: Record<string, unknown>) => String(c.nome ?? ''))
}

/* ──────────────────────────────────────────
   Schedules IN (Programação Recebimento)
   ────────────────────────────────────────── */

export async function fetchSchedulesIN(): Promise<ScheduleIN[]> {
    // Filtra apenas registros de hoje (local)
    const hoje = getTodayLocal()


    const { data, error } = await supabase
        .from('programacao_in')
        .select('*')
        .eq('data_programada', hoje)
        .order('data_programada', { ascending: false })

    if (error) {
        logSupabaseError('fetchSchedulesIN error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        dataProgramada: String(r.data_programada ?? ''),
        container: String(r.container ?? ''),
        status: String(r.status ?? 'Programado') as ScheduleStatus,
    }))
}

export async function saveScheduleIN(item: Omit<ScheduleIN, 'id'>) {
    const payload = {
        data_programada: item.dataProgramada,
        container: item.container,
        status: item.status,
    }
    console.log('saveScheduleIN payload:', payload)

    const { data, error } = await supabase
        .from('programacao_in')
        .insert(payload)
        .select()

    if (error) {
        logSupabaseError('saveScheduleIN error', error)
        throw error
    }
    return data
}

export async function updateScheduleIN(id: string, item: Partial<Omit<ScheduleIN, 'id'>>) {
    const payload: Record<string, unknown> = {}
    if (item.dataProgramada !== undefined) payload.data_programada = item.dataProgramada
    if (item.container !== undefined) payload.container = item.container
    if (item.status !== undefined) payload.status = item.status

    const { error } = await supabase
        .from('programacao_in')
        .update(payload)
        .eq('id', id)

    if (error) {
        logSupabaseError('updateScheduleIN error', error)
        throw error
    }
}

export async function deleteScheduleIN(id: string) {
    const { error } = await supabase
        .from('programacao_in')
        .delete()
        .eq('id', id)

    if (error) logSupabaseError('deleteScheduleIN error', error)
}

/* ──────────────────────────────────────────
   Schedules OUT (Programação Expedição)
   ────────────────────────────────────────── */

export async function fetchSchedulesOUT(): Promise<ScheduleOUT[]> {
    // Filtra apenas registros de hoje (local)
    const hoje = getTodayLocal()


    const { data, error } = await supabase
        .from('programacao_out')
        .select('*')
        .eq('data_programada', hoje)
        .order('data_programada', { ascending: false })

    if (error) {
        logSupabaseError('fetchSchedulesOUT error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        dataProgramada: String(r.data_programada ?? ''),
        transporte: String(r.transporte ?? ''),
        prioridade: String(r.prioridade ?? ''),
        veiculo: String(r.veiculo ?? ''),
        cliente: String(r.cliente ?? ''),
        produto: String(r.produto ?? ''),
        volume: Number(r.volume ?? 0),

        status: String(r.status ?? 'Programado') as ScheduleStatus,
    }))
}

export async function saveScheduleOUT(item: Omit<ScheduleOUT, 'id'>) {
    const payload = {
        data_programada: item.dataProgramada,
        transporte: item.transporte,
        prioridade: item.prioridade,
        veiculo: item.veiculo,
        cliente: item.cliente,
        produto: item.produto,
        volume: item.volume,
        status: item.status,
    }
    console.log('saveScheduleOUT payload:', payload)

    const { data, error } = await supabase
        .from('programacao_out')
        .insert(payload)
        .select()

    if (error) {
        logSupabaseError('saveScheduleOUT error', error)
        throw error
    }
    return data
}

export async function updateScheduleOUT(id: string, item: Partial<Omit<ScheduleOUT, 'id'>>) {
    const payload: Record<string, unknown> = {}
    if (item.dataProgramada !== undefined) payload.data_programada = item.dataProgramada
    if (item.transporte !== undefined) payload.transporte = item.transporte
    if (item.prioridade !== undefined) payload.prioridade = item.prioridade
    if (item.veiculo !== undefined) payload.veiculo = item.veiculo
    if (item.cliente !== undefined) payload.cliente = item.cliente
    if (item.produto !== undefined) payload.produto = item.produto
    if (item.volume !== undefined) payload.volume = item.volume
    if (item.status !== undefined) payload.status = item.status

    const { error } = await supabase
        .from('programacao_out')
        .update(payload)
        .eq('id', id)

    if (error) {
        logSupabaseError('updateScheduleOUT error', error)
        throw error
    }
}

export async function deleteScheduleOUT(id: string) {
    const { error } = await supabase
        .from('programacao_out')
        .delete()
        .eq('id', id)

    if (error) logSupabaseError('deleteScheduleOUT error', error)
}

/* ──────────────────────────────────────────
   Inbound Items (dados dos conferentes)
   ────────────────────────────────────────── */

export async function fetchInboundItems(): Promise<InboundRecord[]> {
    const { data, error } = await supabase
        .from('inbound_items')
        .select('*')
        .order('created_at', { ascending: false })

    if (error) {
        logSupabaseError('fetchInboundItems error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>, i: number) => ({
        id: String(r.id),
        createdAt: String(r.created_at ?? ''),
        numero: i + 1,
        origem: String(r.origem ?? ''),
        idContainer: String(r.container_id ?? r.container ?? ''),
        numeroNF: String(r.nota_fiscal ?? ''),
        codProduto: String(r.cod_produto ?? ''),
        descricao: String(r.descricao ?? ''),
        tipo: String(r.tipo ?? ''),
        modelo: String(r.modelo ?? ''),
        dataProg: String(r.data_program ?? r.data_prog ?? ''),
        horarioProgramado: String(r.horario_programado ?? ''),
        observacao: String(r.obs ?? ''),
        volumeM3: Number(r.volume_m3 ?? r.volume ?? 0),
        qtyPecas: Number(r.quantidade ?? 0),
        doca: String(r.doca ?? ''),
        chegadaPAF: String(r.chegada_paf ?? ''),
        horaInicio: String(r.hora_inicio ?? ''),
        horaFim: String(r.hora_fim ?? ''),
        tempoGasto: Number(r.tempo_gasto) > 0 ? Number(r.tempo_gasto) : calcTempoMinutes(String(r.hora_inicio ?? ''), String(r.hora_fim ?? '')),
        sla: Number(r.sla ?? 0),
        avarias: Number(r.avarias ?? 0),
        molhadura: Number(r.molhadura ?? 0),
        avInicio: Number(r.av_fim ?? r.registro_inicio ?? 0), // Image 01 mapping
        avMeio: Number(r.av_meio ?? r.registro_meio ?? 0),
        avFinal: Number(r.av_inicio ?? r.registro_inv ?? r.registro_fim ?? 0), // Image 01 mapping
        fastlog: Number(r.fastlog ?? 0),
        conferente: String(r.conferente ?? ''),
        statusSLA: (r.status_sla as SLAStatus) || SLAStatus.PENDENTE,
        statusChegadaPAF: String(r.status_chegada_paf ?? ''),
        obs: String(r.observacao ?? ''),
        statusDoca: (String(r.status_doca ?? '') as DockStatus) || DockStatus.LIVRE,
        totalAvarias: Number(r.total_avarias ?? 0),
    }))
}

/* ──────────────────────────────────────────
   Outbound Items (dados dos conferentes)
   ────────────────────────────────────────── */

export async function fetchOutboundItems(): Promise<OutboundRecord[]> {
    const { data, error } = await supabase
        .from('outbound_items')
        .select('*, programacao_out(*)')
        .order('created_at', { ascending: false })

    if (error) {
        // Fallback: try without join
        console.warn('fetchOutboundItems join error, trying simple query:', error)
        const { data: simple, error: err2 } = await supabase
            .from('outbound_items')
            .select('*')
            .order('created_at', { ascending: false })

        if (err2) {
            logSupabaseError('fetchOutboundItems error', err2)
            return []
        }
        return (simple ?? []).map((r: Record<string, unknown>, i: number) => mapOutboundRow(r, i))
    }

    return (data ?? []).map((r: Record<string, unknown>, i: number) => {
        const prog = (r.programacao_out ?? {}) as Record<string, unknown>
        return mapOutboundRow(r, i, prog)
    })
}

function mapOutboundRow(r: Record<string, unknown>, i: number, prog?: Record<string, unknown>): OutboundRecord {
    return {
        id: String(r.id),
        createdAt: String(r.created_at ?? ''),
        numero: i + 1,
        numeroTransporte: String(r.num_transporte ?? r.transporte ?? prog?.transporte ?? ''),
        prioridade: String(r.prioridade ?? ''),
        transportadora: String(r.transportadora ?? prog?.transportadora ?? ''),
        veiculo: String(r.veiculo ?? prog?.veiculo ?? ''),
        dataProg: String(r.data_prog ?? prog?.data_programada ?? ''),
        horarioProgramado: String(r.horario_programado ?? ''),
        cliente: String(r.cliente ?? prog?.cliente ?? ''),
        cidade: String(r.cidade ?? ''),
        produto: String(r.produto ?? prog?.produto ?? ''),
        volumeM3: Number(r.volume_m3 ?? prog?.volume ?? 0),
        placa: String(r.placa ?? ''),
        doca: String(r.doca ?? ''),
        chegadaPAF: String(r.chegada_paf ?? ''),
        conferente1: String(r.conferente1 ?? ''),
        horaInicio1: String(r.hora_inicial ?? r.hora_inicio1 ?? ''),
        horaFim1: String(r.hora_final ?? r.hora_fim1 ?? ''),
        tempoGasto1: Number(r.tempo_gasto) > 0 ? Number(r.tempo_gasto) : calcTempoMinutes(String(r.hora_inicial ?? r.hora_inicio1 ?? ''), String(r.hora_final ?? r.hora_fim1 ?? '')),
        conferente2: String(r.conferente2 ?? ''),
        horaInicio2: String(r.hora_inicio2 ?? ''),
        horaFim2: String(r.hora_fim2 ?? ''),
        tempoGasto2: Number(r.tempo_gasto2 ?? 0),
        sla: Number(r.sla ?? 0),
        statusSLA: (() => {
            const s = String(r.status_sla ?? '').toLowerCase();
            if (s.includes('dentro')) return SLAStatus.DENTRO;
            if (s.includes('fora')) return SLAStatus.FORA;
            return SLAStatus.PENDENTE;
        })(),
        statusChegadaPAF: String(r.status_chegada_paf ?? ''),
        observacao: String(r.observacao ?? ''),
        status: String(r.status ?? ''),
        ocorrencias: String(r.ocorrencia_texto ?? ''),
        idn: String(r.idn ?? prog?.id ?? ''),
        filtroData: String(r.filtro_datas ?? ''),

        ocorrenciaSeparacao: String(r.ocorrencia_separacao ?? ''),
        statusOcorrencias: String(r.status_ocorrencias ?? ''),
    }
}

/* ──────────────────────────────────────────
   Base Produtos (CRUD)
   ────────────────────────────────────────── */

export async function fetchProducts(): Promise<Product[]> {
    const { data, error } = await supabase
        .from('base_produtos')
        .select('*')
        .order('codigo')

    if (error) {
        logSupabaseError('fetchProducts error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => mapProductRow(r))
}

function mapProductRow(r: Record<string, unknown>): Product {
    return {
        id: String(r.id),
        codigo: String(r.codigo ?? ''),
        descricao: String(r.descricao ?? ''),
        modelo: String(r.modelo ?? ''),
        tipo: String(r.tipo ?? ''),
    }
}

export async function saveProduct(item: Omit<Product, 'id'>) {
    const payload = {
        codigo: item.codigo,
        descricao: item.descricao,
        modelo: item.modelo,
        tipo: item.tipo,
    }
    const { data, error } = await supabase
        .from('base_produtos')
        .upsert(payload, { onConflict: 'codigo' })
        .select()

    if (error) {
        logSupabaseError('saveProduct error', error)
        throw error
    }
    return data
}

export async function saveProducts(items: Omit<Product, 'id'>[]) {
    // 1. Deduplicate items by 'codigo' to avoid "cannot affect row a second time" error
    const uniqueMap = new Map<string, Omit<Product, 'id'>>();
    items.forEach(item => {
        if (item.codigo && !uniqueMap.has(item.codigo)) {
            uniqueMap.set(item.codigo, item);
        }
    });

    const uniqueItems = Array.from(uniqueMap.values());

    const payload = uniqueItems.map(item => ({
        codigo: item.codigo,
        descricao: item.descricao,
        modelo: item.modelo,
        tipo: item.tipo,
    }))

    const { data, error } = await supabase
        .from('base_produtos')
        .upsert(payload, { onConflict: 'codigo', ignoreDuplicates: true })
        .select()

    if (error) {
        logSupabaseError('saveProducts error', error)
        throw error
    }
    return data
}



export async function updateProduct(id: string, item: Partial<Omit<Product, 'id'>>) {
    const payload: Record<string, unknown> = {}
    if (item.codigo !== undefined) payload.codigo = item.codigo
    if (item.descricao !== undefined) payload.descricao = item.descricao
    if (item.modelo !== undefined) payload.modelo = item.modelo
    if (item.tipo !== undefined) payload.tipo = item.tipo

    const { error } = await supabase
        .from('base_produtos')
        .update(payload)
        .eq('id', id)

    if (error) {
        logSupabaseError('updateProduct error', error)
        throw error
    }
}

export async function deleteProduct(id: string) {
    const { error } = await supabase
        .from('base_produtos')
        .delete()
        .eq('id', id)

    if (error) logSupabaseError('deleteProduct error', error)
}


/* ──────────────────────────────────────────
   Gestão de Pessoal
   ────────────────────────────────────────── */

export async function fetchPerformance(): Promise<PerformanceRecord[]> {
    const { data, error } = await supabase
        .from('desempenho')
        .select('*')
        .order('id', { ascending: false })

    if (error) {
        logSupabaseError('fetchPerformance error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => {
        const compromete = Number(r.compromete ?? 0);
        const trab_equip = Number(r.trabl_equipe ?? 0);
        const qualid_trabal = Number(r.qualid_trabal ?? 0);
        const produtividade = Number(r.produtividade ?? 0);
        const iniciativa = Number(r.iniciativa ?? 0);
        const pontualidade = Number(r.pontualidade ?? 0);

        // Calculation of scoreTotal: sum / 6
        const scoreTotal = (compromete + trab_equip + qualid_trabal + produtividade + iniciativa + pontualidade) / 6;

        return {
            id: String(r.id),
            colaborador: String(r.colaborador ?? r.nome ?? r.Nome ?? ''),
            cargo: String(r.cargo ?? ''),
            compromete,
            trab_equip,
            qualid_trabal,
            produtividade,
            iniciativa,
            pontualidade,
            scoreTotal,
            data: String(r.data ?? r.data_avaliacao ?? ''),
        };
    })
}

export async function fetchAttendance(): Promise<AttendanceRecord[]> {
    const { data, error } = await supabase
        .from('lista_presenca')
        .select('*')
        .order('id', { ascending: false })

    if (error) {
        logSupabaseError('fetchAttendance error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        data: String(r.data ?? r.created_at ?? ''),
        colaborador: String(r.colaborador ?? r.nome ?? ''),
        presenca: Number(r.presenca ?? 0),
        falta: Number(r.falta ?? 0),
        atraso: Number(r.atraso ?? 0),
        saida_ant: Number(r.saida_ant ?? 0),
        falta_just: Number(r.falta_just ?? 0),
        atestado: Number(r.atestado ?? 0),
        ferias: Number(r.ferias ?? 0),
        data_fim: r.data_fim ? String(r.data_fim) : undefined,
    }))
}

export async function fetchWarnings(): Promise<WarningRecord[]> {
    const { data, error } = await supabase
        .from('advertencia')
        .select('*')
        .order('id', { ascending: false })

    if (error) {
        logSupabaseError('fetchWarnings error', error)
        return []
    }
    return (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        data: String(r.data ?? r.created_at ?? ''),
        colaborador: String(r.colaborador ?? r.colaborador_nome ?? ''),
        descricao: String(r.descricao ?? ''),
        status: String(r.status ?? ''),
    }))
}


export function generateAlerts(
    inbound: InboundRecord[],
    outbound: OutboundRecord[],
    schedulesIN?: import('@/types/logistics').ScheduleIN[],
    schedulesOUT?: import('@/types/logistics').ScheduleOUT[],
): Alert[] {
    const alerts: Alert[] = []
    const now = new Date().toISOString()
    const hoje = getTodayLocal() // Use local date helper


    // Helper: normalize date to YYYY-MM-DD (LOCAL)
    const toISO = (val: string) => {
        if (!val) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;

        const d = new Date(val);
        if (isNaN(d.getTime())) {
            if (val.includes('/')) {
                const parts = val.split('/');
                if (parts.length === 3) {
                    const [dd, mm, yyyy] = parts;
                    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
                }
            }
            return val;
        }

        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    // Filter inbound/outbound to today only
    const inboundHoje = inbound.filter(r => toISO(r.dataProg || r.createdAt || '') === hoje)
    const outboundHoje = outbound.filter(r => toISO(r.dataProg || r.createdAt || '') === hoje)

    // ── 1. Containers: Programados (schedulesIN já filtrado por hoje) vs Conferidos ──
    const progIN = (schedulesIN ?? []).length
    // Conferido = tem horaFim preenchido
    const conferidos = inboundHoje.filter(r => r.horaFim && r.horaFim.trim() !== '').length

    alerts.push({
        id: 'alert-containers',
        type: 'info',
        message: `📦 ${String(progIN).padStart(2, '0')} Container(s) Programado(s) – ${String(conferidos).padStart(2, '0')} Conferido(s)`,
        timestamp: now,
    })

    // ── 2. DTs: Programados (schedulesOUT já filtrado por hoje) vs Expedidos ──
    const progOUT = (schedulesOUT ?? []).length
    const expedidos = outboundHoje.filter(r => r.status.toLowerCase() === 'expedido').length

    alerts.push({
        id: 'alert-dts',
        type: 'info',
        message: `🚛 ${String(progOUT).padStart(2, '0')} DT(s) Programado(s) – ${String(expedidos).padStart(2, '0')} Expedido(s)`,
        timestamp: now,
    })

    // ── 3. Avarias — usa totalAvarias de hoje ──
    const totalAvarias = inboundHoje.reduce((sum, r) => sum + (Number(r.totalAvarias) || 0), 0)
    alerts.push({
        id: 'alert-avarias',
        type: 'avarias' as Alert['type'],
        message: `⚠️ ${String(totalAvarias).padStart(2, '0')} Avaria(s) Registrada(s)`,
        timestamp: now,
    })

    // ── 3.1. Produtos Não Cadastrados ──
    const hasNaoCadastrado = inbound.some(r => /c[óo]d\.? n[ãa]o cadastrado/i.test(r.descricao || ''))
    if (hasNaoCadastrado) {
        alerts.push({
            id: 'alert-nao-cadastrado',
            type: 'critical',
            message: `⚠️ PRODUTO IDENTIFICADO NÃO SALVO NO SISTEMA, VERIFICAR!`,
            timestamp: now,
        })
    }

    // ── 4. SLA Recebimento — Regra: Dentro / (Dentro + Fora) ──
    const validSLAItems = inboundHoje.filter(r => {
        const s = (r.statusSLA || '').toLowerCase()
        return s.includes('dentro') || s.includes('fora')
    })
    const withinSLA = validSLAItems.filter(r => (r.statusSLA || '').toLowerCase().includes('dentro')).length

    const slaPct = validSLAItems.length > 0
        ? Math.round((withinSLA / validSLAItems.length) * 100)
        : null

    alerts.push({
        id: 'alert-sla',
        type: 'info',
        message: slaPct !== null
            ? `⏱️ SLA Recebimento: ${slaPct}%`
            : '⏱️ SLA Recebimento: Aguardando dados',
        timestamp: now,
    })



    return alerts
}

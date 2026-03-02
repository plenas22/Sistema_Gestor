import {
    InboundRecord,
    OutboundRecord,
    ScheduleIN,
    ScheduleOUT,
    Alert,
    SLAStatus,
    DockStatus,
    ScheduleStatus,
    ChartDataPoint,
} from '@/types/logistics';

// ==========================================
// Mock Inbound Data (Recebimento)
// ==========================================

export const mockInboundData: InboundRecord[] = [
    {
        id: '1', numero: 1, origem: 'CHINA', idContainer: 'CNTR-20250101', numeroNF: 'NF-001',
        codProduto: 'TV55', descricao: 'TV LED 55" 4K', tipo: 'TV', modelo: 'L55C735',
        dataProg: '2026-02-14', horarioProgramado: '08:00', observacao: '', volumeM3: 45.2,
        qtyPecas: 320, doca: 'D01', chegadaPAF: '07:45', horaInicio: '08:10', horaFim: '10:30',
        tempoGasto: 140, sla: 140, avarias: 2, molhadura: 0, avInicio: 1, avMeio: 1, avFinal: 0,
        fastlog: 0, conferente: 'Carlos Silva', statusSLA: SLAStatus.DENTRO,
        statusChegadaPAF: 'No Prazo', obs: '', statusDoca: DockStatus.LIVRE, totalAvarias: 2,
    },
    {
        id: '2', numero: 2, origem: 'VIETNAM', idContainer: 'CNTR-20250102', numeroNF: 'NF-002',
        codProduto: 'AC12', descricao: 'Ar Condicionado Split 12000 BTU', tipo: 'AC', modelo: 'TAC-12',
        dataProg: '2026-02-14', horarioProgramado: '09:00', observacao: 'Urgente', volumeM3: 38.7,
        qtyPecas: 150, doca: 'D02', chegadaPAF: '08:55', horaInicio: '09:15', horaFim: '12:45',
        tempoGasto: 210, sla: 210, avarias: 5, molhadura: 1, avInicio: 2, avMeio: 2, avFinal: 1,
        fastlog: 1, conferente: 'Maria Santos', statusSLA: SLAStatus.FORA,
        statusChegadaPAF: 'No Prazo', obs: 'Container com avarias significativas', statusDoca: DockStatus.OCUPADA, totalAvarias: 6,
    },
    {
        id: '3', numero: 3, origem: 'CHINA', idContainer: 'CNTR-20250103', numeroNF: 'NF-003',
        codProduto: 'TV32', descricao: 'TV LED 32" HD', tipo: 'TV', modelo: 'L32S5400',
        dataProg: '2026-02-14', horarioProgramado: '10:00', observacao: '', volumeM3: 28.3,
        qtyPecas: 500, doca: 'D03', chegadaPAF: '10:20', horaInicio: '10:35', horaFim: '12:15',
        tempoGasto: 100, sla: 100, avarias: 0, molhadura: 0, avInicio: 0, avMeio: 0, avFinal: 0,
        fastlog: 0, conferente: 'João Oliveira', statusSLA: SLAStatus.DENTRO,
        statusChegadaPAF: 'Atrasado', obs: '', statusDoca: DockStatus.LIVRE, totalAvarias: 0,
    },
    {
        id: '4', numero: 4, origem: 'TAIWAN', idContainer: 'CNTR-20250104', numeroNF: 'NF-004',
        codProduto: 'TV65', descricao: 'TV LED 65" 4K', tipo: 'TV', modelo: 'L65C735',
        dataProg: '2026-02-13', horarioProgramado: '14:00', observacao: '', volumeM3: 52.1,
        qtyPecas: 200, doca: '', chegadaPAF: '', horaInicio: '', horaFim: '',
        tempoGasto: 0, sla: 0, avarias: 0, molhadura: 0, avInicio: 0, avMeio: 0, avFinal: 0,
        fastlog: 0, conferente: '', statusSLA: SLAStatus.PENDENTE,
        statusChegadaPAF: 'Pendente', obs: '', statusDoca: DockStatus.LIVRE, totalAvarias: 0,
    },
    {
        id: '5', numero: 5, origem: 'CHINA', idContainer: 'CNTR-20250105', numeroNF: 'NF-005',
        codProduto: 'MW30', descricao: 'Micro-ondas 30L', tipo: 'MW', modelo: 'PM30L',
        dataProg: '2026-02-13', horarioProgramado: '07:00', observacao: '', volumeM3: 22.0,
        qtyPecas: 400, doca: 'D01', chegadaPAF: '06:50', horaInicio: '07:05', horaFim: '09:00',
        tempoGasto: 115, sla: 115, avarias: 1, molhadura: 0, avInicio: 0, avMeio: 1, avFinal: 0,
        fastlog: 0, conferente: 'Carlos Silva', statusSLA: SLAStatus.DENTRO,
        statusChegadaPAF: 'No Prazo', obs: '', statusDoca: DockStatus.LIVRE, totalAvarias: 1,
    },
];

// ==========================================
// Mock Outbound Data (Expedição)
// ==========================================

export const mockOutboundData: OutboundRecord[] = [
    {
        id: '1', numero: 1, numeroTransporte: 'DT-2025-001', transportadora: 'Transp. Rápida',
        veiculo: 'Carreta', dataProg: '2026-02-14', horarioProgramado: '08:00',
        cliente: 'Magazine Luiza', cidade: 'São Paulo', produto: 'TV LED 55"', volumeM3: 35.0,
        placa: 'ABC-1234', doca: 'D05', chegadaPAF: '07:50', conferente1: 'Pedro Lima',
        horaInicio1: '08:10', horaFim1: '10:00', tempoGasto1: 110, conferente2: 'Ana Costa',
        horaInicio2: '10:10', horaFim2: '11:30', tempoGasto2: 80, sla: 190,
        statusSLA: SLAStatus.FORA, statusChegadaPAF: 'No Prazo', observacao: '', idn: 'IDN-001',
        prioridade: 'Normal', status: 'expedido', ocorrencias: '', filtroData: '', ocorrenciaSeparacao: '', statusOcorrencias: '',
    },
    {
        id: '2', numero: 2, numeroTransporte: 'DT-2025-002', transportadora: 'Logística Express',
        veiculo: 'Truck', dataProg: '2026-02-14', horarioProgramado: '09:00',
        cliente: 'Casas Bahia', cidade: 'Rio de Janeiro', produto: 'AC Split 12000', volumeM3: 22.5,
        placa: 'DEF-5678', doca: 'D06', chegadaPAF: '09:10', conferente1: 'Ricardo Souza',
        horaInicio1: '09:20', horaFim1: '10:40', tempoGasto1: 80, conferente2: '',
        horaInicio2: '', horaFim2: '', tempoGasto2: 0, sla: 80,
        statusSLA: SLAStatus.DENTRO, statusChegadaPAF: 'Atrasado', observacao: '', idn: 'IDN-002',
        prioridade: 'Urgente', status: 'expedido', ocorrencias: '', filtroData: '', ocorrenciaSeparacao: '', statusOcorrencias: '',
    },
    {
        id: '3', numero: 3, numeroTransporte: 'DT-2025-003', transportadora: 'JBS Logística',
        veiculo: 'BI-TREM', dataProg: '2026-02-14', horarioProgramado: '10:00',
        cliente: 'Americanas', cidade: 'Belo Horizonte', produto: 'TV LED 43"', volumeM3: 48.0,
        placa: 'GHI-9012', doca: 'D07', chegadaPAF: '09:55', conferente1: 'Fernando Alves',
        horaInicio1: '10:05', horaFim1: '12:30', tempoGasto1: 145, conferente2: 'Juliana Santos',
        horaInicio2: '12:40', horaFim2: '14:00', tempoGasto2: 80, sla: 225,
        statusSLA: SLAStatus.FORA, statusChegadaPAF: 'No Prazo', observacao: 'Carga fracionada', idn: 'IDN-003',
        prioridade: 'Normal', status: 'em_conferencia', ocorrencias: '', filtroData: '', ocorrenciaSeparacao: '', statusOcorrencias: '',
    },
    {
        id: '4', numero: 4, numeroTransporte: 'DT-2025-004', transportadora: 'TransSul',
        veiculo: '808', dataProg: '2026-02-14', horarioProgramado: '11:00',
        cliente: 'Ponto Frio', cidade: 'Curitiba', produto: 'Micro-ondas 30L', volumeM3: 15.0,
        placa: '', doca: '', chegadaPAF: '', conferente1: '',
        horaInicio1: '', horaFim1: '', tempoGasto1: 0, conferente2: '',
        horaInicio2: '', horaFim2: '', tempoGasto2: 0, sla: 0,
        statusSLA: SLAStatus.PENDENTE, statusChegadaPAF: 'Pendente', observacao: '', idn: 'IDN-004',
        prioridade: 'Normal', status: 'aguardando', ocorrencias: '', filtroData: '', ocorrenciaSeparacao: '', statusOcorrencias: '',
    },
    {
        id: '5', numero: 5, numeroTransporte: 'DT-2025-005', transportadora: 'RETIRA-FOR',
        veiculo: 'RETIRA-FOR', dataProg: '2026-02-13', horarioProgramado: '14:00',
        cliente: 'Via Varejo', cidade: 'Fortaleza', produto: 'TV LED 65"', volumeM3: 30.0,
        placa: 'JKL-3456', doca: 'D08', chegadaPAF: '14:05', conferente1: 'Bruno Mendes',
        horaInicio1: '14:10', horaFim1: '15:30', tempoGasto1: 80, conferente2: '',
        horaInicio2: '', horaFim2: '', tempoGasto2: 0, sla: 80,
        statusSLA: SLAStatus.DENTRO, statusChegadaPAF: 'No Prazo', observacao: '', idn: 'IDN-005',
        prioridade: 'Normal', status: 'expedido', ocorrencias: '', filtroData: '', ocorrenciaSeparacao: '', statusOcorrencias: '',
    },
];

// ==========================================
// Mock Schedule Data (Programação)
// ==========================================

export const mockSchedulesIN: ScheduleIN[] = [
    { id: '1', dataProgramada: '2026-02-15', container: 'CNTR-20250110', status: ScheduleStatus.PROGRAMADO },
    { id: '2', dataProgramada: '2026-02-15', container: 'CNTR-20250111', status: ScheduleStatus.PROGRAMADO },
    { id: '3', dataProgramada: '2026-02-16', container: 'CNTR-20250112', status: ScheduleStatus.PROGRAMADO },
    { id: '4', dataProgramada: '2026-02-16', container: 'CNTR-20250113', status: ScheduleStatus.CANCELADO },
];

export const mockSchedulesOUT: ScheduleOUT[] = [
    { id: '1', dataProgramada: '2026-02-15', transporte: 'DT-2025-010', prioridade: 'Alta', veiculo: 'Carreta', cliente: 'Magazine Luiza', produto: 'TV LED 55"', volume: 35, status: ScheduleStatus.PROGRAMADO },
    { id: '2', dataProgramada: '2026-02-15', transporte: 'DT-2025-011', prioridade: 'Média', veiculo: 'Truck', cliente: 'Casas Bahia', produto: 'AC Split 12000', volume: 22.5, status: ScheduleStatus.PROGRAMADO },
    { id: '3', dataProgramada: '2026-02-16', transporte: 'DT-2025-012', prioridade: 'Baixa', veiculo: 'BI-TREM', cliente: 'Americanas', produto: 'TV LED 43"', volume: 48, status: ScheduleStatus.PROGRAMADO },
];

// ==========================================
// Mock Alerts
// ==========================================

export const mockAlerts: Alert[] = [
    { id: '1', type: 'critical', message: '⚠️ AVARIA CRÍTICA: Container CNTR-20250102 — 6 avarias identificadas', timestamp: '2026-02-14T09:30:00' },
    { id: '2', type: 'warning', message: '📊 SLA Recebimento: 66.7% dentro do prazo (meta: 85%)', timestamp: '2026-02-14T09:00:00' },
    { id: '3', type: 'info', message: '📦 Volume IN hoje: 1.170 peças | Volume OUT hoje: 125.5 m³', timestamp: '2026-02-14T08:00:00' },
    { id: '4', type: 'warning', message: '🚛 3 veículos aguardando designação de doca na Expedição', timestamp: '2026-02-14T10:00:00' },
];

// ==========================================
// Mock Chart Data (Last 7 Days)
// ==========================================

export const mockEvolution7Days: ChartDataPoint[] = [
    { name: '08/02', recebimento: 8, expedicao: 5 },
    { name: '09/02', recebimento: 12, expedicao: 9 },
    { name: '10/02', recebimento: 6, expedicao: 7 },
    { name: '11/02', recebimento: 15, expedicao: 11 },
    { name: '12/02', recebimento: 10, expedicao: 8 },
    { name: '13/02', recebimento: 14, expedicao: 12 },
    { name: '14/02', recebimento: 5, expedicao: 4 },
];

// ==========================================
// Mock Conferentes List (for modals)
// ==========================================

export const conferentesList = [
    'Carlos Silva',
    'Maria Santos',
    'João Oliveira',
    'Pedro Lima',
    'Ana Costa',
    'Ricardo Souza',
    'Fernando Alves',
    'Juliana Santos',
    'Bruno Mendes',
    'Patrícia Ferreira',
];

// ==========================================
// Mock Veículos List (for modals)
// ==========================================

export const veiculosList = [
    'Truck',
    'Carreta',
    '808',
    'BI-TREM',
    'RETIRA-FOR',
    'CIF',
    'Fracionado',
];

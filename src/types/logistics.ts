// ==========================================
// TCL SEMP - Logistics Management Types
// ==========================================

// ---- Enums ----

export enum SLAStatus {
  DENTRO = 'Dentro do Prazo',
  FORA = 'Fora do Prazo',
  PENDENTE = 'Pendente',
}


export enum DockStatus {
  LIVRE = 'Livre',
  OCUPADA = 'Ocupada',
  MANUTENCAO = 'Manutenção',
}

export enum ScheduleStatus {
  PROGRAMADO = 'Programado',
  CANCELADO = 'Cancelado',
}

// ---- Inbound Record (Recebimento) ----

export interface InboundRecord {
  id: string;
  createdAt?: string;
  numero: number;
  origem: string;
  idContainer: string;
  numeroNF: string;
  codProduto: string;
  descricao: string;
  tipo: string;
  modelo: string;
  dataProg: string;
  horarioProgramado: string;
  observacao: string; // "OBS." header in Image 01 (maps to Supabase 'obs')
  volumeM3: number;
  qtyPecas: number;
  doca: string;
  chegadaPAF: string;
  horaInicio: string;
  horaFim: string;
  tempoGasto: number;       // minutes
  sla: number;              // minutes
  avarias: number;
  molhadura: number;
  avInicio: number;
  avMeio: number;
  avFinal: number;
  fastlog: number;
  conferente: string;
  statusSLA: SLAStatus;
  statusChegadaPAF: string;
  obs: string;             // "OBS" header (maps to Supabase 'observacao')
  statusDoca: DockStatus;
  totalAvarias: number;
}

// ---- Outbound Record (Expedição) ----

export interface OutboundRecord {
  id: string;
  createdAt?: string;
  numero: number;
  numeroTransporte: string;   // DT
  prioridade: string;
  transportadora: string;
  veiculo: string;
  dataProg: string;
  horarioProgramado: string;
  cliente: string;
  cidade: string;
  produto: string;
  volumeM3: number;
  placa: string;
  doca: string;
  chegadaPAF: string;
  conferente1: string;
  horaInicio1: string;
  horaFim1: string;
  tempoGasto1: number;
  conferente2: string;
  horaInicio2: string;
  horaFim2: string;
  tempoGasto2: number;
  sla: number;
  statusSLA: SLAStatus;
  statusChegadaPAF: string;
  observacao: string;         // Maps to 'observacao' in Supabase, header 'OBS.'
  status: string;
  ocorrencias: string;        // Maps to 'ocorrencia_texto' in Supabase, header 'OCORRÊNCIAS'
  idn: string;
  filtroData: string;
  ocorrenciaSeparacao: string;
  statusOcorrencias: string;
}

// ---- Schedule (Programação) ----

export interface ScheduleIN {
  id: string;
  dataProgramada: string;
  container: string;
  status: ScheduleStatus;
}

export interface ScheduleOUT {
  id: string;
  dataProgramada: string;
  transporte: string;
  prioridade: string;
  veiculo: string;
  cliente: string;
  produto: string;
  volume: number;
  status: ScheduleStatus;
}

// ---- Alert ----

export interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'avarias';
  message: string;
  timestamp: string;
}

// ---- KPI ----

export interface KPI {
  label: string;
  value: number | string;
  icon: string;
  color: string;
  trend?: 'up' | 'down' | 'neutral';
  suffix?: string;
}

// ---- Product (Base de Dados) ----

export interface Product {
  id: string;
  codigo: string;
  descricao: string;
  modelo: string;
  tipo: string;
}

export interface Colaborador {
  id: string;
  nome: string;
  cargo: string;
  iniciais: string;
}

// ---- Staff Management (Gestão de Pessoal) ----

export interface PerformanceRecord {
  id: string;
  colaborador: string;
  cargo?: string;
  compromete: number;
  trab_equip: number;
  qualid_trabal: number;
  produtividade: number;
  iniciativa: number;
  pontualidade: number;
  scoreTotal: number;
  data: string;
}

export interface AttendanceRecord {
  id: string;
  data: string;
  colaborador: string;
  presenca: number;
  falta: number;
  atraso: number;
  saida_ant: number;
  falta_just: number;
  atestado: number;
  ferias: number;
  data_fim?: string;
}

export interface WarningRecord {
  id: string;
  data: string;
  colaborador: string;
  descricao: string;
  status: string;
}

// Deprecated in favor of Product
export type ProductLookup = Product;


// ---- Dashboard Chart Data ----

export interface ChartDataPoint {
  name: string;
  recebimento?: number;
  expedicao?: number;
  avarias?: number;
  molhadura?: number;
  fastlog?: number;
  [key: string]: string | number | undefined;
}

// ---- App State ----

export interface AppState {
  inboundData: InboundRecord[];
  outboundData: OutboundRecord[];
  schedulesIN: ScheduleIN[];
  schedulesOUT: ScheduleOUT[];
  alerts: Alert[];
  produtos: Product[];
  colaboradores: Colaborador[];
  performanceData: PerformanceRecord[];
  attendanceData: AttendanceRecord[];
  warningData: WarningRecord[];
  isLoading: boolean;
  isSplashVisible: boolean;
  lastRefresh: Date | null;
}


export type AppAction =
  | { type: 'SET_INBOUND'; payload: InboundRecord[] }
  | { type: 'SET_OUTBOUND'; payload: OutboundRecord[] }
  | { type: 'SET_SCHEDULES_IN'; payload: ScheduleIN[] }
  | { type: 'SET_SCHEDULES_OUT'; payload: ScheduleOUT[] }
  | { type: 'SET_ALERTS'; payload: Alert[] }
  | { type: 'SET_PRODUTOS'; payload: Product[] }
  | { type: 'SET_COLABORADORES'; payload: Colaborador[] }
  | { type: 'SET_PERFORMANCE'; payload: PerformanceRecord[] }
  | { type: 'SET_ATTENDANCE'; payload: AttendanceRecord[] }
  | { type: 'SET_WARNINGS'; payload: WarningRecord[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'HIDE_SPLASH' }
  | {
    type: 'REFRESH_ALL'; payload: {
      inbound: InboundRecord[];
      outbound: OutboundRecord[];
      schedulesIN: ScheduleIN[];
      schedulesOUT: ScheduleOUT[];
      produtos: Product[];
      colaboradores: Colaborador[];
      performance: PerformanceRecord[];
      attendance: AttendanceRecord[];
      warnings: WarningRecord[];
      alerts: Alert[]
    }
  };


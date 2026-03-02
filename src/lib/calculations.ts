import { InboundRecord, OutboundRecord, ProductLookup } from '@/types/logistics';

// ==========================================
// SLA Calculation (Dock Time)
// ==========================================

/**
 * Calculate SLA in minutes from start and end time strings (HH:MM).
 * Handles 24h cycle (e.g. 23:00 -> 01:00 = 120 min).
 */
export function calculateSLA(horaInicio: string, horaFim: string): number {
    if (!horaInicio || !horaFim) return 0;

    const [h1, m1] = horaInicio.split(':').map(Number);
    const [h2, m2] = horaFim.split(':').map(Number);

    let startMinutes = h1 * 60 + m1;
    let endMinutes = h2 * 60 + m2;

    // Handle 24h cycle crossover
    if (endMinutes < startMinutes) {
        endMinutes += 24 * 60;
    }

    return endMinutes - startMinutes;
}

/**
 * Get SLA status based on minutes (threshold: 180 min / 3 hours)
 */
export function getSLAStatus(minutes: number): 'Dentro do Prazo' | 'Fora do Prazo' | 'Pendente' {
    if (minutes <= 0) return 'Pendente';
    if (minutes <= 180) return 'Dentro do Prazo';
    return 'Fora do Prazo';
}


/**
 * Format minutes into HH:MM (PT-BR)
 */
export function formatDurationHM(mins: number | null | undefined): string {
    if (mins === null || mins === undefined || mins <= 0) return '00:00';
    const h = Math.floor(mins / 60);
    const m = Math.floor(mins % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Format time string (HH:MM:SS) to HH:MM
 */
export function formatTimeHM(timeStr: string | null | undefined): string {
    if (!timeStr) return '—';
    // If it's HH:MM:SS, take first 5 chars
    if (timeStr.includes(':')) {
        const parts = timeStr.split(':');
        if (parts.length >= 2) {
            return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
        }
    }
    return timeStr;
}

/**
 * Format ISO date string into DD/MM/AAAA (PT-BR)
 */
export function formatDateBR(dateStr: string): string {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return dateStr;
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    } catch (e) {
        return dateStr;
    }
}

/**
 * Format quantity with thousands separator (PT-BR)
 */
export function formatQuantityBR(val: number | string | null | undefined): string {
    if (val === null || val === undefined || val === '') return '—';
    const num = Number(val);
    if (isNaN(num)) return String(val);
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num);
}

/**
 * Format volume with decimal separator (PT-BR) | NO thousands separator
 * Integers in DB are milli-units (e.g. 1602 -> 1,602)
 * Always shows 3 decimals as requested (e.g., 1,700 or 6,500)
 */
export function formatVolumeBR(val: number | string | null | undefined): string {
    if (val === null || val === undefined || val === '') return '—';
    const num = Number(val);
    if (isNaN(num)) return String(val);

    const scaledNum = num / 1000;

    return new Intl.NumberFormat('pt-BR', {
        useGrouping: false,
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(scaledNum);
}

/**
 * Parse volume (handles both dot and comma as decimal)
 * SMART LOGIC: 
 * - If input has comma/dot, we treat it as a decimal and multiply by 1000.
 * - If input is a pure integer, we treat it as already being milli-units (no scaling).
 */
export function parseVolumeBR(val: string | number): number {
    if (val === null || val === undefined) return 0;
    const s = String(val).trim();
    if (!s) return 0;

    const hasDecimalSeparator = s.includes(',') || s.includes('.');
    const clean = s.replace(',', '.');
    const num = parseFloat(clean);

    if (isNaN(num)) return 0;

    return hasDecimalSeparator ? Math.round(num * 1000) : Math.round(num);
}


/**
 * Check if a value is "DAT" (case-insensitive)
 */
export function isDATValue(val: string | null | undefined): boolean {
    if (!val) return false;
    return val.trim().toUpperCase() === 'DAT';
}

/**
 * Check if an inbound record is a "DAT" entry based on NF or Product Code
 */
export function isDAT(record: InboundRecord | Partial<InboundRecord>): boolean {
    return isDATValue(record.numeroNF) || isDATValue(record.codProduto);
}


/**
 * Parse quantity (handles dots as thousands separator)
 */
export function parseQuantityBR(val: string): number {
    if (!val) return 0;
    const clean = val.replace(/\./g, '').replace(',', '.');
    const num = Math.floor(parseFloat(clean));
    return isNaN(num) ? 0 : num;
}





// ==========================================
// Row Warning Validation (Aggressive)
// ==========================================

/**
 * Check if an inbound record has critical empty fields that warrant a warning highlight.
 */
export function isInboundRowWarning(record: InboundRecord): boolean {
    return (
        !record.qtyPecas ||
        record.qtyPecas === 0 ||
        !record.volumeM3 ||
        record.volumeM3 === 0 ||
        !record.doca ||
        record.doca.trim() === '' ||
        !record.conferente ||
        record.conferente.trim() === '' ||
        !record.horaInicio ||
        record.horaInicio.trim() === '' ||
        !record.horaFim ||
        record.horaFim.trim() === '' ||
        !record.codProduto ||
        record.codProduto.trim() === '' ||
        /c[óo]d\.? n[ãa]o cadastrado/i.test(record.descricao || '')
    );
}

/**
 * Check if an outbound record has critical empty fields that warrant a warning highlight.
 * Conditions: conferente1, conferente2, doca, horaInicio1, horaFim1 empty
 */
export function isOutboundRowWarning(record: OutboundRecord): boolean {
    return (
        !record.conferente1 ||
        record.conferente1.trim() === '' ||
        !record.conferente2 ||
        record.conferente2.trim() === '' ||
        !record.doca ||
        record.doca.trim() === '' ||
        !record.horaInicio1 ||
        record.horaInicio1.trim() === '' ||
        !record.horaFim1 ||
        record.horaFim1.trim() === '' ||
        !record.produto ||
        record.produto.trim() === ''
    );
}

// ==========================================
// Product Lookup (PROCV simulation)
// ==========================================

const productDatabase: ProductLookup[] = [
    { id: '1', codigo: 'TV32', descricao: 'TV LED 32" HD', modelo: 'L32S5400', tipo: 'TV' },
    { id: '2', codigo: 'TV43', descricao: 'TV LED 43" FHD', modelo: 'L43S5400', tipo: 'TV' },
    { id: '3', codigo: 'TV50', descricao: 'TV LED 50" 4K', modelo: 'L50C635', tipo: 'TV' },
    { id: '4', codigo: 'TV55', descricao: 'TV LED 55" 4K', modelo: 'L55C735', tipo: 'TV' },
    { id: '5', codigo: 'TV65', descricao: 'TV LED 65" 4K', modelo: 'L65C735', tipo: 'TV' },
    { id: '6', codigo: 'AC09', descricao: 'Ar Condicionado Split 9000 BTU', modelo: 'TAC-09', tipo: 'AC' },
    { id: '7', codigo: 'AC12', descricao: 'Ar Condicionado Split 12000 BTU', modelo: 'TAC-12', tipo: 'AC' },
    { id: '8', codigo: 'AC18', descricao: 'Ar Condicionado Split 18000 BTU', modelo: 'TAC-18', tipo: 'AC' },
    { id: '9', codigo: 'MW30', descricao: 'Micro-ondas 30L', modelo: 'PM30L', tipo: 'MW' },
    { id: '10', codigo: 'RF47', descricao: 'Refrigerador 472L Frost Free', modelo: 'RT47', tipo: 'REF' },
];

/**
 * Lookup product by code, returns description, model, type.
 */
export function lookupProduct(codigo: string): ProductLookup | null {
    return productDatabase.find(
        (p) => p.codigo.toLowerCase() === codigo.toLowerCase()
    ) || null;
}


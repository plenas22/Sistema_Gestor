import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/** Format date to DD/MM/YYYY */
export function formatDate(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

/** Format short date DD/MM */
export function formatShortDate(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
    });
}

/** Format time to HH:MM */
export function formatTime(time: string): string {
    if (!time) return '--:--';
    return time.substring(0, 5);
}

/** Format number with locale */
export function formatNumber(value: number): string {
    return value.toLocaleString('pt-BR');
}

/** Format minutes to HH:MM display */
export function formatMinutesToTime(minutes: number): string {
    if (!minutes || minutes <= 0) return '--:--';
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/** Generate a random ID */
export function generateId(): string {
    return Math.random().toString(36).substring(2, 11);
}
/** Get info about a specific day (weekend, holiday) */
export function getDayInfo(year: number, month: number, day: number): { type: 'weekend' | 'holiday' | 'weekday'; label?: string } {
    const date = new Date(year, month, day);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday

    // 1. Check for Holidays (Brazil 2025/2026)
    const holidays: Record<string, string> = {
        // Fixed dates
        '01-01': 'Ano Novo',
        '04-21': 'Tiradentes',
        '05-01': 'Dia do Trabalho',
        '09-07': 'Independência',
        '10-12': 'Nossa Sra. Aparecida',
        '11-02': 'Finados',
        '11-15': 'Proclamação da República',
        '11-20': 'Consciência Negra',
        '12-25': 'Natal',
    };

    // Movable dates (Calculated for 2025 and 2026)
    if (year === 2025) {
        holidays['03-03'] = 'Carnaval';
        holidays['03-04'] = 'Carnaval';
        holidays['04-18'] = 'Sexta-feira Santa';
        holidays['06-19'] = 'Corpus Christi';
    } else if (year === 2026) {
        holidays['02-16'] = 'Carnaval';
        holidays['02-17'] = 'Carnaval';
        holidays['04-03'] = 'Sexta-feira Santa';
        holidays['06-04'] = 'Corpus Christi';
    }

    const key = `${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (holidays[key]) {
        return { type: 'holiday', label: holidays[key] };
    }

    // 2. Check for Weekends
    if (dayOfWeek === 0 || dayOfWeek === 6) {
        return { type: 'weekend' };
    }

    return { type: 'weekday' };
}

/** Check if a date is in the future */
export function isFutureDate(year: number, month: number, day: number): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(year, month, day);
    return target > today;
}

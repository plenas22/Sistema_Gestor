import React from 'react';
import { cn } from '@/lib/utils';

interface Column<T> {
    key: string;
    label: string;
    width?: string;
    render?: (value: unknown, row: T) => React.ReactNode;
    className?: string;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    data: T[];
    onRowClick?: (row: T) => void;
    rowClassName?: (row: T) => string;
    headerClassName?: string;
    emptyMessage?: string;
    compact?: boolean;
    maxHeight?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function DataTable<T extends Record<string, any>>({
    columns,
    data,
    onRowClick,
    rowClassName,
    headerClassName = 'bg-slate-50',
    emptyMessage = 'Nenhum registro encontrado',
    compact = false,
    maxHeight,
}: DataTableProps<T>) {
    return (
        <div
            className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
            style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}
        >
            <table className="w-full text-left">
                <thead className={maxHeight ? 'sticky top-0 z-10' : undefined}>
                    <tr className={cn(headerClassName)}>
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                className={cn(
                                    'px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 whitespace-nowrap border-b border-slate-200',
                                    compact && 'px-2 py-2 text-[10px]',
                                    col.width && `w-[${col.width}]`,
                                    col.className
                                )}
                            >
                                {col.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.length === 0 ? (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="px-4 py-8 text-center text-sm text-slate-400"
                            >
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        data.map((row, index) => (
                            <tr
                                key={index}
                                onClick={() => onRowClick?.(row)}
                                className={cn(
                                    'border-b border-slate-100 last:border-0 transition-colors',
                                    onRowClick && 'cursor-pointer hover:bg-slate-50/80',
                                    rowClassName?.(row)
                                )}
                            >
                                {columns.map((col) => (
                                    <td
                                        key={col.key}
                                        className={cn(
                                            'px-3 py-2 text-sm text-slate-700 whitespace-nowrap',
                                            compact && 'px-2 py-1.5 text-xs'
                                        )}
                                    >
                                        {col.render
                                            ? col.render(row[col.key], row)
                                            : (row[col.key] as React.ReactNode) ?? '—'}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}


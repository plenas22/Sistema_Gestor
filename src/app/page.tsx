'use client';

import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import KpiCard from '@/components/ui/KpiCard';
import DataTable from '@/components/ui/DataTable';
import {
  Package,
  Truck,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { formatDateBR, formatDurationHM, formatTimeHM, formatQuantityBR, formatVolumeBR, isDAT } from '@/lib/calculations';
import { ScheduleIN, ScheduleOUT, InboundRecord, OutboundRecord, SLAStatus } from '@/types/logistics';

/* ── Helpers ── */
const CustomLabel = (props: { x?: number; y?: number; value?: number }) => {
  const { x, y, value } = props;
  if (x === undefined || y === undefined) return null;
  return (
    <text
      x={x}
      y={y - 12}
      fill="#334155"
      textAnchor="middle"
      fontSize={11}
      fontWeight="600"
    >
      {value}
    </text>
  );
};

// Calculate SLA in minutes between two "HH:mm" strings
function getDurationInMinutes(start: string, end: string): number {
  if (!start || !end) return 0;
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  const date1 = new Date(0, 0, 0, h1, m1);
  const date2 = new Date(0, 0, 0, h2, m2);
  let diff = (date2.getTime() - date1.getTime()) / 60000;
  if (diff < 0) diff += 24 * 60;
  return Math.round(diff);
}



export default function HomePage() {
  const { state } = useApp();
  const { schedulesIN, schedulesOUT, inboundData, outboundData } = state;

  // Current Date for filtering (Local YYYY-MM-DD)
  // Current Date for filtering (Local YYYY-MM-DD)
  // Current Date for filtering (Local YYYY-MM-DD)
  const today = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);



  /* ── KPI 1 & 2: Programação de HOJE (schedulesIN/OUT já filtrados por hoje na API) ── */
  const displayContainers = schedulesIN.length;
  const displayDts = schedulesOUT.length;

  /* ── KPI 3: SLA Recebimento — somente inbound_items de hoje ── */
  const inboundHoje = useMemo(() => {
    // Helper robusto para extrair apenas a data LOCAL (YYYY-MM-DD)
    const toLocalISO = (val: string) => {
      if (!val) return '';
      // Se for apenas YYYY-MM-DD, retorna direto (evita shift de fuso)
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;

      const d = new Date(val);
      if (isNaN(d.getTime())) {
        // Fallback DD/MM/YYYY
        if (val.includes('/')) {
          const parts = val.split('/');
          if (parts.length === 3) {
            const [dd, mm, yyyy] = parts;
            return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
          }
        }
        return val;
      }

      // Extrai componentes locais
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    return inboundData.filter(item => {
      const d = toLocalISO(item.dataProg || item.createdAt || '');
      return d === today && !isDAT(item);
    });
  }, [inboundData, today]);

  const slaStats = useMemo(() => {
    if (inboundHoje.length === 0) return { pct: 0, count: 0 };

    // Regra: Dentro do Prazo / (Dentro + Fora)
    const validItems = inboundHoje.filter(item => {
      const s = (item.statusSLA || '').toLowerCase();
      return s.includes('dentro') || s.includes('fora');
    });

    if (validItems.length === 0) return { pct: 0, count: 0 };

    const withinSLA = validItems.filter(item =>
      (item.statusSLA || '').toLowerCase().includes('dentro')
    ).length;

    return {
      pct: Math.round((withinSLA / validItems.length) * 100),
      count: validItems.length
    };
  }, [inboundHoje]);

  /* ── KPI 4: Avarias Diárias — usa total_avarias de inbound_items de hoje ── */
  const avariasHoje = useMemo(() => {
    return inboundHoje.reduce((sum, r) => sum + (Number(r.totalAvarias) || 0), 0);
  }, [inboundHoje]);

  /* ── Chart Data: Evolução In vs Out — usa inbound_items e outbound_items ── */
  const chartData = useMemo(() => {
    // Helper robusto para extrair apenas a data LOCAL (YYYY-MM-DD)
    const toLocalISO = (val: string) => {
      if (!val) return '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
      const d = new Date(val);
      if (isNaN(d.getTime())) return val;
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    // 1. Create a map for the last 7 days initialized to 0
    const daysMap = new Map<string, { name: string; recebimento: number; expedicao: number }>();
    const todayDate = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - i);

      const localKey = toLocalISO(d.toISOString());
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      daysMap.set(localKey, { name: label, recebimento: 0, expedicao: 0 });
    }

    // 2. Count Inbound from inbound_items (excluding DAT)
    inboundData.forEach(item => {
      if (isDAT(item)) return;
      const dateKey = toLocalISO(item.dataProg || item.createdAt || '');
      if (dateKey && daysMap.has(dateKey)) {
        daysMap.get(dateKey)!.recebimento += 1;
      }
    });

    // 3. Count Outbound from outbound_items
    outboundData.forEach(item => {
      const dateKey = toLocalISO(item.dataProg || item.createdAt || '');
      if (dateKey && daysMap.has(dateKey)) {
        daysMap.get(dateKey)!.expedicao += 1;
      }
    });

    return Array.from(daysMap.values());
  }, [inboundData, outboundData]);


  /* ── Recebimento table (Programação + Execução) — somente HOJE ── */
  const combinedInbound = useMemo(() => {
    return schedulesIN
      .filter(s => s.dataProgramada === today)
      .map(schedule => {
        const execution = inboundData.find(i => i.idContainer === schedule.container);
        return { ...schedule, execution };
      });
  }, [schedulesIN, inboundData, today]);

  const recebimentoColumns = [
    { key: 'container', label: 'ID Container' },
    {
      key: 'doca',
      label: 'Doca',
      render: (_: any, row: any) => row.execution?.doca || row.doca || '-',
    },

    {
      key: 'tempo',
      label: 'Tempo (descarga)',
      render: (_: any, row: any) => formatDurationHM(row.execution?.tempoGasto1 || row.execution?.tempoGasto),
    },
    {
      key: 'qtyPecas',
      label: 'Quantidade',
      render: (_: any, row: any) => formatQuantityBR(row.execution?.qtyPecas),
    },
    {
      key: 'volumeM3',
      label: 'Volume',
      render: (_: any, row: any) => formatVolumeBR(row.execution?.volumeM3 || row.volumeM3),
    },

    {
      key: 'status',

      label: 'Status',
      render: (_: any, row: any) => {
        const exec = row.execution;
        let label = row.status || 'Programado';
        let style = 'bg-orange-100 text-orange-700';
        if (exec?.horaInicio || exec?.horaFim) {
          label = 'Conferido'; style = 'bg-emerald-100 text-emerald-700';
        } else {

          const lower = label.toLowerCase();
          if (lower.includes('concluído') || lower.includes('finalizado') || lower.includes('conferido')) {
            style = 'bg-emerald-100 text-emerald-700';
          } else if (lower.includes('conferência') || lower.includes('andamento')) {
            style = 'bg-blue-100 text-blue-700';
          } else if (lower.includes('cancelado') || lower.includes('erro')) {
            style = 'bg-red-100 text-red-700';
          }
        }
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${style}`}>
            {label}
          </span>
        );
      },
    },
  ];

  /* ── Expedição table (Programação + Execução) — somente HOJE ── */
  const combinedOutbound = useMemo(() => {
    return schedulesOUT
      .filter(s => s.dataProgramada === today)
      .map(schedule => {
        // Use IDN for precise join
        const execution = outboundData.find(o => o.idn === schedule.id);
        return { ...schedule, execution };
      });

  }, [schedulesOUT, outboundData, today]);

  const expedicaoColumns = [
    { key: 'transporte', label: 'Transporte (DT)' },
    { key: 'cliente', label: 'Cliente' },
    {
      key: 'doca',
      label: 'Tempo',
      render: (_: any, row: any) => formatDurationHM(row.execution?.tempoGasto1 || row.execution?.tempoGasto),
    },

    {
      key: 'volumeM3',
      label: 'Volume',
      render: (_: any, row: any) => formatVolumeBR(row.execution?.volumeM3 || row.volume),
    },


    {
      key: 'status',
      label: 'Status',
      render: (_: any, row: any) => {
        const exec = row.execution;
        let label = row.status || 'Programado';
        let style = 'bg-orange-100 text-orange-700';
        if (exec?.status === 'expedido' || exec?.horaFim2) {
          label = 'Expedido'; style = 'bg-emerald-100 text-emerald-700';
        } else if (exec?.horaInicio1 || exec?.status === 'em_conferencia') {
          label = 'Em Conferência'; style = 'bg-blue-100 text-blue-700';
        } else {
          label = 'Aguardando'; style = 'bg-orange-100 text-orange-700';
        }

        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${style}`}>
            {label}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Visão Geral</h1>
        <p className="text-sm text-slate-500 mt-1">Resumo Operacional em Tempo Real</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Programação IN */}
        <KpiCard
          label="Containers Programados"
          value={displayContainers}
          icon={<Package size={20} />}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
        />
        {/* Card 2: Programação OUT */}
        <KpiCard
          label="DTs Programados"
          value={displayDts}
          icon={<Truck size={20} />}
          color="text-orange-600"
          bgColor="bg-orange-50"
        />
        {/* Card 3: App Conferentes - SLA */}
        <KpiCard
          label="SLA Recebimento"
          value={`${slaStats.pct}%`}
          icon={<Clock size={20} />}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
        />
        {/* Card 4: App Conferentes - Avarias */}
        <KpiCard
          label="Avarias Diárias"
          value={formatQuantityBR(avariasHoje)}
          icon={<AlertTriangle size={20} />}
          color="text-red-600"
          bgColor="bg-red-50"
        />

      </div>

      {/* Tables: Programação + Execução status */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recebimento table */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-5 rounded-full bg-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-700">Recebimento (Inbound)</h2>
            <span className="ml-auto text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {combinedInbound.length} registros hoje
            </span>
          </div>
          <DataTable<any>
            columns={recebimentoColumns}
            data={combinedInbound}
            headerClassName="bg-emerald-50"
            compact
            maxHeight="370px"
          />
        </div>

        {/* Expedição table */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-5 rounded-full bg-orange-500" />
            <h2 className="text-sm font-semibold text-slate-700">Expedição (Outbound)</h2>
            <span className="ml-auto text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {combinedOutbound.length} registros hoje
            </span>
          </div>
          <DataTable<any>
            columns={expedicaoColumns}
            data={combinedOutbound}
            headerClassName="bg-orange-50"
            compact
            maxHeight="370px"
          />
        </div>
      </div>

      {/* Evolution Chart */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">
          📈 Evolução Inbound vs Outbound — Últimos 7 Dias
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 20, right: 20, bottom: 5, left: 20 }}
            >
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px' }}
              />
              <Line
                type="monotone"
                dataKey="recebimento"
                name="Recebimento"
                stroke="#0b9265ff"
                strokeWidth={3}
                dot={{ r: 5, fill: '#0b9265ff', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 7 }}
                label={<CustomLabel />}
              />
              <Line
                type="monotone"
                dataKey="expedicao"
                name="Expedição"
                stroke="#f97316"
                strokeWidth={3}
                dot={{ r: 5, fill: '#f97316', strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 7 }}
                label={<CustomLabel />}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

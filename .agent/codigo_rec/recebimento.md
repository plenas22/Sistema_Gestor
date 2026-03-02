import React from 'react';
import { 
  Package, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Calendar, 
  Users, 
  MapPin, 
  BarChart2, 
  XCircle, 
  Target, 
  Box,
  AlertOctagon,
  Droplets,
  Zap,
  Star,
  Maximize
} from 'lucide-react';

// Componente KPI
const KpiCard = ({ title, value, meta, percentage, status, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    red: "bg-red-50 text-red-600 border-red-100",
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    yellow: "bg-yellow-50 text-yellow-600 border-yellow-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100",
  };

  const isPositive = status === 'good' || status === 'ok';
  const badgeColor = status === 'good' ? 'bg-emerald-100 text-emerald-700' : status === 'ok' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

  return (
    <div className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-2">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <Icon size={18} />
        </div>
        <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${badgeColor}`}>
          {percentage}
        </div>
      </div>
      <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1 truncate">{title}</h3>
      <div className="text-xl font-bold text-slate-800">{value}</div>
      <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
        <Target size={10} /> Meta: {meta}
      </div>
    </div>
  );
};

// Componente Gráfico de Pareto
const ParetoChartVisual = ({ data }) => {
  const maxTotal = Math.max(...data.map(d => d.total)) * 1.2; 

  return (
    <div className="w-full">
      {/* Legenda */}
      <div className="flex justify-end gap-3 text-[9px] font-bold text-slate-500 mb-4 flex-wrap">
         <div className="flex items-center gap-1"><div className="w-2 h-2 bg-red-500 rounded-sm"></div> Urgente</div>
         <div className="flex items-center gap-1"><div className="w-2 h-2 bg-amber-400 rounded-sm"></div> Atenção</div>
         <div className="flex items-center gap-1"><div className="w-2 h-2 bg-emerald-400 rounded-sm"></div> Monitorar</div>
         <div className="flex items-center gap-1"><div className="w-3 h-0.5 bg-indigo-500"></div> % Acumulada</div>
      </div>
      
      <div className="relative w-full h-56 mb-2">
        {/* SVG Line (Percent Acumulado) - Apenas a linha, sem os círculos deformados */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="#6366f1" 
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            points={data.map((d, i) => `${(i + 0.5) * (100 / data.length)},${100 - d.percent}`).join(' ')}
          />
        </svg>

        {/* Barras (Volume) e Marcadores Perfeitos */}
        <div className="flex h-full items-end justify-between gap-2 relative z-0">
          {data.map((d, idx) => {
            const heightPct = (d.total / maxTotal) * 100;
            const barColor = d.statusColor === 'red' ? 'bg-red-500' : d.statusColor === 'yellow' ? 'bg-amber-400' : 'bg-emerald-400';

            return (
              <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                {/* Tooltip */}
                <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] p-2 rounded z-20 whitespace-nowrap pointer-events-none text-center shadow-lg">
                   <div className="font-bold">{d.name.replace(/^\d+\.\s*/, '')}</div>
                   <div className="flex justify-center gap-3 mt-1">
                     <span className="text-slate-300">Total: <span className="text-white">{d.total}</span></span>
                     <span className="text-indigo-300">Acum: <span className="text-white">{d.percent}%</span></span>
                   </div>
                </div>
                
                {/* Marcador da Linha (Ponto Circular Fixo) */}
                <div 
                  className="absolute w-2 h-2 bg-white border-2 border-indigo-500 rounded-full z-20 pointer-events-none"
                  style={{ bottom: `calc(${d.percent}% - 4px)` }} 
                ></div>
                
                {/* Total Value */}
                <span className="text-[10px] font-bold text-slate-600 mb-1">{d.total}</span>
                
                {/* Bar */}
                <div className={`w-full max-w-[40px] rounded-t-sm opacity-90 group-hover:opacity-100 transition-all ${barColor}`} style={{ height: `${heightPct}%` }}></div>
              </div>
            );
          })}
        </div>
      </div>
      
      {/* X Axis Labels fora da área do gráfico para não achatar as barras */}
      <div className="flex justify-between gap-2 px-1 border-t border-slate-100 pt-2 mb-4">
         {data.map((d, idx) => {
            const cleanName = d.name.replace(/^\d+\.\s*/, '');
            const labelX = cleanName.split('-')[0].split(' ')[0]; // Pega a primeira palavra/código para caber no gráfico

            return (
               <div key={idx} className="flex-1 text-[9px] text-slate-500 font-bold text-center truncate" title={cleanName}>
                  {labelX}
               </div>
            );
         })}
      </div>
    </div>
  );
};

// Componente Tabela de Conferentes Detalhada
const ConferenteTable = ({ data }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-slate-600">
        <thead className="text-[10px] text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
          <tr>
            <th className="px-3 py-3 rounded-tl-lg">Conferente</th>
            <th className="px-3 py-3 text-center">Volume</th>
            <th className="px-3 py-3 text-center">T. Médio</th>
            <th className="px-3 py-3 text-center">SLA</th>
            <th className="px-3 py-3 text-center text-red-500" title="Avarias"><AlertOctagon size={14} className="inline mx-auto"/></th>
            <th className="px-3 py-3 text-center text-blue-500" title="Molhadura"><Droplets size={14} className="inline mx-auto"/></th>
            <th className="px-3 py-3 text-center text-amber-500" title="Fastlog"><Zap size={14} className="inline mx-auto"/></th>
            <th className="px-3 py-3 text-right rounded-tr-lg">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx} className="bg-white border-b border-slate-50 hover:bg-slate-50 transition-colors text-xs">
              <td className="px-3 py-2.5 font-bold text-slate-700">{row.name}</td>
              <td className="px-3 py-2.5 text-center font-medium">{row.volume.toLocaleString()}</td>
              <td className="px-3 py-2.5 text-center font-mono">{row.tempo}</td>
              <td className="px-3 py-2.5 text-center">
                <span className={`px-2 py-0.5 rounded font-bold ${
                  row.sla >= 90 ? 'bg-emerald-100 text-emerald-700' : 
                  row.sla >= 60 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                }`}>
                  {row.sla}%
                </span>
              </td>
              <td className="px-3 py-2.5 text-center font-bold text-red-600 bg-red-50/30">{row.avarias}</td>
              <td className="px-3 py-2.5 text-center font-bold text-blue-600 bg-blue-50/30">{row.molhadura}</td>
              <td className="px-3 py-2.5 text-center font-bold text-amber-600 bg-amber-50/30">{row.fastlog}</td>
              <td className="px-3 py-2.5 text-right">
                <div className="flex justify-end gap-0.5 text-yellow-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={12} fill={i < row.stars ? "currentColor" : "none"} className={i < row.stars ? "" : "text-slate-200"} />
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Componente de Ocorrência por Localidade
const LocationRow = ({ label, count, percent, color, alert }) => (
  <div className="mb-4 last:mb-0">
    <div className="flex justify-between text-xs mb-1.5">
      <span className="font-bold text-slate-700 uppercase tracking-wide">{label}</span>
      <span className="font-bold text-slate-600">{count} und <span className="text-slate-400 font-normal">({percent}%)</span></span>
    </div>
    <div className="w-full bg-slate-100 rounded-full h-2 mb-1.5">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${percent}%` }}></div>
    </div>
    <div className="text-[10px] text-slate-500 flex items-start gap-1.5 bg-slate-50 p-1.5 rounded">
      <AlertTriangle size={12} className="text-amber-500 shrink-0 mt-0.5" />
      <span className="leading-tight">{alert}</span>
    </div>
  </div>
);

export default function App() {
  const conferentesData = [
    { name: 'ALEX', volume: 1890, tempo: '01:10', sla: 98, avarias: 25, molhadura: 5, fastlog: 5, stars: 5 },
    { name: 'PAULO', volume: 1780, tempo: '01:22', sla: 95, avarias: 31, molhadura: 0, fastlog: 2, stars: 4 },
    { name: 'ANGELO', volume: 1650, tempo: '01:18', sla: 78, avarias: 52, molhadura: 0, fastlog: 0, stars: 3 },
    { name: 'BRENDO', volume: 1420, tempo: '01:24', sla: 65, avarias: 48, molhadura: 0, fastlog: 0, stars: 2 },
    { name: 'MATHEUS', volume: 1350, tempo: '01:36', sla: 48, avarias: 89, molhadura: 15, fastlog: 0, stars: 1 },
    { name: 'VICTOR', volume: 1200, tempo: '01:40', sla: 45, avarias: 56, molhadura: 0, fastlog: 7, stars: 1 },
    { name: 'SUELEN', volume: 1050, tempo: '01:45', sla: 40, avarias: 88, molhadura: 0, fastlog: 1, stars: 1 },
    { name: 'DOUGLAS', volume: 890, tempo: '01:50', sla: 35, avarias: 60, molhadura: 0, fastlog: 0, stars: 1 },
  ];

  const paretoData = [
    { name: '1. TAC-09CTG2-INV', total: 240, percent: 35, action: 'Urgente', statusColor: 'red' },
    { name: '2. TV LED 50 SEMP', total: 133, percent: 54, action: 'Urgente', statusColor: 'red' },
    { name: '3. TAC-24CHTG2-INV', total: 85, percent: 66, action: 'Atenção', statusColor: 'yellow' },
    { name: '4. TAC-18CTG2-INV', total: 52, percent: 73, action: 'Atenção', statusColor: 'yellow' },
    { name: '5. TV QLED 50 TCL', total: 36, percent: 78, action: 'Atenção', statusColor: 'yellow' },
    { name: '6. MAQ LAVA/SECA 11KG', total: 20, percent: 81, action: 'Monitorar', statusColor: 'green' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-6">
      
      {/* Header */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Package className="text-indigo-600" size={28} />
            RECEBIMENTO - LOGÍSTICA 4.0
          </h1>
          <p className="text-slate-500 mt-1 flex items-center gap-2 text-sm font-medium">
            <Calendar size={14} />
            Período: 06/01/2026 a 11/02/2026 (30 dias operacionais)
          </p>
        </div>
        <div className="flex gap-2">
            <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 shadow-sm">
                Atualizado: Agora
            </div>
        </div>
      </header>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
        <KpiCard title="Qtde Recebida" value="19.456" meta="20.000" percentage="97%" status="good" icon={Package} color="blue" />
        <KpiCard title="Avarias Totais" value="449" meta="<200" percentage="224%" status="bad" icon={AlertOctagon} color="red" />
        <KpiCard title="Molhadura" value="40" meta="<10" percentage="400%" status="bad" icon={Droplets} color="cyan" />
        <KpiCard title="Fastlog" value="15" meta="0" percentage="100%" status="bad" icon={Zap} color="orange" />
        <KpiCard title="Tempo Médio" value="01:28" meta="01:30" percentage="98%" status="good" icon={Clock} color="green" />
        <KpiCard title="Taxa SLA (%)" value="52%" meta=">90%" percentage="58%" status="bad" icon={Target} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Coluna Esquerda - Pareto e Tabelas */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Gráfico de Pareto (Visual) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                <BarChart2 size={16} className="text-indigo-500" />
                Gráfico de Pareto (Avarias & NC)
              </h2>
            </div>

            <ParetoChartVisual data={paretoData} />
            
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-800 flex items-center gap-2">
               <div className="bg-white p-1 rounded-full shrink-0"><Target size={12} className="text-red-500"/></div>
               <span><strong>Foco de Ação:</strong> 5 produtos representam 78% do problema. Atuar imediatamente no TAC-09CTG2-INV.</span>
            </div>
          </div>

          {/* Performance Individual (Tabela) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                <Users size={16} className="text-emerald-500" />
                Performance Operacional por Conferente
              </h2>
            </div>
            
            <ConferenteTable data={conferentesData} />
            
            <div className="mt-4 flex gap-4 text-[10px] text-slate-500 border-t border-slate-100 pt-3">
               <span className="flex items-center gap-1"><AlertOctagon size={12} className="text-red-500"/> Danos físicos ao produto</span>
               <span className="flex items-center gap-1"><Droplets size={12} className="text-blue-500"/> Exposição à água/chuva</span>
               <span className="flex items-center gap-1"><Zap size={12} className="text-amber-500"/> Ocorrências operacionais expressas</span>
            </div>
          </div>

        </div>

        {/* Coluna Direita - Detalhes e Alertas */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Mapeamento no Container (NOVO) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <h2 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2 uppercase tracking-wide">
              <Maximize size={16} className="text-blue-500" />
              Localidade da Avaria no Container
            </h2>
            
            <div className="space-y-2">
               <LocationRow 
                  label="Início (Porta)" 
                  count={180} 
                  percent={40} 
                  color="bg-red-500" 
                  alert="Concentração crítica nos containers ELIAS01 e POER12345."
               />
               <LocationRow 
                  label="Meio" 
                  count={170} 
                  percent={38} 
                  color="bg-orange-400" 
                  alert="Ocorrências frequentes associadas a TVs empilhadas."
               />
               <LocationRow 
                  label="Fim (Fundo)" 
                  count={99} 
                  percent={22} 
                  color="bg-amber-300" 
                  alert="Maior incidência operacional com as equipes de Matheus e Douglas."
               />
            </div>
          </div>

          {/* Análise de Anomalias */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <h2 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2 uppercase tracking-wide">
              <Box size={16} className="text-purple-500" />
              Detalhamento de Anomalias
            </h2>

            {/* Fastlog */}
            <div className="mb-6">
               <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Concentração Fastlog</h3>
               <div className="flex gap-2">
                  <div className="flex-1 bg-amber-50 border border-amber-100 rounded-lg p-2 text-center">
                     <div className="text-amber-700 font-bold text-sm">Victor</div>
                     <div className="text-[10px] text-amber-600 mt-1">7 Ocorr. (47%)</div>
                  </div>
                  <div className="flex-1 bg-amber-50 border border-amber-100 rounded-lg p-2 text-center">
                     <div className="text-amber-700 font-bold text-sm">Alex</div>
                     <div className="text-[10px] text-amber-600 mt-1">5 Ocorr. (33%)</div>
                  </div>
               </div>
            </div>

            {/* Molhadura */}
            <div>
               <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Volume de Molhadura</h3>
               <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs">
                     <div className="w-16 font-semibold text-slate-600">Janeiro</div>
                     <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 w-[95%]"></div>
                     </div>
                     <div className="w-12 text-right font-bold text-slate-700">38 un</div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                     <div className="w-16 font-semibold text-slate-600">Fevereiro</div>
                     <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-300 w-[5%]"></div>
                     </div>
                     <div className="w-12 text-right font-bold text-slate-700">2 un</div>
                  </div>
               </div>
               <p className="text-[10px] text-slate-500 mt-3 bg-slate-50 p-2 rounded border border-slate-100">
                  <AlertTriangle size={12} className="inline text-blue-400 mr-1" />
                  <strong>Molhaduras concentradas no INÍCIO dos containers</strong>. Picos identificados nos dias 21, 25 e 30 de Janeiro (período chuvoso).
               </p>
            </div>
          </div>

          {/* Painel de Alertas */}
          <div className="bg-slate-800 rounded-xl shadow-lg p-5 text-white">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wide">
              <AlertTriangle size={16} className="text-red-400 animate-pulse" />
              Painel de Ação Imediata
            </h2>
            <div className="space-y-3">
              <div className="flex gap-3 text-xs bg-red-500/10 p-2.5 rounded border border-red-500/20">
                <Users size={16} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-red-300 block mb-0.5">CRÍTICO: MATHEUS</strong>
                  89 avarias + 15 molhaduras + 52% op. atrasadas. Reciclagem URGENTE.
                </div>
              </div>

              <div className="flex gap-3 text-xs bg-red-500/10 p-2.5 rounded border border-red-500/20">
                <Package size={16} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-red-300 block mb-0.5">CRÍTICO: CONTAINER ELIAS01</strong>
                  20 avarias concentradas em uma única carga. Investigar manuseio na origem.
                </div>
              </div>

              <div className="flex gap-3 text-xs bg-yellow-500/10 p-2.5 rounded border border-yellow-500/20">
                <Zap size={16} className="text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-yellow-300 block mb-0.5">ATENÇÃO: VICTOR</strong>
                  7 ocorrências Fastlog. Revisar preenchimento de sistema e agilidade.
                </div>
              </div>
              
              <div className="flex gap-3 text-xs bg-yellow-500/10 p-2.5 rounded border border-yellow-500/20">
                <Calendar size={16} className="text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-yellow-300 block mb-0.5">ATENÇÃO: SLA GERAL</strong>
                  Dias 25, 29 e 30/01 com SLA &lt; 35%. Revisar grade de recebimento.
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
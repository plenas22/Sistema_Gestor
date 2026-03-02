import React from 'react';
import { 
  Truck, 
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
  Layers,
  ArrowRight,
  TrendingUp
} from 'lucide-react';

// Componente KPI
const KpiCard = ({ title, value, meta, percentage, status, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    red: "bg-red-50 text-red-600 border-red-100",
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    yellow: "bg-yellow-50 text-yellow-600 border-yellow-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
  };

  const isPositive = status === 'good' || status === 'ok';
  const badgeColor = status === 'good' ? 'bg-emerald-100 text-emerald-700' : status === 'ok' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

  return (
    <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-3">
        <div className={`p-2.5 rounded-lg ${colorClasses[color]}`}>
          <Icon size={20} />
        </div>
        <div className={`px-2 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 ${badgeColor}`}>
          {percentage}
        </div>
      </div>
      <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">{title}</h3>
      <div className="text-2xl font-bold text-slate-800">{value}</div>
      <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
        <Target size={12} /> Meta: {meta}
      </div>
    </div>
  );
};

// Componente de Barra de Produto (Lateral)
const ProductBar = ({ label, count, percent, color }) => (
  <div className="mb-3">
    <div className="flex justify-between text-xs mb-1 font-medium text-slate-600">
      <span>{label}</span>
      <span>{count} ({percent}%)</span>
    </div>
    <div className="w-full bg-slate-100 rounded-full h-2">
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${percent}%` }}></div>
    </div>
  </div>
);

// Gráfico Top 10 Produtos (Barras Verticais)
const TopProductsChart = ({ data }) => {
  const maxQty = Math.max(...data.map(d => d.quantity));
  
  return (
    <div className="h-48 flex items-end justify-between gap-2 mb-8 pt-6 px-2 border-b border-slate-100 pb-6">
      {data.map((item, idx) => {
        const heightPercent = (item.quantity / maxQty) * 100;
        const isTop3 = idx < 3;
        const barColor = isTop3 ? 'bg-indigo-500' : 'bg-slate-400';
        
        return (
          <div key={idx} className="flex flex-col items-center flex-1 group h-full justify-end">
            <div className="relative w-full max-w-[30px] flex flex-col justify-end h-full">
               <div 
                 className={`w-full rounded-t ${barColor} transition-all duration-500 hover:opacity-80 hover:scale-105 relative group/bar`} 
                 style={{ height: `${heightPercent}%` }}
               >
                  {/* Tooltip */}
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] p-2 rounded pointer-events-none z-20 w-max text-center shadow-lg whitespace-nowrap">
                    <div className="font-bold">{item.name}</div>
                    <div>{item.quantity} Unidades</div>
                  </div>
               </div>
            </div>
            
            <div className="mt-2 text-[9px] text-slate-500 font-bold truncate w-full text-center" title={item.name}>
               {item.name.split(' ')[0]}
            </div>
             <div className="text-[9px] font-bold text-slate-400">{item.quantity}</div>
          </div>
        )
      })}
    </div>
  )
}

// Componente de Performance do Conferente (SEM STATUS)
const ConferenteRow = ({ name, conf1, conf2, total, time }) => {
  const p1 = Math.round((conf1 / total) * 100);
  const p2 = Math.round((conf2 / total) * 100);
  
  return (
    <div className="grid grid-cols-12 gap-4 items-center py-3 border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors text-xs">
      {/* Nome expandido pois removemos status */}
      <div className="col-span-3 font-bold text-slate-700">{name}</div>
      
      {/* Barra de Distribuição */}
      <div className="col-span-6 flex flex-col justify-center">
        <div className="flex h-2 w-full rounded overflow-hidden">
          <div className="bg-indigo-500 h-full" style={{ width: `${p1}%` }}></div>
          <div className="bg-purple-400 h-full" style={{ width: `${p2}%` }}></div>
        </div>
      </div>

      <div className="col-span-1 text-center font-bold text-slate-700">{total}</div>
      <div className="col-span-2 text-center font-mono text-slate-600">{time}</div>
    </div>
  );
};

// Componente de Ocorrência
const OccurrenceRow = ({ type, count, percent, client, vehicle }) => (
  <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 mb-2">
    <div className="flex justify-between items-center mb-2">
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${percent > 50 ? 'bg-red-500' : 'bg-yellow-500'}`}></div>
        <span className="font-bold text-slate-700 text-sm">{type}</span>
      </div>
      <span className="bg-white px-2 py-0.5 rounded text-xs border border-slate-200 font-bold text-slate-600">{count} ({percent}%)</span>
    </div>
    <div className="text-xs text-slate-500 flex flex-col gap-1">
      <div className="flex items-start gap-1">
        <Users size={12} className="mt-0.5 shrink-0" />
        <span className="truncate"><strong>Cliente:</strong> {client}</span>
      </div>
      <div className="flex items-start gap-1">
        <Users size={12} className="mt-0.5 shrink-0" />
        <span className="truncate"><strong>Conf:</strong> {vehicle}</span>
      </div>
    </div>
  </div>
);

export default function DashboardExpedicao() {
  const conferentes = [
    { name: 'MATHEUS', conf1: 8, conf2: 7, total: 15, time: '01:18' },
    { name: 'DOUGLAS', conf1: 6, conf2: 7, total: 13, time: '02:05' },
    { name: 'SUELEN', conf1: 7, conf2: 4, total: 11, time: '01:05' },
    { name: 'PAULO', conf1: 3, conf2: 6, total: 9, time: '01:18' },
    { name: 'BRENDO', conf1: 4, conf2: 4, total: 8, time: '01:22' },
    { name: 'ALEX', conf1: 5, conf2: 2, total: 7, time: '01:14' },
    { name: 'VICTOR', conf1: 4, conf2: 2, total: 6, time: '01:10' },
    { name: 'EVERSON', conf1: 5, conf2: 1, total: 6, time: '00:55' },
    { name: 'ANGELO', conf1: 3, conf2: 2, total: 5, time: '01:08' },
  ];

  // Dados para o novo gráfico de Top 10 produtos
  const topProducts = [
    { name: 'TV LED 50" 4K', quantity: 45 },
    { name: 'Geladeira Frost', quantity: 38 },
    { name: 'Lavadora 12kg', quantity: 32 },
    { name: 'Microondas 30L', quantity: 28 },
    { name: 'Smartphone Pro', quantity: 25 },
    { name: 'Notebook Gamer', quantity: 22 },
    { name: 'Ar Cond. 12000', quantity: 20 },
    { name: 'Fogão 5 Bocas', quantity: 18 },
    { name: 'Cafeteira Exp.', quantity: 15 },
    { name: 'Liquidificador', quantity: 12 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-6">
      
      {/* Header */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Truck className="text-blue-600" size={28} />
            EXPEDIÇÃO - LOGÍSTICA 4.0
          </h1>
          <p className="text-slate-500 mt-1 flex items-center gap-2 text-sm font-medium">
            <Calendar size={14} />
            Período: 10/01/2026 a 11/02/2026 (32 dias operacionais)
          </p>
        </div>
        <div className="flex gap-2">
            <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-indigo-500"></div> 1ª Conf
            </div>
            <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-purple-400"></div> 2ª Conf
            </div>
        </div>
      </header>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard 
          title="Veículos Expedidos" value="32" meta="35" percentage="91%" 
          status="ok" icon={Truck} color="blue" 
        />
        <KpiCard 
          title="Tempo Médio" value="01:12:00" meta="01:30:00" percentage="125%" 
          status="good" icon={Clock} color="green" 
        />
        <KpiCard 
          title="Taxa SLA (%)" value="75%" meta=">90%" percentage="83%" 
          status="bad" icon={Target} color="red" 
        />
        <KpiCard 
          title="Ocorrências" value="8" meta="0" percentage="75% OK" 
          status="ok" icon={AlertTriangle} color="yellow" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Coluna Esquerda - Performance e Produtos */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Gráfico Top 10 Produtos */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                <TrendingUp size={16} className="text-indigo-500" />
                Top 10 Produtos Expedidos
              </h2>
            </div>

            {/* Novo Gráfico */}
            <TopProductsChart data={topProducts} />
            
            {/* Tabela de Conferentes */}
            <div className="flex justify-between items-center mb-2 mt-8 pt-6 border-t border-slate-100">
               <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                 <Layers size={16} className="text-indigo-500" />
                 Performance por Conferente
               </h2>
            </div>

            <div className="grid grid-cols-12 gap-4 text-[10px] text-slate-400 font-bold uppercase mb-2 px-1 border-b border-slate-100 pb-2">
               <div className="col-span-3">Conferente</div>
               <div className="col-span-6 text-center">Distribuição (1ª vs 2ª)</div>
               <div className="col-span-1 text-center">Total</div>
               <div className="col-span-2 text-center">T. Médio</div>
            </div>

            <div className="space-y-1">
               {conferentes.map((conf, idx) => <ConferenteRow key={idx} {...conf} />)}
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-100 text-xs text-blue-800 flex items-center gap-2">
               <div className="bg-white p-1 rounded-full"><ArrowRight size={12} className="text-blue-500"/></div>
               <strong>Insight:</strong> O gráfico mostra que a TV LED 50" é o item mais crítico em volume.
            </div>
          </div>

          {/* Gráfico de Mix e Qualidade (Mantidos) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
                <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
                  <Box size={16} className="text-emerald-500" />
                  Mix de Produtos (Categoria)
                </h2>
                <ProductBar label="Linha Branca" count={14} percent={44} color="bg-indigo-500" />
                <ProductBar label="TV" count={11} percent={34} color="bg-purple-500" />
                <ProductBar label="AC" count={4} percent={13} color="bg-cyan-400" />
                <ProductBar label="Diversos/Frac" count={3} percent={9} color="bg-slate-400" />
             </div>

             <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 flex flex-col items-center justify-center">
                <h2 className="text-sm font-bold text-slate-800 mb-4 w-full flex items-center gap-2 uppercase tracking-wide">
                  <CheckCircle size={16} className="text-emerald-500" />
                  Qualidade da Saída
                </h2>
                <div className="relative w-32 h-32 flex items-center justify-center">
                   <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                      <path className="text-red-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.8" />
                      <path className="text-emerald-500" strokeDasharray="75, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.8" />
                   </svg>
                   <div className="absolute text-center">
                      <span className="block text-xl font-bold text-slate-800">75%</span>
                      <span className="text-[10px] text-slate-500 uppercase">Sem Ocorr.</span>
                   </div>
                </div>
                <div className="flex gap-4 mt-4 text-xs">
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> OK (24)</div>
                   <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-100"></div> NOK (8)</div>
                </div>
             </div>
          </div>

        </div>

        {/* Coluna Direita - Ocorrências e Alertas */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Detalhamento Ocorrências */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <h2 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
              <AlertTriangle size={16} className="text-orange-500" />
              Top Ocorrências
            </h2>
            <OccurrenceRow 
              type="Caixa Amassada" count={5} percent={62} 
              client="Armarinho Fernando (3x)" vehicle="Douglas, Paulo" 
            />
            <OccurrenceRow 
              type="Derrubou Palete" count={2} percent={25} 
              client="Lojas Cem / Plenas" vehicle="Victor, Brendo" 
            />
             <OccurrenceRow 
              type="Caixa Molhada" count={1} percent={13} 
              client="Mathias AS" vehicle="Suelen" 
            />
          </div>

          {/* Painel de Alertas */}
          <div className="bg-slate-800 rounded-xl shadow-lg p-5 text-white">
            <h2 className="text-sm font-bold mb-4 flex items-center gap-2 uppercase tracking-wide">
              <AlertTriangle size={16} className="text-red-400 animate-pulse" />
              Painel de Ação Imediata
            </h2>
            <div className="space-y-3">
              <div className="flex gap-3 text-xs bg-red-500/10 p-2 rounded border border-red-500/20">
                <Users size={16} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-red-300 block mb-0.5">CRÍTICO: DOUGLAS</strong>
                  Maior tempo médio (02:05) e 54% na 2ª conf. Redistribuir tarefas.
                </div>
              </div>
              
              <div className="flex gap-3 text-xs bg-red-500/10 p-2 rounded border border-red-500/20">
                <MapPin size={16} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-red-300 block mb-0.5">CRÍTICO: ARMARINHO FERNANDO</strong>
                  50% das ocorrências. Recorrência em avarias. Auditoria urgente.
                </div>
              </div>

              <div className="flex gap-3 text-xs bg-yellow-500/10 p-2 rounded border border-yellow-500/20">
                <Truck size={16} className="text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-yellow-300 block mb-0.5">ATENÇÃO: DOCA 202</strong>
                  3 operações com tempo &gt; 02:10. Avaliar troca de doca.
                </div>
              </div>

              <div className="flex gap-3 text-xs bg-emerald-500/10 p-2 rounded border border-emerald-500/20">
                <CheckCircle size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-emerald-300 block mb-0.5">MODELO: EVERSON</strong>
                  100% SLA, tempo 00:55. Referência operacional.
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
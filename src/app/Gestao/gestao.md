import React from 'react';
import { 
  Users, 
  Calendar, 
  AlertTriangle, 
  Award,
  ShieldAlert,
  Target,
  TrendingUp,
  Activity,
  Star,
  UserCheck,
  UserX,
  Clock,
  AlertOctagon,
  CheckCircle2
} from 'lucide-react';

// Componente de KPI Consolidado
const KpiCard = ({ title, value, meta, percentage, status, icon: Icon, color = "blue" }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    red: "bg-red-50 text-red-600 border-red-100",
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
  };

  const badgeColor = status === 'good' ? 'bg-emerald-100 text-emerald-700' : status === 'ok' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

  return (
    <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-3">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
        <div className={`px-2 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 ${badgeColor}`}>
          {percentage}
        </div>
      </div>
      <h3 className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</h3>
      <div className="text-3xl font-black text-slate-800">{value}</div>
      <div className="text-xs text-slate-400 mt-1 flex items-center gap-1 font-medium">
        <Target size={12} /> {meta}
      </div>
    </div>
  );
};

// Componente para Barras de Métrica (Desempenho Médio)
const MetricBar = ({ label, score, colorClass }) => {
  const percent = (score / 5) * 100;
  return (
    <div className="mb-4">
      <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
        <span>{label}</span>
        <span className="text-slate-500"><span className="text-slate-800">{score.toFixed(1)}</span> / 5.0</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2.5">
        <div className={`h-2.5 rounded-full ${colorClass} transition-all duration-1000`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
};

// Componente de Ranking Individual
const RankingRow = ({ position, name, cargo, score, isTop }) => (
  <div className="flex items-center gap-4 py-3 border-b border-slate-50 last:border-0">
    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${isTop ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
      {position}
    </div>
    <div className="flex-1">
      <div className="font-bold text-slate-700 text-sm truncate">{name}</div>
      <div className="text-[9px] text-slate-400 uppercase tracking-wider">{cargo}</div>
    </div>
    <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded border border-slate-100">
      <Star size={12} className={isTop ? "text-amber-500 fill-amber-500" : "text-slate-400 fill-slate-400"} />
      <span className="font-black text-slate-700 text-sm">{score.toFixed(1)}</span>
    </div>
  </div>
);

export default function DashboardGestaoPessoal() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 p-4 md:p-6 lg:p-8">
      
      {/* Header */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-3">
            <Users className="text-red-600" size={32} />
            GESTÃO DE PESSOAL
          </h1>

        </div>
      </header>

      {/* KPI Grid Estratégico */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard 
          title="Taxa de Assiduidade" value="94.2%" meta="Meta: > 96%" 
          percentage="-1.8% Faltas" status="ok" icon={UserCheck} color="blue" 
        />
        <KpiCard 
          title="Desempenho Geral" value="3.8" meta="Escala Máx: 5.0" 
          percentage="Bom" status="good" icon={Award} color="green" 
        />
        <KpiCard 
          title="Advertências (Mês)" value="3" meta="Total Acumulado: 9" 
          percentage="Alta" status="bad" icon={ShieldAlert} color="red" 
        />
        <KpiCard 
          title="Horas de Atraso" value="14h" meta="Impacto na Operação" 
          percentage="Atenção" status="bad" icon={Clock} color="orange" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* COLUNA ESQUERDA - Indicadores de Performance e Assiduidade */}
        <div className="lg:col-span-8 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             {/* Gráfico Analítico de Assiduidade */}
             <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
               <h2 className="text-sm font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                 <Activity size={18} className="text-indigo-500" />
                 Distribuição de Assiduidade
               </h2>
               
               {/* Visualização Simplificada do Quadro de Ponto */}
               <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                      <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div> Presença Regular</span>
                      <span>85%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full w-[85%]"></div></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                      <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div> Férias / Atestados</span>
                      <span>8%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-purple-500 h-2 rounded-full w-[8%]"></div></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                      <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div> Atrasos Médios</span>
                      <span>4%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-yellow-400 h-2 rounded-full w-[4%]"></div></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                      <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-500"></div> Faltas Injustificadas</span>
                      <span className="text-red-500">3%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2"><div className="bg-red-500 h-2 rounded-full w-[3%]"></div></div>
                  </div>
               </div>

               <div className="mt-6 p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-500">
                  <strong>Impacto:</strong> O pico de atestados e faltas ocorreu na segunda quinzena, exigindo remanejamento de 2 Op. de Transpaleteira para garantir o fluxo na Expedição.
               </div>
             </div>

             {/* Radar de Competências (Barras) */}
             <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
               <h2 className="text-sm font-black text-slate-800 mb-6 flex items-center gap-2 uppercase tracking-wide">
                 <Target size={18} className="text-emerald-500" />
                 Média de Desempenho (Equipe)
               </h2>
               
               <MetricBar label="Comprometimento" score={4.5} colorClass="bg-emerald-500" />
               <MetricBar label="Trabalho em Equipe" score={4.2} colorClass="bg-emerald-400" />
               <MetricBar label="Qualidade (Sem Avarias)" score={3.8} colorClass="bg-indigo-400" />
               <MetricBar label="Produtividade" score={3.5} colorClass="bg-amber-400" />
               <MetricBar label="Iniciativa" score={3.4} colorClass="bg-orange-400" />
               <MetricBar label="Pontualidade" score={3.1} colorClass="bg-red-400" />
             </div>
          </div>

          {/* Ranking de Desempenho */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6">
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-sm font-black text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                  <Star size={18} className="text-amber-500" />
                  Ranking de Avaliação Individual
                </h2>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded">Consolidado Fev/2026</span>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                <div>
                   <h3 className="text-xs font-bold text-emerald-600 border-b border-emerald-100 pb-2 mb-2">TOP PERFORMERS</h3>
                   <RankingRow position="1" name="ALEXANDRE FERNANDES" cargo="Op. Transpaleteira" score={4.6} isTop={true} />
                   <RankingRow position="2" name="SUELEN FUMANI" cargo="Conferente" score={4.4} isTop={true} />
                   <RankingRow position="3" name="PAULO HENRIQUE" cargo="Conferente" score={4.2} isTop={true} />
                </div>
                <div>
                   <h3 className="text-xs font-bold text-red-500 border-b border-red-100 pb-2 mb-2 mt-6 md:mt-0">NECESSITAM PDI (PLANO DE DESENVOLVIMENTO)</h3>
                   <RankingRow position="11" name="DOUGLAS MOREIRA" cargo="Conferente" score={2.8} isTop={false} />
                   <RankingRow position="12" name="MATHEUS SANTOS" cargo="Conferente" score={2.5} isTop={false} />
                   <RankingRow position="13" name="ANGELO MARCOS" cargo="Conferente" score={2.1} isTop={false} />
                </div>
             </div>
          </div>

        </div>

        {/* COLUNA DIREITA - Disciplina e Advertências */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Painel de Ações Disciplinares */}
          <div className="bg-slate-800 rounded-xl shadow-lg border border-slate-700 p-6">
            <h2 className="text-sm font-black text-white mb-6 flex items-center gap-2 uppercase tracking-wide">
              <ShieldAlert size={18} className="text-red-400" />
              Gestão Disciplinar
            </h2>

            <div className="flex gap-4 mb-6">
               <div className="flex-1 bg-slate-700/50 p-3 rounded-lg text-center border border-slate-600">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Mês Atual</div>
                  <div className="text-2xl font-black text-white">3</div>
               </div>
               <div className="flex-1 bg-red-500/10 p-3 rounded-lg text-center border border-red-500/30">
                  <div className="text-[10px] text-red-300 font-bold uppercase tracking-wider mb-1">Pendentes</div>
                  <div className="text-2xl font-black text-red-400">1</div>
               </div>
            </div>

            {/* Feed de Ocorrências (Extraído da Imagem 3) */}
            <div className="space-y-3">
               <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700 pb-2">Registro de Ocorrências</h3>
               
               {/* Item Pendente */}
               <div className="bg-slate-700/40 border border-red-500/30 rounded-lg p-3 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                  <div className="flex justify-between items-start mb-2">
                     <span className="text-xs font-bold text-white">ANGELO MARCOS</span>
                     <span className="text-[9px] font-black bg-red-500 text-white px-1.5 py-0.5 rounded">NÃO-RESOLVIDA</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-2">
                     <Calendar size={10} /> 20/02/2026
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                     Comportamento inadequado. Advertência aguardando assinatura e reunião de feedback com a supervisão.
                  </p>
               </div>

               {/* Item Resolvido */}
               <div className="bg-slate-700/40 border border-emerald-500/30 rounded-lg p-3 relative overflow-hidden opacity-70">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                  <div className="flex justify-between items-start mb-2">
                     <span className="text-xs font-bold text-white">ANGELO MARCOS</span>
                     <span className="text-[9px] font-black bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded">RESOLVIDO</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-2">
                     <Calendar size={10} /> 20/02/2026
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed truncate">
                     Atraso reincidente justificado.
                  </p>
               </div>

               {/* Item Resolvido */}
               <div className="bg-slate-700/40 border border-emerald-500/30 rounded-lg p-3 relative overflow-hidden opacity-70">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                  <div className="flex justify-between items-start mb-2">
                     <span className="text-xs font-bold text-white">ELIAS PLENAS</span>
                     <span className="text-[9px] font-black bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded">RESOLVIDO</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mb-2">
                     <Calendar size={10} /> 02/02/2026
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed truncate">
                     Falha no preenchimento do sistema.
                  </p>
               </div>
            </div>
          </div>

          {/* Card de Foco Gerencial */}
          <div className="bg-red-50 rounded-xl border border-red-100 p-5">
             <h3 className="text-sm font-black text-red-800 mb-2 flex items-center gap-2">
               <AlertTriangle size={16} /> Plano de Ação (RH)
             </h3>
             <ul className="space-y-2 text-xs text-red-700 list-disc list-inside pl-4">
                <li>Realizar feedback imediato com <strong>Angelo Marcos</strong> para tratar pendência disciplinar e baixa nota (2.1).</li>
                <li>Implementar PDI urgente focado em <strong>Pontualidade</strong> (menor índice geral da equipe).</li>
             </ul>
          </div>

        </div>
      </div>
    </div>
  );
}
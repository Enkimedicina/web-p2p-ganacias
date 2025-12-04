import React, { useMemo } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, ComposedChart, Line, Cell
} from 'recharts';
import { HistoryItem } from '../types';
import { Activity, DollarSign, TrendingUp, BarChart3, Calendar } from 'lucide-react';

interface AnalyticsDashboardProps {
  history: HistoryItem[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ history }) => {
  // Process data for visualization
  const { kpis, chartData, monthlyData } = useMemo(() => {
    if (history.length === 0) {
      return {
        kpis: { totalProfit: 0, totalVolume: 0, avgYield: 0, tradeCount: 0 },
        chartData: [],
        monthlyData: []
      };
    }

    // Sort history by date ascending for the chart
    const sortedHistory = [...history].sort((a, b) => a.timestamp - b.timestamp);

    let cumulativeProfit = 0;
    let totalVolume = 0;
    let totalYield = 0;

    // Process daily/individual trade data
    const data = sortedHistory.map((item, index) => {
      cumulativeProfit += item.result.profitMXN;
      totalVolume += (item.data.usdtToSell || item.result.usdtSold || 0);
      totalYield += item.result.yieldPercent;

      return {
        id: index + 1,
        date: new Date(item.timestamp).toLocaleDateString('es-MX', { month: 'short', day: 'numeric' }),
        fullDate: new Date(item.timestamp).toLocaleString('es-MX'),
        profit: item.result.profitMXN,
        cumulativeProfit: cumulativeProfit,
        volume: (item.data.usdtToSell || item.result.usdtSold || 0),
        yield: item.result.yieldPercent,
        isWin: item.result.profitMXN >= 0
      };
    });

    // Process Monthly Data
    const monthlyGroups = new Map<string, { date: number, profit: number, label: string }>();

    sortedHistory.forEach(item => {
      const d = new Date(item.timestamp);
      // Key: YYYY-MM to ensure uniqueness across years
      const key = `${d.getFullYear()}-${d.getMonth()}`;

      if (!monthlyGroups.has(key)) {
        const label = d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
        monthlyGroups.set(key, {
          date: d.getTime(), // store timestamp for sorting
          profit: 0,
          label: label.charAt(0).toUpperCase() + label.slice(1) // Capitalize
        });
      }

      const group = monthlyGroups.get(key)!;
      group.profit += item.result.profitMXN;
    });

    const monthlyDataArray = Array.from(monthlyGroups.values())
      .sort((a, b) => a.date - b.date);

    return {
      kpis: {
        totalProfit: cumulativeProfit,
        totalVolume: totalVolume,
        avgYield: totalYield / sortedHistory.length,
        tradeCount: sortedHistory.length
      },
      chartData: data,
      monthlyData: monthlyDataArray
    };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-slate-900/50 rounded-2xl border border-slate-800 border-dashed text-slate-500">
        <BarChart3 className="w-12 h-12 mb-3 opacity-20" />
        <p>No hay datos suficientes para generar el dashboard.</p>
        <p className="text-sm">Guarda algunas transacciones primero.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard 
          title="Ganancia Neta Total" 
          value={`$${kpis.totalProfit.toLocaleString('es-MX', {minimumFractionDigits: 2})}`} 
          icon={<DollarSign className="text-emerald-400" size={20} />}
          subtext="MXN Acumulados"
        />
        <KpiCard 
          title="Volumen Total" 
          value={`${kpis.totalVolume.toLocaleString('es-MX', {maximumFractionDigits: 0})}`} 
          suffix=" USDT"
          icon={<Activity className="text-blue-400" size={20} />}
          subtext={`${kpis.tradeCount} operaciones`}
        />
        <KpiCard 
          title="Rendimiento Promedio" 
          value={`${kpis.avgYield.toFixed(2)}%`} 
          icon={<TrendingUp className="text-amber-400" size={20} />}
          subtext="Por operación"
        />
        <KpiCard 
          title="Última Actividad" 
          value={chartData[chartData.length - 1]?.date || 'N/A'} 
          icon={<Calendar className="text-purple-400" size={20} />}
          subtext="Fecha registro reciente"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Main Equity Curve Chart */}
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-5 rounded-2xl shadow-xl col-span-1 lg:col-span-2">
          <h3 className="text-white font-semibold mb-6 flex items-center">
            <span className="w-1 h-5 bg-emerald-500 rounded-full mr-3"></span>
            Crecimiento de Capital (Pérdidas y Ganancias Acumuladas)
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b" 
                  tick={{fill: '#94a3b8', fontSize: 12}} 
                  tickMargin={10}
                />
                <YAxis 
                  stroke="#64748b" 
                  tick={{fill: '#94a3b8', fontSize: 12}}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="cumulativeProfit" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorProfit)" 
                  name="Ganancia Acumulada"
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit per Trade Bar Chart */}
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-5 rounded-2xl shadow-xl">
          <h3 className="text-white font-semibold mb-6 flex items-center">
            <span className="w-1 h-5 bg-blue-500 rounded-full mr-3"></span>
            Ganancia por Operación Individual
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="id" hide />
                <YAxis stroke="#64748b" tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }}
                />
                <Bar dataKey="profit" radius={[2, 2, 0, 0]}>
                  {chartData.map((entry, index) => {
                    let color = '#94a3b8'; // Neutral (Slate 400) - Default for 0
                    if (entry.profit > 0) color = '#10b981'; // Emerald 500 - Profit
                    else if (entry.profit < 0) color = '#ef4444'; // Red 500 - Loss
                    
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Yield and Volume Chart */}
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-5 rounded-2xl shadow-xl">
           <h3 className="text-white font-semibold mb-6 flex items-center">
            <span className="w-1 h-5 bg-amber-500 rounded-full mr-3"></span>
            Volumen vs. Rendimiento %
          </h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="id" hide />
                <YAxis yAxisId="left" stroke="#64748b" tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis yAxisId="right" orientation="right" stroke="#64748b" tick={{fill: '#94a3b8', fontSize: 12}} unit="%" />
                <Tooltip 
                   cursor={{fill: 'rgba(255,255,255,0.05)'}}
                   contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }}
                />
                <Bar yAxisId="left" dataKey="volume" fill="#3b82f6" fillOpacity={0.6} name="Volumen (USDT)" barSize={20} radius={[2, 2, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="yield" stroke="#f59e0b" strokeWidth={2} dot={{r: 3}} name="Rendimiento %" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Profit Chart (New) */}
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-5 rounded-2xl shadow-xl col-span-1 lg:col-span-2">
          <h3 className="text-white font-semibold mb-6 flex items-center">
            <span className="w-1 h-5 bg-purple-500 rounded-full mr-3"></span>
            Ganancia Mensual Total
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis 
                  dataKey="label" 
                  stroke="#64748b" 
                  tick={{fill: '#94a3b8', fontSize: 12}} 
                />
                <YAxis 
                  stroke="#64748b" 
                  tick={{fill: '#94a3b8', fontSize: 12}}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip 
                  cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }}
                  formatter={(value: number) => [`$${value.toLocaleString('es-MX', {minimumFractionDigits: 2})}`, 'Ganancia Neta']}
                />
                <Bar dataKey="profit" radius={[4, 4, 0, 0]} maxBarSize={60}>
                  {monthlyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.profit >= 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

// --- Subcomponents ---

const KpiCard = ({ title, value, icon, subtext, suffix = '' }: any) => (
  <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 backdrop-blur-sm hover:bg-slate-800/80 transition-colors">
    <div className="flex justify-between items-start mb-2">
      <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">{title}</span>
      <div className="p-1.5 bg-slate-700/50 rounded-lg">{icon}</div>
    </div>
    <div className="text-2xl font-bold text-white mb-1">
      {value}<span className="text-sm font-normal text-slate-500">{suffix}</span>
    </div>
    {subtext && <div className="text-xs text-slate-500">{subtext}</div>}
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl text-sm">
        <p className="text-slate-300 mb-2 font-medium border-b border-slate-700 pb-1">{payload[0].payload.fullDate}</p>
        <div className="space-y-1">
          <p className="text-emerald-400">
            <span className="text-slate-500 mr-2">Acumulado:</span>
            ${payload[0].value.toLocaleString('es-MX', {minimumFractionDigits: 2})}
          </p>
          <p className="text-blue-400">
            <span className="text-slate-500 mr-2">Volumen:</span>
            {payload[0].payload.volume.toLocaleString('es-MX')} USDT
          </p>
          <p className="text-amber-400">
            <span className="text-slate-500 mr-2">Operación:</span>
            {payload[0].payload.profit >= 0 ? '+' : ''}${payload[0].payload.profit.toFixed(2)}
          </p>
        </div>
      </div>
    );
  }
  return null;
};
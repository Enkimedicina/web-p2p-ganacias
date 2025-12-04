import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, Edit2, Check, X } from 'lucide-react';

interface LimitTrackerProps {
  currentUsage: number;
  exchangeRate: number;
  limit: number;
  onRateChange: (rate: string) => void;
  onLimitChange: (limit: number) => void;
}

export const LimitTracker: React.FC<LimitTrackerProps> = ({ 
  currentUsage, 
  exchangeRate, 
  limit,
  onRateChange,
  onLimitChange
}) => {
  const [isEditingLimit, setIsEditingLimit] = useState(false);
  const [tempLimit, setTempLimit] = useState(limit.toString());

  const remainingUSD = limit - currentUsage;
  const remainingMXN = remainingUSD * exchangeRate;
  const percentageUsed = Math.min((currentUsage / limit) * 100, 100);
  
  // Determine status color
  let statusColor = 'bg-emerald-500';
  if (percentageUsed > 75) statusColor = 'bg-amber-500';
  if (percentageUsed > 90) statusColor = 'bg-red-500';

  const handleSaveLimit = () => {
    const val = parseFloat(tempLimit);
    if (!isNaN(val) && val > 0) {
      onLimitChange(val);
      setIsEditingLimit(false);
    }
  };

  const handleCancelEdit = () => {
    setTempLimit(limit.toString());
    setIsEditingLimit(false);
  };

  return (
    <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 p-5 rounded-2xl shadow-xl mb-6">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center">
          <ShieldCheck className="w-5 h-5 text-indigo-400 mr-2" />
          {isEditingLimit ? (
             <div className="flex items-center space-x-2">
                <span className="text-sm text-slate-300">Límite: $</span>
                <input 
                  type="number"
                  value={tempLimit}
                  onChange={(e) => setTempLimit(e.target.value)}
                  className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-white w-24 text-sm"
                  autoFocus
                />
                <button onClick={handleSaveLimit} className="p-1 hover:text-emerald-400"><Check size={16} /></button>
                <button onClick={handleCancelEdit} className="p-1 hover:text-red-400"><X size={16} /></button>
             </div>
          ) : (
            <span className="flex items-center cursor-pointer hover:text-indigo-300 transition-colors group" onClick={() => setIsEditingLimit(true)}>
              Límite Mensual Binance
              <span className="ml-2 text-xs bg-slate-800 px-2 py-0.5 rounded text-slate-400 group-hover:bg-slate-700">
                ${limit.toLocaleString()}
              </span>
              <Edit2 size={12} className="ml-2 text-slate-600 group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </span>
          )}
        </h3>
        <div className="flex items-center space-x-2 bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
          <span className="text-xs text-slate-400">Tasa Ref (Google):</span>
          <div className="flex items-center">
             <span className="text-slate-400 text-sm mr-1">$</span>
             <input 
               type="number" 
               value={exchangeRate} 
               onChange={(e) => onRateChange(e.target.value)}
               className="w-16 bg-transparent text-white font-mono text-sm focus:outline-none text-right"
               step="0.01"
             />
             <Edit2 size={10} className="ml-2 text-slate-500" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Progress Bar */}
        <div className="relative pt-1">
          <div className="flex mb-2 items-center justify-between">
            <div>
              <span className="text-xs font-semibold inline-block text-slate-400 uppercase">
                Uso Actual
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold inline-block text-white">
                {percentageUsed.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="overflow-hidden h-3 mb-4 text-xs flex rounded-full bg-slate-700">
            <div 
              style={{ width: `${percentageUsed}%` }} 
              className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-500 ${statusColor}`}
            ></div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
             <span className="block text-xs text-slate-400 mb-1">Restante (USD)</span>
             <span className={`text-lg font-bold font-mono ${remainingUSD < 0 ? 'text-red-400' : 'text-white'}`}>
               ${remainingUSD.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
             </span>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
             <span className="block text-xs text-slate-400 mb-1">Restante (MXN Aprox)</span>
             <span className={`text-lg font-bold font-mono ${remainingUSD < 0 ? 'text-red-400' : 'text-indigo-300'}`}>
               ${remainingMXN.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
             </span>
          </div>
        </div>
        
        {remainingUSD < 0 && (
          <div className="flex items-center text-red-400 text-xs mt-2 bg-red-900/10 p-2 rounded">
            <AlertTriangle size={14} className="mr-2" />
            Has excedido tu límite mensual permitido.
          </div>
        )}
      </div>
    </div>
  );
};
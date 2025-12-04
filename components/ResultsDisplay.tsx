import React from 'react';
import { CalculationResult } from '../types';
import { TrendingUp, TrendingDown, DollarSign, Wallet, PieChart } from 'lucide-react';

interface ResultsDisplayProps {
  results: CalculationResult;
}

export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ results }) => {
  const isProfitable = results.profitMXN >= 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
      {/* USDT Sold */}
      <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50 backdrop-blur-sm">
        <div className="flex items-center space-x-2 mb-2">
          <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
            <PieChart size={18} />
          </div>
          <span className="text-gray-400 text-sm font-medium">USDT Vendidos</span>
        </div>
        <div className="text-2xl font-bold text-white">
          {results.usdtSold.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm text-gray-500 font-normal">USDT</span>
        </div>
      </div>

      {/* Final Value */}
      <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50 backdrop-blur-sm">
        <div className="flex items-center space-x-2 mb-2">
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
            <DollarSign size={18} />
          </div>
          <span className="text-gray-400 text-sm font-medium">Recibes (MXN)</span>
        </div>
        <div className="text-2xl font-bold text-white">
          ${results.finalMXN.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

      {/* Profit/Loss */}
      <div className={`col-span-1 md:col-span-2 p-6 rounded-xl border backdrop-blur-sm transition-colors duration-300 ${isProfitable ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-red-900/20 border-red-500/30'}`}>
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              {isProfitable ? <TrendingUp size={20} className="text-emerald-400" /> : <TrendingDown size={20} className="text-red-400" />}
              <span className={`text-sm font-medium ${isProfitable ? 'text-emerald-200' : 'text-red-200'}`}>
                {isProfitable ? 'Ganancia Operación' : 'Pérdida Operación'}
              </span>
            </div>
            <div className={`text-4xl font-extrabold tracking-tight ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
              {isProfitable ? '+' : ''}${results.profitMXN.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-lg font-medium text-gray-400">MXN</span>
            </div>
          </div>
          
          <div className="text-right">
             <span className="text-sm font-medium text-gray-400 block mb-1">Rendimiento</span>
             <div className={`text-2xl font-bold ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
               {isProfitable ? '+' : ''}{results.yieldPercent.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
import React from 'react';
import { HistoryItem } from '../types';
import { Trash2, RotateCcw, Clock, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface HistoryListProps {
  history: HistoryItem[];
  onRestore: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({ history, onRestore, onDelete }) => {
  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-slate-500 bg-slate-900/50 rounded-xl border border-slate-800 border-dashed">
        <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p>No hay transacciones guardadas aún.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/50 bg-slate-900/50 backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800/80 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium text-right">Cant. Vendida</th>
              <th className="px-4 py-3 font-medium text-right">Compra / Venta</th>
              <th className="px-4 py-3 font-medium text-right">Ganancia</th>
              <th className="px-4 py-3 font-medium text-right">Rendimiento</th>
              <th className="px-4 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {history.map((item) => {
              const isProfitable = item.result.profitMXN >= 0;
              const date = new Date(item.timestamp);
              // Backward compatibility check for older history items without usdtToSell
              const amountSold = item.data.usdtToSell || item.result.usdtSold || 0;

              return (
                <tr key={item.id} className="group hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 text-slate-300">
                    <div className="flex flex-col">
                      <span className="font-medium text-white">
                        {date.toLocaleDateString('es-MX')}
                      </span>
                      <span className="text-xs text-slate-500">
                        {date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-300">
                    {amountSold.toLocaleString('es-MX', { maximumFractionDigits: 2 })} USDT
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400 text-xs font-mono">
                    <div className="flex flex-col items-end gap-1">
                      <span className="flex items-center gap-1">
                         ${item.data.buyPrice.toFixed(2)}
                      </span>
                      <span className="flex items-center gap-1">
                         ${item.data.sellPrice.toFixed(2)}
                      </span>
                    </div>
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
                    {isProfitable ? '+' : ''}${item.result.profitMXN.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      isProfitable 
                        ? 'bg-emerald-500/10 text-emerald-400' 
                        : 'bg-red-500/10 text-red-400'
                    }`}>
                      {isProfitable ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
                      {item.result.yieldPercent.toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => onRestore(item)}
                        title="Ver detalles / Cargar"
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(item.id)}
                        title="Eliminar"
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
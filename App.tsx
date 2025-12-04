import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { 
  ArrowRightLeft, Sparkles, Save, History as HistoryIcon, CheckCircle2, 
  RotateCcw, Download, Upload, LayoutDashboard, Calculator, Coins, Menu, X
} from 'lucide-react';
import { InputGroup } from './components/InputGroup';
import { ResultsDisplay } from './components/ResultsDisplay';
import { HistoryList } from './components/HistoryList';
import { LimitTracker } from './components/LimitTracker';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { analyzeTrade } from './services/geminiService';
import { DEFAULT_VALUES, BINANCE_MONTHLY_LIMIT_USD } from './constants';
import { CalculationResult, HistoryItem } from './types';

const App: React.FC = () => {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'calculator' | 'dashboard'>('calculator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // State for inputs
  const [initialMXN, setInitialMXN] = useState<string>(DEFAULT_VALUES.initialMXN.toString());
  const [buyPrice, setBuyPrice] = useState<string>(DEFAULT_VALUES.buyPrice.toString());
  const [sellPrice, setSellPrice] = useState<string>(DEFAULT_VALUES.sellPrice.toString());
  
  // New State for USDT Inventory (editable)
  const [usdtInventory, setUsdtInventory] = useState<string>(
    (DEFAULT_VALUES.initialMXN / DEFAULT_VALUES.buyPrice).toFixed(2)
  );

  // State for partial sale (string to handle typing)
  const [sellAmountInput, setSellAmountInput] = useState<string>("");
  // Track if user manually edited the sell amount to stop auto-updating
  const [isSellAmountManual, setIsSellAmountManual] = useState(false);

  // State for calculated results
  const [results, setResults] = useState<CalculationResult>({
    totalUsdtBought: 0,
    usdtSold: 0,
    remainingUSDT: 0,
    finalMXN: 0,
    profitMXN: 0,
    yieldPercent: 0,
  });

  // State for AI Analysis
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // State for Transaction History
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('p2p_history');
    return saved ? JSON.parse(saved) : [];
  });

  // State for Monthly Limit Tracking
  const [monthlyUsage, setMonthlyUsage] = useState<number>(0);
  const [monthlyLimit, setMonthlyLimit] = useState<number>(BINANCE_MONTHLY_LIMIT_USD); // Dynamic Limit
  const [referenceRate, setReferenceRate] = useState<number>(19.50); // Default reference rate

  // Notification state
  const [saveNotification, setSaveNotification] = useState<boolean>(false);
  
  // File input ref for import
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initialize & Reset Monthly Limit Logic ---
  useEffect(() => {
    const now = new Date();
    const currentMonthKey = `${now.getMonth()}-${now.getFullYear()}`;
    
    const savedStats = localStorage.getItem('p2p_monthly_stats');
    const savedRate = localStorage.getItem('p2p_ref_rate');
    const savedLimit = localStorage.getItem('p2p_monthly_limit');

    if (savedRate) {
      setReferenceRate(parseFloat(savedRate));
    }
    
    if (savedLimit) {
      setMonthlyLimit(parseFloat(savedLimit));
    }

    if (savedStats) {
      const parsedStats = JSON.parse(savedStats);
      if (parsedStats.monthKey === currentMonthKey) {
        setMonthlyUsage(parsedStats.usage);
      } else {
        // New month detected, reset usage
        setMonthlyUsage(0);
        localStorage.setItem('p2p_monthly_stats', JSON.stringify({ 
          monthKey: currentMonthKey, 
          usage: 0 
        }));
      }
    } else {
        // Initialize if empty
        localStorage.setItem('p2p_monthly_stats', JSON.stringify({ 
          monthKey: currentMonthKey, 
          usage: 0 
        }));
    }
  }, []);

  const updateMonthlyUsage = (amountSold: number) => {
    const now = new Date();
    const currentMonthKey = `${now.getMonth()}-${now.getFullYear()}`;
    const newUsage = monthlyUsage + amountSold;
    
    setMonthlyUsage(newUsage);
    localStorage.setItem('p2p_monthly_stats', JSON.stringify({ 
      monthKey: currentMonthKey, 
      usage: newUsage 
    }));
  };

  const handleRefRateChange = (val: string) => {
    const rate = parseFloat(val);
    if (!isNaN(rate)) {
      setReferenceRate(rate);
      localStorage.setItem('p2p_ref_rate', val);
    }
  };

  const handleLimitChange = (val: number) => {
    setMonthlyLimit(val);
    localStorage.setItem('p2p_monthly_limit', val.toString());
  };

  // --- Handlers for Bi-directional updates ---

  const handleMxnChange = (val: string) => {
    setInitialMXN(val);
    const mxn = parseFloat(val);
    const price = parseFloat(buyPrice);
    if (!isNaN(mxn) && !isNaN(price) && price > 0) {
      setUsdtInventory((mxn / price).toFixed(2));
    } else if (val === "") {
        setUsdtInventory("");
    }
  };

  const handleUsdtInventoryChange = (val: string) => {
    setUsdtInventory(val);
    const usdt = parseFloat(val);
    const price = parseFloat(buyPrice);
    if (!isNaN(usdt) && !isNaN(price)) {
      setInitialMXN((usdt * price).toFixed(2));
    } else if (val === "") {
        setInitialMXN("");
    }
  };

  const handleBuyPriceChange = (val: string) => {
    setBuyPrice(val);
    const price = parseFloat(val);
    const mxn = parseFloat(initialMXN);
    // Standard behavior: Keep Investment Constant, update Inventory Amount
    if (!isNaN(mxn) && !isNaN(price) && price > 0) {
      setUsdtInventory((mxn / price).toFixed(2));
    }
  };

  // Calculation Logic
  const calculate = useCallback(() => {
    const initial = parseFloat(initialMXN) || 0;
    const buy = parseFloat(buyPrice) || 0;
    const sell = parseFloat(sellPrice) || 0;
    const inventory = parseFloat(usdtInventory) || 0;
    
    // 1. Total Inventory (now comes directly from state)
    let totalUsdtBought = inventory;

    // 2. Determine Amount to Sell
    // If user hasn't manually edited, default to full inventory.
    let usdtToSell = 0;
    if (!isSellAmountManual) {
        usdtToSell = totalUsdtBought;
        // Update the display string only if not manual to keep it synced
        if (document.activeElement?.id !== 'sell-amount') {
           setSellAmountInput(totalUsdtBought > 0 ? totalUsdtBought.toFixed(2) : "");
        }
    } else {
        usdtToSell = parseFloat(sellAmountInput) || 0;
    }

    // 3. Calculate Results for THIS SPECIFIC SALE
    const finalMXN = usdtToSell * sell;
    const costOfSoldPortion = usdtToSell * buy; // Pro-rated cost
    const profitMXN = finalMXN - costOfSoldPortion;
    
    const remainingUSDT = totalUsdtBought - usdtToSell;
    
    // Yield based on the cost of what was sold
    const yieldPercent = costOfSoldPortion !== 0 ? (profitMXN / costOfSoldPortion) * 100 : 0;

    setResults({
      totalUsdtBought,
      usdtSold: usdtToSell,
      remainingUSDT,
      finalMXN,
      profitMXN,
      yieldPercent,
    });
  }, [initialMXN, buyPrice, sellPrice, usdtInventory, sellAmountInput, isSellAmountManual]);

  // Recalculate whenever inputs change
  useEffect(() => {
    calculate();
    if (aiAnalysis) setAiAnalysis(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMXN, buyPrice, sellPrice, usdtInventory, sellAmountInput]); 

  // Save history to local storage
  useEffect(() => {
    localStorage.setItem('p2p_history', JSON.stringify(history));
  }, [history]);

  // Helper to set max sell amount
  const setMaxSell = () => {
    setSellAmountInput(usdtInventory);
    setIsSellAmountManual(true); // Treat as manual so it doesn't auto-update if inv changes (optional preference, but safer)
  };

  const handleSellAmountChange = (val: string) => {
    setSellAmountInput(val);
    setIsSellAmountManual(true);
  };

  const handleReset = () => {
    setInitialMXN(DEFAULT_VALUES.initialMXN.toString());
    setBuyPrice(DEFAULT_VALUES.buyPrice.toString());
    setSellPrice(DEFAULT_VALUES.sellPrice.toString());
    setUsdtInventory((DEFAULT_VALUES.initialMXN / DEFAULT_VALUES.buyPrice).toFixed(2));
    setSellAmountInput("");
    setIsSellAmountManual(false);
  };

  // Handle AI Analysis
  const handleAnalyze = async () => {
    if (!process.env.API_KEY) {
      setAiAnalysis("API Key not found. Please set a valid API key.");
      return;
    }
    
    setIsAnalyzing(true);
    const data = {
      initialMXN: parseFloat(initialMXN) || 0,
      buyPrice: parseFloat(buyPrice) || 0,
      sellPrice: parseFloat(sellPrice) || 0,
      usdtToSell: results.usdtSold
    };
    
    const analysis = await analyzeTrade(data, results);
    setAiAnalysis(analysis);
    setIsAnalyzing(false);
  };

  // Handle Save Transaction and Update Inventory
  const handleSave = () => {
    // 1. Save to History
    const newItem: HistoryItem = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      data: {
        initialMXN: parseFloat(initialMXN) || 0,
        buyPrice: parseFloat(buyPrice) || 0,
        sellPrice: parseFloat(sellPrice) || 0,
        usdtToSell: results.usdtSold
      },
      result: results,
    };
    setHistory(prev => [newItem, ...prev]);

    // 2. Update Inventory (Deduct sold amount)
    const newInventoryUSDT = results.remainingUSDT;
    // We update the MXN Investment to reflect only what is left in inventory
    // Investment = Remaining Tokens * Original Buy Price
    const newInvestmentMXN = newInventoryUSDT * parseFloat(buyPrice);

    // Apply updates to state
    setUsdtInventory(newInventoryUSDT > 0.001 ? newInventoryUSDT.toFixed(2) : "0");
    setInitialMXN(newInventoryUSDT > 0.001 ? newInvestmentMXN.toFixed(2) : "0");

    // 3. Update Monthly Limit
    updateMonthlyUsage(results.usdtSold);

    // 4. Reset the "Sell Amount" input for the next trade
    setSellAmountInput("");
    setIsSellAmountManual(false);

    // 5. Show Notification
    setSaveNotification(true);
    setTimeout(() => setSaveNotification(false), 3000);
  };

  const handleDelete = (id: string) => setHistory(prev => prev.filter(item => item.id !== id));

  const handleRestore = (item: HistoryItem) => {
    setInitialMXN(item.data.initialMXN.toString());
    setBuyPrice(item.data.buyPrice.toString());
    setSellPrice(item.data.sellPrice.toString());
    // Also restore inventory derived from that historical data
    const restoredInventory = (item.data.initialMXN / item.data.buyPrice).toFixed(2);
    setUsdtInventory(restoredInventory);

    setSellAmountInput(item.data.usdtToSell.toString());
    setIsSellAmountManual(true);
    setActiveTab('calculator'); // Switch to calculator view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Export / Import Handlers ---

  const handleExportHistory = () => {
    if (history.length === 0) return;
    
    const dataStr = JSON.stringify(history, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `p2p_history_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const triggerImportClick = () => {
    if (fileInputRef.current) {
        fileInputRef.current.click();
    }
  };

  const handleImportHistory = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const content = e.target?.result as string;
            const parsedData = JSON.parse(content);

            if (Array.isArray(parsedData)) {
                // Merge Logic: Filter out duplicates based on ID, then append
                const existingIds = new Set(history.map(h => h.id));
                const newItems = parsedData.filter((item: HistoryItem) => !existingIds.has(item.id));
                
                if (newItems.length > 0) {
                    setHistory(prev => [...newItems, ...prev].sort((a, b) => b.timestamp - a.timestamp));
                    alert(`Se han importado ${newItems.length} registros exitosamente.`);
                } else {
                    alert('El archivo no contiene registros nuevos.');
                }
            } else {
                alert('Formato de archivo inválido. Se esperaba una lista de historial.');
            }
        } catch (err) {
            console.error(err);
            alert('Error al leer el archivo. Asegúrate de que sea un JSON válido.');
        }
        // Reset input so same file can be selected again if needed
        event.target.value = '';
    };
    reader.readAsText(file);
  };

  // Validation Logic
  const inventoryNum = parseFloat(usdtInventory) || 0;
  const sellNum = parseFloat(sellAmountInput) || 0;
  // Check if sell amount exceeds inventory (with a small epsilon for float precision, though string comparison handles most)
  const isOverInventory = sellNum > inventoryNum && sellNum > 0;
  const isSellEmpty = sellNum <= 0;

  // Chart Data: Compare Cost of Sold Goods vs Revenue
  const costOfSold = results.usdtSold * (parseFloat(buyPrice) || 0);
  const chartData = [
    { name: 'Costo Venta', amount: costOfSold },
    { name: 'Retorno', amount: results.finalMXN },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30 flex flex-col">
      
      {/* --- Web App Navbar --- */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 h-16 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          
          {/* Logo Section */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('calculator')}>
            <div className="bg-gradient-to-br from-indigo-500 to-cyan-500 p-2 rounded-lg shadow-lg shadow-indigo-500/20">
              <Coins className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              P2P Pro
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center bg-slate-800/50 rounded-lg p-1 border border-slate-700/50">
            <button
              onClick={() => setActiveTab('calculator')}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                activeTab === 'calculator' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Calculator size={14} />
              <span>Calculadora</span>
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                activeTab === 'dashboard' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <LayoutDashboard size={14} />
              <span>Dashboard</span>
            </button>
          </div>

          {/* Desktop Tools */}
          <div className="hidden md:flex items-center space-x-3">
             <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleImportHistory}
                className="hidden"
                accept=".json"
            />
            <button 
              onClick={handleExportHistory}
              disabled={history.length === 0}
              className="text-slate-400 hover:text-cyan-400 transition-colors p-2 rounded-full hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent"
              title="Exportar Datos"
            >
              <Download size={18} />
            </button>
            <button 
              onClick={triggerImportClick}
              className="text-slate-400 hover:text-cyan-400 transition-colors p-2 rounded-full hover:bg-slate-800"
              title="Importar Datos"
            >
              <Upload size={18} />
            </button>
            <div className="w-px h-5 bg-slate-700 mx-2"></div>
            <button 
              onClick={handleReset}
              className="text-slate-400 hover:text-indigo-400 transition-colors p-2 rounded-full hover:bg-slate-800"
              title="Reiniciar Todo"
            >
              <RotateCcw size={18} />
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
             <button 
               onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
               className="text-slate-300 hover:text-white p-2"
             >
               {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
             </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-4 space-y-4 shadow-2xl absolute w-full left-0 top-16 animate-fade-in z-40">
            <div className="flex flex-col space-y-2">
              <button
                onClick={() => { setActiveTab('calculator'); setMobileMenuOpen(false); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  activeTab === 'calculator' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Calculator size={18} />
                <span>Calculadora</span>
              </button>
              <button
                onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  activeTab === 'dashboard' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <LayoutDashboard size={18} />
                <span>Dashboard</span>
              </button>
            </div>
            
            <div className="border-t border-slate-800 pt-4 grid grid-cols-3 gap-2">
               <button 
                  onClick={handleExportHistory}
                  disabled={history.length === 0}
                  className="flex flex-col items-center justify-center p-3 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 disabled:opacity-50"
                >
                  <Download size={20} className="mb-1" />
                  <span className="text-xs">Exportar</span>
                </button>
                <button 
                  onClick={triggerImportClick}
                  className="flex flex-col items-center justify-center p-3 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700"
                >
                  <Upload size={20} className="mb-1" />
                  <span className="text-xs">Importar</span>
                </button>
                <button 
                  onClick={handleReset}
                  className="flex flex-col items-center justify-center p-3 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700"
                >
                  <RotateCcw size={20} className="mb-1" />
                  <span className="text-xs">Reset</span>
                </button>
            </div>
          </div>
        )}
      </nav>

      {/* --- Main Content Area --- */}
      <main className="flex-grow pt-24 pb-12 px-4 sm:px-6 lg:px-8 w-full max-w-7xl mx-auto">
        
        {activeTab === 'calculator' ? (
          <div className="animate-fade-in">
            {/* Page Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Calculadora de Arbitraje</h1>
              <p className="text-slate-400">Gestiona tu inventario, calcula márgenes y optimiza tus operaciones P2P.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
              
              {/* Left Column: Inputs */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                  <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                    <span className="w-1 h-6 bg-indigo-500 rounded-full mr-3"></span>
                    Compra (Inventario Actual)
                  </h2>
                  
                  <div className="space-y-4">
                    <InputGroup 
                      id="initial-mxn"
                      label="Inversión Inicial MXN (Restante)" 
                      value={initialMXN} 
                      onChange={handleMxnChange} 
                      suffix="MXN"
                      placeholder="Ej. 30817.35"
                    />

                    <InputGroup 
                        id="buy-price"
                        label="Precio Compra (MXN/USDT)" 
                        value={buyPrice} 
                        onChange={handleBuyPriceChange} 
                        suffix="MXN"
                        placeholder="17.55"
                    />

                    <div className="pt-2">
                      <InputGroup 
                          id="usdt-inventory"
                          label="Total USDT en Inventario"
                          value={usdtInventory}
                          onChange={handleUsdtInventoryChange}
                          suffix="USDT"
                          placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="my-6 border-t border-slate-800"></div>

                  <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                    <span className="w-1 h-6 bg-emerald-500 rounded-full mr-3"></span>
                    Venta Parcial
                  </h2>

                  <div className="space-y-4">
                      <div className="relative">
                          <InputGroup 
                              id="sell-amount"
                              label="Cantidad a Vender (USDT)" 
                              value={sellAmountInput} 
                              onChange={handleSellAmountChange} 
                              suffix="USDT"
                              placeholder="0.00"
                              error={isOverInventory ? `Máximo disponible: ${inventoryNum.toLocaleString('es-MX', { maximumFractionDigits: 2 })} USDT` : undefined}
                          />
                          <button 
                              onClick={setMaxSell}
                              className="absolute right-12 top-[30px] p-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded border border-slate-600 transition-colors z-10"
                          >
                              MÁX
                          </button>
                      </div>

                      <InputGroup 
                        id="sell-price"
                        label="Precio Venta (MXN/USDT)" 
                        value={sellPrice} 
                        onChange={setSellPrice} 
                        suffix="MXN"
                        placeholder="18.15"
                      />

                    <div className="bg-slate-800/50 rounded-lg p-3 text-sm text-slate-400 flex justify-between items-center">
                        <span>Spread:</span>
                        <span className={`font-mono font-medium ${(parseFloat(sellPrice) - parseFloat(buyPrice)) > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          ${(parseFloat(sellPrice) - parseFloat(buyPrice)).toFixed(2)}
                        </span>
                    </div>
                  </div>
                </div>

                {/* AI Analysis Button */}
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl">
                  <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-white flex items-center">
                        <Sparkles className="w-5 h-5 text-amber-400 mr-2" />
                        Gemini AI Advisor
                      </h3>
                  </div>
                  
                  {aiAnalysis ? (
                    <div className="animate-fade-in">
                      <p className="text-slate-300 text-sm leading-relaxed italic border-l-2 border-amber-500 pl-4 py-1">
                        "{aiAnalysis}"
                      </p>
                      <button 
                        onClick={() => handleAnalyze()}
                        className="mt-4 text-xs text-slate-500 hover:text-white transition-colors"
                      >
                        Regenerar análisis
                      </button>
                    </div>
                  ) : (
                    <button 
                        onClick={handleAnalyze}
                        disabled={isAnalyzing || parseFloat(initialMXN) <= 0}
                        className="w-full py-3 px-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-white font-medium shadow-lg shadow-orange-900/20 transition-all flex items-center justify-center"
                    >
                      {isAnalyzing ? (
                        <span className="flex items-center">
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Analizando...
                        </span>
                      ) : (
                        "Analizar Oportunidad con IA"
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: Results & Visualization */}
              <div className="lg:col-span-7 space-y-6">

                {/* Monthly Limit Tracker Widget */}
                <LimitTracker 
                  limit={monthlyLimit}
                  currentUsage={monthlyUsage}
                  exchangeRate={referenceRate}
                  onRateChange={handleRefRateChange}
                  onLimitChange={handleLimitChange}
                />
                
                <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-6 rounded-2xl shadow-xl h-full flex flex-col relative">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                    <h2 className="text-xl font-semibold text-white flex items-center">
                      <span className="w-1 h-6 bg-cyan-500 rounded-full mr-3"></span>
                      Resultado de esta Venta
                    </h2>
                    
                    <div className="flex items-center space-x-3 w-full md:w-auto">
                      {saveNotification && (
                        <span className="text-emerald-400 text-sm flex items-center animate-fade-in">
                          <CheckCircle2 size={16} className="mr-1" /> Inventario actualizado
                        </span>
                      )}
                      <button
                        onClick={handleSave}
                        disabled={isOverInventory || isSellEmpty}
                        className={`flex-1 md:flex-none flex items-center justify-center space-x-2 text-sm px-4 py-2 rounded-lg transition-all border font-medium ${
                          isOverInventory || isSellEmpty
                            ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 hover:border-indigo-400 shadow-lg shadow-indigo-500/20'
                        }`}
                        title="Guardar transacción y descontar del inventario"
                      >
                        <Save size={16} />
                        <span>Confirmar y Actualizar</span>
                      </button>
                    </div>
                  </div>
                  
                  <ResultsDisplay results={results} />

                  <div className="mt-8 flex-grow min-h-[250px] relative grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                        <h3 className="text-sm font-medium text-slate-500 mb-4 uppercase tracking-wider">Flujo de Caja (Venta Actual)</h3>
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} width={70} />
                            <Tooltip 
                                cursor={{fill: 'rgba(255,255,255,0.05)'}}
                                contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                                formatter={(value: number) => [`$${value.toLocaleString('es-MX', {minimumFractionDigits: 2})}`, 'Monto']}
                            />
                            <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={30}>
                                {chartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={index === 0 ? '#6366f1' : (results.profitMXN >= 0 ? '#10b981' : '#ef4444')} />
                                ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                    </div>
                    
                    <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30 flex flex-col justify-center items-center text-center">
                        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Inventario Restante</h4>
                        <div className={`text-2xl font-bold mb-1 ${results.remainingUSDT < 0 ? 'text-red-400' : 'text-white'}`}>
                            {results.remainingUSDT.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <span className="text-xs text-indigo-400 font-medium">USDT</span>
                        <div className="w-full h-1 bg-slate-700 mt-4 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-500 ${results.remainingUSDT < 0 ? 'bg-red-500' : 'bg-indigo-500'}`}
                              style={{ width: `${results.totalUsdtBought > 0 ? Math.min(Math.max((results.remainingUSDT / results.totalUsdtBought) * 100, 0), 100) : 0}%` }}
                            ></div>
                        </div>
                        <span className="text-[10px] text-slate-500 mt-2">
                            {results.totalUsdtBought > 0 ? Math.max(((results.remainingUSDT / results.totalUsdtBought) * 100), 0).toFixed(1) : 0}% en cartera
                        </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Separator */}
            <div className="w-full border-t border-slate-800/60 my-16"></div>

            {/* History Section */}
            <div className="mb-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-6">
                  <div>
                      <h2 className="text-2xl font-bold text-white flex items-center mb-2">
                      <HistoryIcon className="w-6 h-6 text-indigo-400 mr-3" />
                      Historial de Ventas
                      </h2>
                      <p className="text-slate-400 text-sm">
                          Registro detallado de todas tus operaciones finalizadas.
                      </p>
                  </div>
              </div>

              <HistoryList 
                history={history} 
                onRestore={handleRestore} 
                onDelete={handleDelete} 
              />
            </div>
          </div>
        ) : (
          /* Dashboard View */
          <div className="animate-fade-in">
             <div className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Dashboard Financiero</h1>
              <p className="text-slate-400">Visualiza el rendimiento de tus operaciones y crecimiento de capital.</p>
            </div>
            <AnalyticsDashboard history={history} />
          </div>
        )}
      </main>

      {/* --- Footer --- */}
      <footer className="border-t border-slate-800 bg-slate-900/30 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
           <div className="flex justify-center items-center space-x-2 mb-4 opacity-50">
              <ArrowRightLeft size={16} />
              <span className="text-sm font-semibold">P2P Pro Calculator</span>
           </div>
           <p className="text-slate-500 text-sm">
             &copy; {new Date().getFullYear()} P2P Pro. Todos los cálculos son estimaciones. Opera bajo tu propio riesgo.
           </p>
        </div>
      </footer>

    </div>
  );
};

export default App;
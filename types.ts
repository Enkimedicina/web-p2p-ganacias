export interface TradeData {
  initialMXN: number;
  buyPrice: number;
  sellPrice: number;
  usdtToSell: number; // New field for partial sales
}

export interface CalculationResult {
  totalUsdtBought: number; // Total inventory
  usdtSold: number; // Amount being sold
  remainingUSDT: number; // Leftover
  finalMXN: number; // Revenue from this sale
  profitMXN: number; // Profit from this sale
  yieldPercent: number; // Yield %
}

export interface AIAnalysisResponse {
  analysis: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  data: TradeData;
  result: CalculationResult;
}
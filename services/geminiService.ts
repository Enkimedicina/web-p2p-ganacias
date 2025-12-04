import { GoogleGenAI, Type } from "@google/genai";
import { TradeData, CalculationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeTrade = async (
  data: TradeData,
  result: CalculationResult
): Promise<string> => {
  try {
    const prompt = `
      Act as a senior financial analyst. I just completed a P2P crypto arbitrage trade (MXN to USDT and back).
      
      Here are the details:
      - Initial Investment: $${data.initialMXN.toFixed(2)} MXN
      - Buy Price: $${data.buyPrice.toFixed(2)} MXN/USDT
      - Sell Price: $${data.sellPrice.toFixed(2)} MXN/USDT
      - Spread: $${(data.sellPrice - data.buyPrice).toFixed(2)} MXN
      
      Results:
      - Net Profit: $${result.profitMXN.toFixed(2)} MXN
      - ROI/Yield: ${result.yieldPercent.toFixed(2)}%
      
      Please provide a very concise, 2-sentence analysis of this trade. Focus on whether the spread was healthy and if the ROI is competitive for a high-frequency P2P trade. Do not use markdown formatting.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        maxOutputTokens: 100,
        temperature: 0.7,
      },
    });

    return response.text || "No analysis available.";
  } catch (error) {
    console.error("Error analyzing trade:", error);
    return "Unable to generate AI analysis at this time. Please check your connection or API key.";
  }
};
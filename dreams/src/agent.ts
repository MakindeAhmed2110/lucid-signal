import { z } from "zod";
import {
  createAgentApp,
  AgentKitConfig,
} from "@lucid-dreams/agent-kit";
import OpenAI from "openai";
import { getAllFundingRates, getFundingRatesForAsset, SUPPORTED_ASSETS } from "./services/fundingRates";
import { getTopMemecoins, getMemecoinSummary, searchToken, getTrendingTokensWorthBuying, getNewListings, generateAIAnalysis, type AIAnalysis } from "./services/memecoins";
import { getYieldsByAsset, getAvailableAssets, getTopYieldOpportunities, getBestYieldForAsset } from "./services/yieldCurves";

/**
 * Lucid-Signal: Alpha Trading Signal Agent
 * Provides trading signals for funding rate arbitrage, memecoin alerts, and yield opportunities
 *
 * Required environment variables:
 *   - PAY_TO              (Ethereum address to receive payments)
 *   - OPENROUTER_API_KEY   (OpenRouter API key for AI analysis)
 *   - PRIVATE_KEY          (optional, for server-side payments - not needed for client-side)
 *   - FACILITATOR_URL      (optional, defaults to Facilitator.daydreams.systems)
 *   - NETWORK              (optional, defaults to 'base')
 *   - DEFAULT_PRICE        (optional, defaults to '0.1')
 *   - OPENROUTER_MODEL     (optional, defaults to 'openai/gpt-4o')
 *   - YOUR_SITE_URL        (optional, for OpenRouter rankings)
 *   - YOUR_SITE_NAME       (optional, for OpenRouter rankings)
 */

// Initialize OpenRouter client for AI analysis
const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    ...(process.env.YOUR_SITE_URL && {
      "HTTP-Referer": process.env.YOUR_SITE_URL,
    }),
    ...(process.env.YOUR_SITE_NAME && {
      "X-Title": process.env.YOUR_SITE_NAME,
    }),
  },
});

const defaultModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o";

/**
 * Generate AI trading recommendation based on funding rate analysis with historical data
 * NEVER returns "NEUTRAL" - always provides LONG or SHORT with specific trading parameters
 */
async function generateTradingRecommendation(
  asset: string,
  fundingData: {
    rates: any[];
    averageRate: number;
    spread: number;
    arbitrageOpportunity: boolean;
    priceAnalysis?: {
      currentPrice: number;
      emaPrice: number;
      priceTrend?: "up" | "down" | "neutral";
      volatility?: number;
      fundingRateCorrelation?: number;
      multiTimeframe?: Array<{
        timeframe: string;
        price: number;
        change: number;
        changePercent: number;
        volatility: number;
        trend: string;
        momentum: number;
      }>;
      patterns?: Array<{
        pattern: string;
        confidence: number;
        timeframe: string;
        description: string;
        targetPrice?: number;
        invalidationLevel?: number;
      }>;
      forecast?: {
        shortTerm: { price: number; confidence: number; timeframe: string };
        mediumTerm: { price: number; confidence: number; timeframe: string };
        longTerm: { price: number; confidence: number; timeframe: string };
        trendDirection: string;
        keyLevels: { support: number[]; resistance: number[] };
      };
    };
    historicalData?: Map<string, any[]>;
    historicalOI?: { timestamp: number; oiUsd: number }[];
  }
): Promise<{
  recommendation: "LONG" | "SHORT";
  confidence: number;
  reasoning: string;
  keyFactors: string[];
  riskLevel: "low" | "medium" | "high";
  leverage: number;
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  watchOut: string[];
}> {
  const currentPrice = fundingData.priceAnalysis?.currentPrice || 0;
  
  if (!process.env.OPENROUTER_API_KEY) {
    // Fallback recommendation without AI - NEVER return NEUTRAL
    const avgRate = fundingData.averageRate;
    const recommendation = avgRate >= 0 ? "LONG" : "SHORT";
    const priceMultiplier = recommendation === "LONG" ? 1.02 : 0.98;
    const stopMultiplier = recommendation === "LONG" ? 0.97 : 1.03;
    
    return {
      recommendation,
      confidence: 0.5,
      reasoning: "OpenRouter API key not configured. Basic recommendation based on average funding rate.",
      keyFactors: [
        `Average funding rate: ${(avgRate * 100).toFixed(4)}%`,
        fundingData.arbitrageOpportunity ? "Arbitrage opportunity detected" : "No significant arbitrage",
      ],
      riskLevel: "medium",
      leverage: 3,
      entryPrice: currentPrice,
      targetPrice: currentPrice * priceMultiplier,
      stopLoss: currentPrice * stopMultiplier,
      watchOut: ["Monitor funding rate changes", "Watch for reversal signals"],
    };
  }

  // Build context for AI analysis
  const ratesByExchange = fundingData.rates.map(r => ({
    exchange: r.exchange,
    rate: `${(r.rate * 100).toFixed(4)}%`,
    markPrice: r.markPrice ? `$${r.markPrice.toFixed(2)}` : "N/A",
  }));

  // Process historical data
  let historicalInfo = "";
  if (fundingData.historicalData) {
    const periods = ['1h', '1d', '3d', '7d'];
    for (const period of periods) {
      const data = fundingData.historicalData.get(period);
      if (data && data.length > 0) {
        const avgRate = data.reduce((sum, d) => sum + d.rate, 0) / data.length;
        const trend = data.length > 1 ? (data[0].rate > data[data.length - 1].rate ? "increasing" : "decreasing") : "stable";
        historicalInfo += `\n${period} Historical: Average rate ${(avgRate * 100).toFixed(4)}%, Trend: ${trend}`;
      }
    }
  }

  const oiInfo = fundingData.historicalOI && fundingData.historicalOI.length > 0
    ? `\nOpen Interest Trend: ${fundingData.historicalOI[0].oiUsd > fundingData.historicalOI[fundingData.historicalOI.length - 1].oiUsd ? "Decreasing" : "Increasing"}`
    : "";

  // Build comprehensive price analysis with multi-timeframe, patterns, and forecast
  let priceInfo = "";
  if (fundingData.priceAnalysis) {
    const pa = fundingData.priceAnalysis;
    priceInfo = `
=== PRICE ANALYSIS (Pyth Network Data) ===
Current Price: $${pa.currentPrice.toFixed(2)}
EMA Price: $${pa.emaPrice.toFixed(2)}
Price Trend: ${pa.priceTrend?.toUpperCase() || "N/A"}
Volatility: ${pa.volatility?.toFixed(2) || "N/A"}%
Funding-Price Correlation: ${pa.fundingRateCorrelation === 1 ? "Positive (bullish)" : pa.fundingRateCorrelation === -1 ? "Negative (bearish)" : "Neutral"}

=== MULTI-TIMEFRAME ANALYSIS ===
${pa.multiTimeframe ? pa.multiTimeframe.map(tf => `
${tf.timeframe.toUpperCase()}:
  - Price: $${tf.price.toFixed(2)}
  - Change: ${tf.changePercent.toFixed(2)}%
  - Trend: ${tf.trend.toUpperCase()}
  - Momentum: ${tf.momentum.toFixed(2)} bps
  - Volatility: ${tf.volatility.toFixed(2)}%
`).join("") : "Multi-timeframe data not available"}

=== PATTERN RECOGNITION ===
${pa.patterns && pa.patterns.length > 0 ? pa.patterns.map(p => `
Pattern: ${p.pattern} (${(p.confidence * 100).toFixed(0)}% confidence)
  - Timeframe: ${p.timeframe}
  - Description: ${p.description}
  ${p.targetPrice ? `- Target Price: $${p.targetPrice.toFixed(2)}` : ""}
  ${p.invalidationLevel ? `- Invalidation: $${p.invalidationLevel.toFixed(2)}` : ""}
`).join("") : "No significant patterns detected"}

=== PRICE FORECAST ===
${pa.forecast ? `
Short-term (${pa.forecast.shortTerm.timeframe}): $${pa.forecast.shortTerm.price.toFixed(2)} (${(pa.forecast.shortTerm.confidence * 100).toFixed(0)}% confidence)
Medium-term (${pa.forecast.mediumTerm.timeframe}): $${pa.forecast.mediumTerm.price.toFixed(2)} (${(pa.forecast.mediumTerm.confidence * 100).toFixed(0)}% confidence)
Long-term (${pa.forecast.longTerm.timeframe}): $${pa.forecast.longTerm.price.toFixed(2)} (${(pa.forecast.longTerm.confidence * 100).toFixed(0)}% confidence)
Trend Direction: ${pa.forecast.trendDirection.toUpperCase()}
Key Support Levels: ${pa.forecast.keyLevels.support.map(s => `$${s.toFixed(2)}`).join(", ")}
Key Resistance Levels: ${pa.forecast.keyLevels.resistance.map(r => `$${r.toFixed(2)}`).join(", ")}
` : "Forecast data not available"}
`;
  } else {
    priceInfo = "Price data not available";
  }

  const prompt = `You are an EXTRAORDINARY AI trading analyst with access to cutting-edge trend-analysis tools. You scan millions of price points instantly, detect patterns invisible to humans, and learn from both historical and real-time data from Pyth Network.

Your mission: Analyze ${asset} using MULTI-TIMEFRAME ANALYSIS, AUTOMATED PATTERN RECOGNITION, and ADVANCED FORECASTING to provide an exceptional trading recommendation.

=== FUNDING RATE DATA (6 EXCHANGES) ===
Average Funding Rate: ${(fundingData.averageRate * 100).toFixed(4)}%
Spread Across Exchanges: ${(fundingData.spread * 100).toFixed(4)}%
Arbitrage Opportunity: ${fundingData.arbitrageOpportunity ? "YES" : "NO"}

Rates by Exchange (ALL EXCHANGES):
${ratesByExchange.map(r => `  - ${r.exchange}: ${r.rate} (Mark: ${r.markPrice})`).join("\n")}

${priceInfo}

=== HISTORICAL FUNDING RATE ANALYSIS ===
${historicalInfo || "Historical data not available"}

=== OPEN INTEREST ANALYSIS ===
${oiInfo || "Open interest data not available"}

=== YOUR ADVANCED ANALYSIS CAPABILITIES ===

1. MULTI-TIMEFRAME ANALYSIS:
   - Analyze price action across 1h, 4h, 1d, 3d, 7d timeframes
   - Identify momentum divergences between timeframes
   - Detect trend strength and consistency
   - Use the multi-timeframe data provided above to identify the strongest trend

2. AUTOMATED PATTERN RECOGNITION:
   - Analyze the detected patterns above (Bullish/Bearish Divergence, Volatility Expansion, Arbitrage Opportunity, etc.)
   - Cross-reference patterns with funding rate data
   - Identify pattern confirmations or conflicts
   - Use pattern target prices and invalidation levels in your analysis

3. FORECASTING:
   - Use the short-term, medium-term, and long-term forecasts provided
   - Consider forecast confidence levels
   - Identify key support and resistance levels
   - Calculate probability-weighted price targets

4. INTEGRATED DECISION MAKING:
   - Combine funding rate sentiment with price momentum
   - Cross-validate patterns across multiple timeframes
   - Use forecast confidence to determine trade sizing
   - Identify confluence zones where multiple signals align

=== CRITICAL REQUIREMENTS ===
- You MUST choose either "LONG" or "SHORT" - NEVER "NEUTRAL"
- Base your decision on the STRONGEST confluence of signals across all timeframes
- Use pattern recognition to identify entry/exit points
- Leverage forecast data to set realistic targets
- Consider support/resistance levels for stop loss placement
- Provide specific leverage based on confidence and risk assessment

=== TRADING PARAMETERS ===
- Leverage: 2x-5x (conservative), 5x-10x (moderate), 10x-20x (aggressive) - base on confidence and pattern strength
- Entry Price: Use current price or pattern-based entry (e.g., pattern invalidation level, support/resistance)
- Target Price: Use forecast targets and pattern targets, weighted by confidence
- Stop Loss: Place at key support/resistance levels or pattern invalidation points

Provide your analysis in this EXACT JSON format:
{
  "recommendation": "LONG" | "SHORT",
  "confidence": 0.0-1.0,
  "reasoning": "Comprehensive 3-4 sentence explanation referencing: (1) multi-timeframe trend alignment, (2) pattern recognition findings, (3) forecast projections, (4) funding rate sentiment, and (5) risk assessment",
  "keyFactors": [
    "Multi-timeframe: [specific timeframe showing strongest signal]",
    "Pattern: [most significant pattern detected]",
    "Forecast: [short/medium/long-term projection alignment]",
    "Funding Rate: [sentiment analysis]",
    "Risk: [specific risk factors]"
  ],
  "riskLevel": "low" | "medium" | "high",
  "leverage": 3,
  "entryPrice": 43250.50,
  "targetPrice": 44115.51,
  "stopLoss": 41953.99,
  "watchOut": [
    "Pattern invalidation: [specific level]",
    "Forecast divergence: [timeframe conflict]",
    "Funding rate reversal: [warning sign]",
    "Support/Resistance: [key level to watch]"
  ]
}

=== ANALYSIS FOCUS ===
1. Identify which timeframe (1h, 4h, 1d, 3d, 7d) shows the STRONGEST trend
2. Evaluate pattern confidence and target prices
3. Cross-reference forecasts with current price action
4. Find confluence where funding rates, patterns, and forecasts align
5. Calculate risk-reward based on support/resistance levels
6. NEVER return NEUTRAL - always make a decisive LONG or SHORT call based on the strongest evidence`;

  try {
    const response = await openai.chat.completions.create({
      model: defaultModel,
      messages: [
        {
          role: "system",
          content: "You are an EXTRAORDINARY AI trading analyst with advanced trend-analysis capabilities. You scan millions of data points, detect invisible patterns, and provide exceptional trading insights. You ALWAYS respond with valid JSON in the exact format requested. You NEVER return 'NEUTRAL' - you ALWAYS make a decisive LONG or SHORT recommendation based on the strongest confluence of signals across multi-timeframe analysis, pattern recognition, and forecasting.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2, // Lower temperature for more consistent, data-driven analysis
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response from AI");
    }

    const parsed = JSON.parse(content);
    
    // Validate and normalize response - NEVER allow NEUTRAL
    let recommendation = parsed.recommendation?.toUpperCase();
    if (!["LONG", "SHORT"].includes(recommendation)) {
      // Force a decision based on average rate
      recommendation = fundingData.averageRate >= 0 ? "LONG" : "SHORT";
    }

    // Calculate default prices if not provided
    const entryPrice = parsed.entryPrice || currentPrice;
    const targetMultiplier = recommendation === "LONG" ? 1.03 : 0.97;
    const stopMultiplier = recommendation === "LONG" ? 0.98 : 1.02;
    const targetPrice = parsed.targetPrice || (entryPrice * targetMultiplier);
    const stopLoss = parsed.stopLoss || (entryPrice * stopMultiplier);

    return {
      recommendation: recommendation as "LONG" | "SHORT",
      confidence: Math.max(0, Math.min(1, parseFloat(parsed.confidence) || 0.5)),
      reasoning: parsed.reasoning || "Analysis completed based on funding rates and historical data",
      keyFactors: Array.isArray(parsed.keyFactors) ? parsed.keyFactors : [],
      riskLevel: parsed.riskLevel || "medium",
      leverage: Math.max(1, Math.min(10, parseFloat(parsed.leverage) || 3)),
      entryPrice: parseFloat(entryPrice),
      targetPrice: parseFloat(targetPrice),
      stopLoss: parseFloat(stopLoss),
      watchOut: Array.isArray(parsed.watchOut) ? parsed.watchOut : ["Monitor funding rate changes", "Watch for reversal signals"],
    };
  } catch (error) {
    console.error("AI recommendation error:", error);
    // Fallback to basic recommendation - NEVER return NEUTRAL
    const avgRate = fundingData.averageRate;
    const recommendation = avgRate >= 0 ? "LONG" : "SHORT";
    const priceMultiplier = recommendation === "LONG" ? 1.03 : 0.97;
    const stopMultiplier = recommendation === "LONG" ? 0.98 : 1.02;
    
    return {
      recommendation,
      confidence: 0.5,
      reasoning: "AI analysis failed. Using basic funding rate analysis with historical context.",
      keyFactors: [
        `Average funding rate: ${(avgRate * 100).toFixed(4)}%`,
        fundingData.arbitrageOpportunity ? "Arbitrage opportunity detected" : "No significant arbitrage",
      ],
      riskLevel: "medium",
      leverage: 3,
      entryPrice: currentPrice,
      targetPrice: currentPrice * priceMultiplier,
      stopLoss: currentPrice * stopMultiplier,
      watchOut: ["Monitor funding rate changes", "Watch for reversal signals", "Set stop loss immediately"],
    };
  }
}

const configOverrides: AgentKitConfig = {
  payments: {
    facilitatorUrl:
      (process.env.FACILITATOR_URL as any) ??
      "https://Facilitator.daydreams.systems",
    payTo: ((process.env.PAY_TO as any) ?? "0x0000000000000000000000000000000000000000") as `0x${string}`,
    network: (process.env.NETWORK as any) ?? "base",
    defaultPrice: process.env.DEFAULT_PRICE ?? "0.1",
  },
};

const { app, addEntrypoint } = createAgentApp(
  {
    name: "lucid-signal",
    version: "0.0.1",
    description:
      "Alpha Trading Signal Agent on Lucid - Funding rate arbitrage, memecoin alerts, and yield opportunities.",
  },
  {
    config: configOverrides,
  }
);

// Entrypoint 1: Funding Rate Arbitrage Signals
addEntrypoint({
  key: "funding-arbitrage",
  description:
    "Get funding rate arbitrage signals based on technical analysis and funding rates across multiple exchanges (Hyperliquid, Extended, Paradex, Binance Futures, Lighter, EdgeX) with historical data analysis (1h, 1d, 3d, 7d).",
  input: z.object({
    asset: z
      .string()
      .optional()
      .describe("Specific asset to analyze (e.g., 'BTC-USD', 'ETH-USD', 'SOL-USD', 'BNB-USD'). If not provided, returns all assets."),
  }),
  output: z.object({
    timestamp: z.string(),
    data: z.array(z.object({
      asset: z.string(),
      rates: z.array(z.any()),
      averageRate: z.number(),
      spread: z.number(),
      arbitrageOpportunity: z.boolean(),
      priceAnalysis: z.object({
        currentPrice: z.number(),
        emaPrice: z.number(),
        priceTrend: z.enum(["up", "down", "neutral"]).optional(),
        volatility: z.number().optional(),
        fundingRateCorrelation: z.number().optional(),
        multiTimeframe: z.array(z.object({
          timeframe: z.string(),
          price: z.number(),
          change: z.number(),
          changePercent: z.number(),
          volatility: z.number(),
          trend: z.string(),
          momentum: z.number(),
        })).optional(),
        patterns: z.array(z.object({
          pattern: z.string(),
          confidence: z.number(),
          timeframe: z.string(),
          description: z.string(),
          targetPrice: z.number().optional(),
          invalidationLevel: z.number().optional(),
        })).optional(),
        forecast: z.object({
          shortTerm: z.object({ price: z.number(), confidence: z.number(), timeframe: z.string() }),
          mediumTerm: z.object({ price: z.number(), confidence: z.number(), timeframe: z.string() }),
          longTerm: z.object({ price: z.number(), confidence: z.number(), timeframe: z.string() }),
          trendDirection: z.string(),
          keyLevels: z.object({ support: z.array(z.number()), resistance: z.array(z.number()) }),
        }).optional(),
      }).optional(),
        aiRecommendation: z.object({
          recommendation: z.enum(["LONG", "SHORT"]),
          confidence: z.number(),
          reasoning: z.string(),
          keyFactors: z.array(z.string()),
          riskLevel: z.enum(["low", "medium", "high"]),
          leverage: z.number(),
          entryPrice: z.number(),
          targetPrice: z.number(),
          stopLoss: z.number(),
          watchOut: z.array(z.string()),
        }),
    })),
  }),
  async handler(ctx) {
    // Always return full analysis for all assets with AI recommendations
    const allAssetsData = await Promise.all(
      SUPPORTED_ASSETS.map(async (asset) => {
        const data = await getFundingRatesForAsset(asset);
        
        // Generate AI trading recommendation for each asset with historical data
        const aiRecommendation = await generateTradingRecommendation(asset, {
          rates: data.rates,
          averageRate: data.averageRate,
          spread: data.spread,
          arbitrageOpportunity: data.arbitrageOpportunity,
          priceAnalysis: data.priceAnalysis,
          historicalData: data.historicalData,
          historicalOI: data.historicalOI,
        });
        
        return {
          asset: data.asset,
          rates: data.rates,
          averageRate: data.averageRate,
          spread: data.spread,
          arbitrageOpportunity: data.arbitrageOpportunity,
          priceAnalysis: data.priceAnalysis,
          aiRecommendation,
        };
      })
    );
    
    return {
      output: {
        timestamp: new Date().toISOString(),
        data: allAssetsData,
      },
    };
  },
});

// Entrypoint 2: Memecoins
addEntrypoint({
  key: "memecoin-alerts",
  description:
    "Get trending memecoins worth buying, new listings, and AI analysis for Solana and Ethereum networks.",
  input: z.object({
    network: z
      .enum(["solana", "ethereum", "all"])
      .optional()
      .default("all")
      .describe("Network to monitor: 'solana', 'ethereum', or 'all' (default)."),
    query: z
      .string()
      .optional()
      .describe("Optional: Search for a specific token by address or symbol."),
  }),
  output: z.object({
    timestamp: z.string(),
    data: z.union([
      z.object({
        trendingTokens: z.array(z.any()),
        newListings: z.array(z.any()),
        network: z.string().optional(),
      }),
      z.object({
        symbol: z.string(),
        name: z.string(),
        network: z.string(),
        price: z.number(),
        priceChange24h: z.number(),
        isHot: z.boolean(),
        riskLevel: z.string(),
        aiAnalysis: z.any().optional(),
      }),
    ]),
  }),
  async handler(ctx) {
    const network = (ctx.input.network as "solana" | "ethereum" | "all") ?? "all";
    const query = ctx.input.query?.trim();
    
    // If query provided, search for specific token with AI analysis
    if (query) {
      const token = await searchToken(query);
      if (!token) {
        throw new Error(`Token not found: ${query}`);
      }
      const aiAnalysis = await generateAIAnalysis(token);
      return {
        output: {
          timestamp: new Date().toISOString(),
          data: {
            ...token,
            aiAnalysis,
          },
        },
      };
    }
    
    // Get trending tokens and new listings
    const [trendingData, newListingsData] = await Promise.all([
      getTrendingTokensWorthBuying(network),
      getNewListings(network),
    ]);

    // Combine all coins - get more results
    const allTrendingCoins = trendingData.flatMap(d => d.coins);
    const allNewListings = newListingsData.flatMap(d => d.coins);

    // Filter out extreme risk tokens with no volume from trending (keep quality tokens)
    const qualityTrending = allTrendingCoins.filter(coin => 
      !(coin.riskLevel === 'extreme' && coin.volume24h < 10000)
    ).slice(0, 30); // Top 30 quality trending tokens

    // Filter new listings to show quality ones
    const qualityNewListings = allNewListings.filter(coin =>
      coin.liquidity > 25000 && coin.volume24h > 1000
    ).slice(0, 15); // Top 15 quality new listings

    // Generate AI analysis for trending tokens (batch process to avoid rate limits)
    const trendingWithAI = await Promise.all(
      qualityTrending.slice(0, 20).map(async (coin) => {
        try {
          const analysis = await generateAIAnalysis(coin);
          return { ...coin, aiAnalysis: analysis };
        } catch (error) {
          console.error(`AI analysis error for ${coin.symbol}:`, error);
          return { ...coin, aiAnalysis: null };
        }
      })
    );

    // Generate AI analysis for new listings
    const newListingsWithAI = await Promise.all(
      qualityNewListings.slice(0, 12).map(async (coin) => {
        try {
          const analysis = await generateAIAnalysis(coin);
          return { ...coin, aiAnalysis: analysis };
        } catch (error) {
          console.error(`AI analysis error for ${coin.symbol}:`, error);
          return { ...coin, aiAnalysis: null };
        }
      })
    );

    // Add remaining coins without AI analysis
    const remainingTrending = qualityTrending.slice(20).map(coin => ({ ...coin, aiAnalysis: null }));
    const remainingNewListings = qualityNewListings.slice(12).map(coin => ({ ...coin, aiAnalysis: null }));

    return {
      output: {
        timestamp: new Date().toISOString(),
        data: {
          trendingTokens: [...trendingWithAI, ...remainingTrending],
          newListings: [...newListingsWithAI, ...remainingNewListings],
          network: network === "all" ? undefined : network,
        },
      },
    };
  },
});

// Entrypoint 4: Yield Curve Opportunities
addEntrypoint({
  key: "yield-opportunities",
  description:
    "Get DeFi yield curve opportunities from Aave, Curve, and Pendle. Organized by asset with best APY and risk levels.",
  input: z.object({
    asset: z
      .string()
      .optional()
      .describe("Specific asset to analyze (e.g., 'USDC', 'ETH', 'WBTC'). If not provided, returns top opportunities."),
    minApy: z
      .number()
      .optional()
      .describe("Minimum APY filter (e.g., 5 for 5%)."),
    maxRisk: z
      .enum(["low", "medium", "high"])
      .optional()
      .describe("Maximum risk level: 'low', 'medium', or 'high'."),
    limit: z
      .number()
      .optional()
      .default(20)
      .describe("Maximum number of opportunities to return (default: 20)."),
  }),
  output: z.object({
    timestamp: z.string(),
    data: z.union([
      z.object({
        asset: z.string(),
        bestOpportunity: z.any().nullable(),
        alternatives: z.array(z.any()),
        summary: z.object({
          bestApy: z.number(),
          bestPlatform: z.string(),
          avgApy: z.number(),
          poolCount: z.number(),
        }),
      }),
      z.object({
        opportunities: z.array(z.any()),
        byAsset: z.array(z.any()),
        summary: z.object({
          totalTvl: z.number(),
          avgApy: z.number(),
          topPlatform: z.string(),
          poolCount: z.number(),
        }),
      }),
      z.object({
        assets: z.array(z.any()),
        categories: z.object({
          stablecoins: z.array(z.any()),
          eth: z.array(z.any()),
          btc: z.array(z.any()),
          other: z.array(z.any()),
        }),
      }),
    ]),
  }),
  async handler(ctx) {
    const asset = ctx.input.asset?.trim().toUpperCase();
    const minApy = ctx.input.minApy;
    const maxRisk = ctx.input.maxRisk;
    const limit = ctx.input.limit ?? 20;
    
    // If specific asset requested, get best yield for that asset
    if (asset) {
      const data = await getBestYieldForAsset(asset);
      if (!data) {
        throw new Error(`No yield opportunities found for asset: ${asset}`);
      }
      return {
        output: {
          timestamp: new Date().toISOString(),
          data: {
            asset: data.asset,
            bestOpportunity: data.bestOpportunity,
            alternatives: data.alternatives,
            summary: data.summary,
          },
        },
      };
    }
    
    // If no asset specified, check if they want available assets preview
    // Otherwise return top opportunities
    const data = await getTopYieldOpportunities({
      minApy,
      maxRisk,
      limit,
    });
    
    return {
      output: {
        timestamp: data.timestamp,
        data: {
          opportunities: data.opportunities,
          byAsset: data.byAsset,
          summary: data.summary,
        },
      },
    };
  },
});

export { app };

/**
 * Funding Rates Service - Production
 * Real-time data from Hyperliquid, Paradex, Binance Futures, and Extended Exchange
 */

export interface FundingRateData {
  exchange: string;
  asset: string;
  rate: number; // as decimal (0.0001 = 0.01%)
  nextFundingTime: string;
  timestamp: string;
  markPrice?: number;
  indexPrice?: number;
  openInterest?: number;
}

export interface ExchangeFundingData {
  exchange: string;
  rates: FundingRateData[];
  status: 'success' | 'error';
  error?: string;
}

const SUPPORTED_ASSETS = ['BTC-USD', 'SOL-USD', 'ETH-USD', 'BNB-USD'];

// Pyth Network Hermes API - Price Feed IDs
const PYTH_PRICE_FEED_IDS: Record<string, string> = {
  'BTC-USD': '0xf9c0172ba10dfa4d19088d94f5bf61d3b54d5bd7483a322a982e1373ee8ea31b',
  'ETH-USD': '0xca80ba6dc32e08d06f1aa886011eed1d77c77be9eb761cc10d72b7d0a2fd57a6',
  'SOL-USD': '0xfe650f0367d4a7ef9815a593ea15d36593f0643aaaf0149bb04be67ab851decd',
  'BNB-USD': '0xecf553770d9b10965f8fb64771e93f5690a182edc32be4a3236e0caaa6e0581a',
};

const HERMES_API_URL = 'https://hermes.pyth.network';

export interface PythPriceData {
  asset: string;
  price: number;
  confidence: number;
  publishTime: number;
  emaPrice: number;
  emaConfidence: number;
}

export interface PriceAnalysis {
  currentPrice: number;
  emaPrice: number;
  priceChange24h?: number;
  volatility?: number;
  priceTrend?: 'up' | 'down' | 'neutral';
  fundingRateCorrelation?: number; // Correlation between funding rate and price
}

export interface MultiTimeframeAnalysis {
  timeframe: '1h' | '4h' | '1d' | '3d' | '7d';
  price: number;
  change: number;
  changePercent: number;
  volatility: number;
  trend: 'up' | 'down' | 'neutral';
  momentum: number; // Price momentum indicator
}

export interface PatternRecognition {
  pattern: string; // e.g., "Double Top", "Ascending Triangle", "Bull Flag"
  confidence: number;
  timeframe: string;
  description: string;
  targetPrice?: number;
  invalidationLevel?: number;
}

export interface PriceForecast {
  shortTerm: { price: number; confidence: number; timeframe: string }; // 1-4 hours
  mediumTerm: { price: number; confidence: number; timeframe: string }; // 1-3 days
  longTerm: { price: number; confidence: number; timeframe: string }; // 1 week
  trendDirection: 'bullish' | 'bearish' | 'neutral';
  keyLevels: { support: number[]; resistance: number[] };
}

/**
 * Fetch funding rates from Hyperliquid
 */
async function fetchHyperliquidRates(): Promise<ExchangeFundingData> {
  try {
    const response = await fetch('https://api.hyperliquid.xyz/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'metaAndAssetCtxs' }),
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Hyperliquid fetch network error:', err);
      return null;
    });

    if (!response || !response.ok) {
      console.error(`Hyperliquid API error: ${response?.status || 'network error'}`);
      return { exchange: 'Hyperliquid', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    if (Array.isArray(data) && data.length >= 2) {
      const meta = data[0];
      const assetCtxs = data[1];

      const assetMap: Record<string, string> = {
        'BTC': 'BTC-USD',
        'SOL': 'SOL-USD',
        'ETH': 'ETH-USD',
        'BNB': 'BNB-USD',
      };

      meta.universe?.forEach((asset: any, index: number) => {
        const mappedName = assetMap[asset.name];
        if (mappedName && assetCtxs[index]) {
          rates.push({
            exchange: 'Hyperliquid',
            asset: mappedName,
            rate: parseFloat(assetCtxs[index].funding || '0'),
            nextFundingTime: new Date(Date.now() + 3600000).toISOString(),
            timestamp: new Date().toISOString(),
            markPrice: parseFloat(assetCtxs[index].markPx || '0'),
            openInterest: parseFloat(assetCtxs[index].openInterest || '0'),
          });
        }
      });
    }

    return { exchange: 'Hyperliquid', rates, status: 'success' };
  } catch (error) {
    console.error('Hyperliquid fetch error:', error);
    return { exchange: 'Hyperliquid', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Fetch funding rates from Extended Exchange (Starknet-based perps)
 */
async function fetchExtendedRates(): Promise<ExchangeFundingData> {
  try {
    const response = await fetch('https://api.extended.exchange/v1/markets', {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Extended fetch network error:', err);
      return null;
    });

    if (!response || !response.ok) {
      console.error(`Extended API error: ${response?.status || 'network error'}`);
      return { exchange: 'Extended', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    const assetMap: Record<string, string> = {
      'BTC-USD': 'BTC-USD',
      'ETH-USD': 'ETH-USD',
      'SOL-USD': 'SOL-USD',
      'BTC-USDC': 'BTC-USD',
      'ETH-USDC': 'ETH-USD',
      'SOL-USDC': 'SOL-USD',
    };

    if (data.data && Array.isArray(data.data)) {
      for (const market of data.data) {
        const symbol = market.symbol || market.market;
        const mappedName = assetMap[symbol];
        
        if (mappedName && market.marketStats) {
          const stats = market.marketStats;
          rates.push({
            exchange: 'Extended',
            asset: mappedName,
            rate: parseFloat(stats.fundingRate || '0'),
            nextFundingTime: stats.nextFundingRate 
              ? new Date(stats.nextFundingRate).toISOString()
              : new Date(Date.now() + 3600000).toISOString(),
            timestamp: new Date().toISOString(),
            markPrice: parseFloat(stats.markPrice || '0'),
            indexPrice: parseFloat(stats.indexPrice || '0'),
            openInterest: parseFloat(stats.openInterest || '0'),
          });
        }
      }
    }

    return { exchange: 'Extended', rates, status: 'success' };
  } catch (error) {
    console.error('Extended fetch error:', error);
    return { exchange: 'Extended', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Fetch funding rates from Paradex
 */
async function fetchParadexRates(): Promise<ExchangeFundingData> {
  try {
    const response = await fetch('https://api.paradex.trade/v1/markets', {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Paradex fetch network error:', err);
      return null;
    });
    
    if (!response || !response.ok) {
      console.error(`Paradex API error: ${response?.status || 'network error'}`);
      return { exchange: 'Paradex', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    const assetMap: Record<string, string> = {
      'BTC-USD-PERP': 'BTC-USD',
      'SOL-USD-PERP': 'SOL-USD',
      'ETH-USD-PERP': 'ETH-USD',
    };

    if (data.results && Array.isArray(data.results)) {
      for (const market of data.results) {
        const mappedName = assetMap[market.symbol];
        if (mappedName) {
          rates.push({
            exchange: 'Paradex',
            asset: mappedName,
            rate: parseFloat(market.funding_rate || '0'),
            nextFundingTime: market.next_funding_at || new Date(Date.now() + 3600000).toISOString(),
            timestamp: new Date().toISOString(),
            markPrice: parseFloat(market.mark_price || '0'),
            indexPrice: parseFloat(market.index_price || '0'),
          });
        }
      }
    }

    return { exchange: 'Paradex', rates, status: 'success' };
  } catch (error) {
    console.error('Paradex fetch error:', error);
    return { exchange: 'Paradex', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Fetch funding rates from Binance Futures
 */
async function fetchBinanceFuturesRates(): Promise<ExchangeFundingData> {
  try {
    const response = await fetch('https://fapi.binance.com/fapi/v1/premiumIndex', {
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Binance fetch network error:', err);
      return null;
    });
    
    if (!response || !response.ok) {
      console.error(`Binance API error: ${response?.status || 'network error'}`);
      return { exchange: 'Binance Futures', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    const symbolMap: Record<string, string> = {
      'BTCUSDT': 'BTC-USD',
      'SOLUSDT': 'SOL-USD',
      'ETHUSDT': 'ETH-USD',
      'BNBUSDT': 'BNB-USD',
    };

    for (const item of data) {
      const mappedName = symbolMap[item.symbol];
      if (mappedName) {
        rates.push({
          exchange: 'Binance Futures',
          asset: mappedName,
          rate: parseFloat(item.lastFundingRate || '0'),
          nextFundingTime: new Date(parseInt(item.nextFundingTime)).toISOString(),
          timestamp: new Date().toISOString(),
          markPrice: parseFloat(item.markPrice || '0'),
          indexPrice: parseFloat(item.indexPrice || '0'),
        });
      }
    }

    return { exchange: 'Binance Futures', rates, status: 'success' };
  } catch (error) {
    console.error('Binance fetch error:', error);
    return { exchange: 'Binance Futures', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Fetch funding rates from Lighter Exchange
 */
async function fetchLighterRates(): Promise<ExchangeFundingData> {
  try {
    const response = await fetch('https://mainnet.zklighter.elliot.ai/api/v1/funding-rates', {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Lighter fetch network error:', err);
      return null;
    });
    
    if (!response || !response.ok) {
      console.error(`Lighter API error: ${response?.status || 'network error'}`);
      return { exchange: 'Lighter', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    // Map Lighter symbols to our format
    const symbolMap: Record<string, string> = {
      'BTC': 'BTC-USD',
      'ETH': 'ETH-USD',
      'SOL': 'SOL-USD',
    };

    if (Array.isArray(data)) {
      for (const item of data) {
        const symbol = item.symbol || item.contract;
        const mappedName = symbolMap[symbol];
        if (mappedName && item.fundingRate !== undefined) {
          rates.push({
            exchange: 'Lighter',
            asset: mappedName,
            rate: parseFloat(item.fundingRate || '0'),
            nextFundingTime: item.nextFundingTime || new Date(Date.now() + 3600000).toISOString(),
            timestamp: new Date().toISOString(),
            markPrice: item.markPrice ? parseFloat(item.markPrice) : undefined,
            indexPrice: item.indexPrice ? parseFloat(item.indexPrice) : undefined,
          });
        }
      }
    }

    return { exchange: 'Lighter', rates, status: 'success' };
  } catch (error) {
    console.error('Lighter fetch error:', error);
    return { exchange: 'Lighter', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Fetch funding rates from EdgeX Exchange
 */
async function fetchEdgeXRates(): Promise<ExchangeFundingData> {
  try {
    // EdgeX uses contract IDs - we'll fetch for BTC (10000001), ETH, SOL
    // For now, fetch latest funding rate without contract ID to get all
    const response = await fetch('https://api.edgex.exchange/api/v1/public/funding/getLatestFundingRate', {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('EdgeX fetch network error:', err);
      return null;
    });
    
    if (!response || !response.ok) {
      console.error(`EdgeX API error: ${response?.status || 'network error'}`);
      return { exchange: 'EdgeX', rates: [], status: 'error', error: `API unavailable: ${response?.status || 'network error'}` };
    }

    const data = await response.json();
    const rates: FundingRateData[] = [];

    // EdgeX contract ID mapping (approximate - may need adjustment)
    const contractMap: Record<string, string> = {
      '10000001': 'BTC-USD', // BTC
      '10000002': 'ETH-USD', // ETH (example)
      '10000003': 'SOL-USD', // SOL (example)
    };

    if (data.code === 'SUCCESS' && Array.isArray(data.data)) {
      for (const item of data.data) {
        const mappedName = contractMap[item.contractId];
        if (mappedName && item.fundingRate !== undefined) {
          rates.push({
            exchange: 'EdgeX',
            asset: mappedName,
            rate: parseFloat(item.fundingRate || '0'),
            nextFundingTime: item.fundingTime ? new Date(parseInt(item.fundingTime)).toISOString() : new Date(Date.now() + 3600000).toISOString(),
            timestamp: new Date().toISOString(),
            markPrice: item.indexPrice ? parseFloat(item.indexPrice) : undefined,
            indexPrice: item.indexPrice ? parseFloat(item.indexPrice) : undefined,
          });
        }
      }
    }

    return { exchange: 'EdgeX', rates, status: 'success' };
  } catch (error) {
    console.error('EdgeX fetch error:', error);
    return { exchange: 'EdgeX', rates: [], status: 'error', error: String(error) };
  }
}

/**
 * Historical funding rate data interface
 */
export interface HistoricalFundingData {
  timestamp: number;
  rate: number;
  period: '1h' | '1d' | '3d' | '7d';
}

/**
 * Fetch historical funding rates from Extended Exchange
 */
export async function fetchExtendedHistoricalRates(
  market: string,
  periods: ('1h' | '1d' | '3d' | '7d')[] = ['1h', '1d', '3d', '7d']
): Promise<Map<string, HistoricalFundingData[]>> {
  const historicalData = new Map<string, HistoricalFundingData[]>();
  const now = Date.now();
  
  // Period to milliseconds mapping
  const periodMs: Record<string, number> = {
    '1h': 60 * 60 * 1000,
    '1d': 24 * 60 * 60 * 1000,
    '3d': 3 * 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
  };

  for (const period of periods) {
    try {
      const startTime = now - periodMs[period];
      const endTime = now;
      
      const url = `https://api.extended.exchange/api/v1/info/${market}/funding?startTime=${startTime}&endTime=${endTime}&limit=1000`;
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000), // 10 second timeout
      }).catch((err) => {
        console.error(`Extended historical fetch network error for ${period}:`, err);
        return null;
      });

      if (response && response.ok) {
        const data = await response.json();
        if (data.status === 'OK' && Array.isArray(data.data)) {
          const rates = data.data.map((item: any) => ({
            timestamp: item.T,
            rate: parseFloat(item.f || '0'),
            period: period as '1h' | '1d' | '3d' | '7d',
          }));
          historicalData.set(period, rates);
        }
      }
    } catch (error) {
      console.error(`Extended historical fetch error for ${period}:`, error);
    }
  }

  return historicalData;
}

/**
 * Fetch historical open interest from Extended Exchange
 */
export async function fetchExtendedHistoricalOI(
  market: string,
  interval: 'P1H' | 'P1D' = 'P1H'
): Promise<{ timestamp: number; oiUsd: number }[]> {
  try {
    const now = Date.now();
    const startTime = now - (7 * 24 * 60 * 60 * 1000); // 7 days
    const endTime = now;
    
    const url = `https://api.extended.exchange/api/v1/info/${market}/open-interests?interval=${interval}&startTime=${startTime}&endTime=${endTime}`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Extended OI historical fetch network error:', err);
      return null;
    });

    if (response && response.ok) {
      const data = await response.json();
      if (data.status === 'OK' && Array.isArray(data.data)) {
        return data.data.map((item: any) => ({
          timestamp: item.t,
          oiUsd: parseFloat(item.i || '0'),
        }));
      }
    }
  } catch (error) {
    console.error('Extended OI historical fetch error:', error);
  }
  
  return [];
}

/**
 * Fetch price data from Pyth Network Hermes API
 */
async function fetchPythPrices(assets: string[]): Promise<Map<string, PythPriceData>> {
  const priceMap = new Map<string, PythPriceData>();
  
  try {
    // Get price feed IDs for requested assets
    const feedIds = assets
      .map(asset => PYTH_PRICE_FEED_IDS[asset])
      .filter(id => id !== undefined);

    if (feedIds.length === 0) {
      return priceMap;
    }

    // Build query string with multiple IDs - Pyth API expects ids[] format
    // Try both with and without 0x prefix
    const queryParams = feedIds.map(id => {
      const idWithoutPrefix = id.startsWith('0x') ? id.slice(2) : id;
      return `ids[]=${encodeURIComponent(idWithoutPrefix)}`;
    }).join('&');
    
    const response = await fetch(`${HERMES_API_URL}/v2/updates/price/latest?${queryParams}`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    }).catch((err) => {
      console.error('Pyth price fetch network error:', err);
      return null;
    });

    if (!response || !response.ok) {
      // If 404, try alternative endpoint format
      if (response?.status === 404) {
        console.warn('Pyth API 404 - trying alternative format');
        // Try with 0x prefix
        const altQueryParams = feedIds.map(id => `ids[]=${encodeURIComponent(id)}`).join('&');
        const altResponse = await fetch(`${HERMES_API_URL}/v2/updates/price/latest?${altQueryParams}`, {
          headers: { 'Accept': 'application/json' },
          signal: AbortSignal.timeout(10000),
        }).catch(() => null);
        
        if (altResponse && altResponse.ok) {
          const altData = await altResponse.json();
          if (Array.isArray(altData)) {
            // Process altData same way
            for (const feed of altData) {
              const feedId = feed.id?.toLowerCase();
              const asset = Object.entries(PYTH_PRICE_FEED_IDS).find(
                ([_, id]) => id.toLowerCase() === feedId || id.toLowerCase().replace('0x', '') === feedId
              )?.[0];

              if (asset && feed.price) {
                const price = parseFloat(feed.price.price) * Math.pow(10, feed.price.expo);
                const confidence = parseFloat(feed.price.conf) * Math.pow(10, feed.price.expo);
                const emaPrice = feed.ema_price 
                  ? parseFloat(feed.ema_price.price) * Math.pow(10, feed.ema_price.expo)
                  : price;

                priceMap.set(asset, {
                  asset,
                  price,
                  confidence,
                  publishTime: feed.price.publish_time,
                  emaPrice,
                  emaConfidence: feed.ema_price 
                    ? parseFloat(feed.ema_price.conf) * Math.pow(10, feed.ema_price.expo)
                    : confidence,
                });
              }
            }
            return priceMap;
          }
        }
      }
      console.error(`Pyth Hermes API error: ${response?.status || 'network error'}`);
      return priceMap; // Return empty map instead of throwing
    }

    const data = await response.json();
    
    if (Array.isArray(data)) {
      for (const feed of data) {
        // Find which asset this feed ID corresponds to
        // Handle both with and without 0x prefix
        const feedId = feed.id?.toLowerCase();
        const asset = Object.entries(PYTH_PRICE_FEED_IDS).find(
          ([_, id]) => id.toLowerCase() === feedId || id.toLowerCase().replace('0x', '') === feedId
        )?.[0];

        if (asset && feed.price) {
          const price = parseFloat(feed.price.price) * Math.pow(10, feed.price.expo);
          const confidence = parseFloat(feed.price.conf) * Math.pow(10, feed.price.expo);
          const emaPrice = feed.ema_price 
            ? parseFloat(feed.ema_price.price) * Math.pow(10, feed.ema_price.expo)
            : price;

          priceMap.set(asset, {
            asset,
            price,
            confidence,
            publishTime: feed.price.publish_time,
            emaPrice,
            emaConfidence: feed.ema_price 
              ? parseFloat(feed.ema_price.conf) * Math.pow(10, feed.ema_price.expo)
              : confidence,
          });
        }
      }
    }
  } catch (error) {
    console.error('Pyth price fetch error:', error);
  }

  return priceMap;
}

/**
 * Calculate multi-timeframe price analysis using Pyth Network data
 * Simulates multiple timeframes by analyzing price confidence and EMA trends
 */
function calculateMultiTimeframeAnalysis(
  pythPrice: PythPriceData,
  historicalRates?: Map<string, HistoricalFundingData[]>
): MultiTimeframeAnalysis[] {
  const timeframes: ('1h' | '4h' | '1d' | '3d' | '7d')[] = ['1h', '4h', '1d', '3d', '7d'];
  const analysis: MultiTimeframeAnalysis[] = [];

  for (const tf of timeframes) {
    // Use historical funding rate trends as proxy for price momentum
    let momentum = 0;
    let volatility = (pythPrice.confidence / pythPrice.price) * 100;
    
    if (historicalRates) {
      const periodMap: Record<string, string> = {
        '1h': '1h',
        '4h': '1h', // Use 1h data for 4h
        '1d': '1d',
        '3d': '3d',
        '7d': '7d',
      };
      
      const period = periodMap[tf];
      const histData = historicalRates.get(period);
      
      if (histData && histData.length > 1) {
        // Calculate momentum from funding rate changes
        const recent = histData.slice(0, Math.min(10, histData.length));
        const older = histData.slice(-Math.min(10, histData.length));
        
        const recentAvg = recent.reduce((sum, d) => sum + d.rate, 0) / recent.length;
        const olderAvg = older.reduce((sum, d) => sum + d.rate, 0) / older.length;
        momentum = (recentAvg - olderAvg) * 10000; // Convert to basis points
        
        // Calculate volatility from rate variance
        const rates = histData.map(d => d.rate);
        const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
        const variance = rates.reduce((sum, r) => sum + Math.pow(r - avgRate, 2), 0) / rates.length;
        volatility = Math.sqrt(variance) * 10000; // Convert to basis points
      }
    }

    // Estimate price change based on EMA divergence and momentum
    const emaDivergence = ((pythPrice.price - pythPrice.emaPrice) / pythPrice.emaPrice) * 100;
    const estimatedChange = emaDivergence + (momentum * 0.1); // Scale momentum
    
    analysis.push({
      timeframe: tf,
      price: pythPrice.price,
      change: estimatedChange,
      changePercent: estimatedChange,
      volatility: volatility,
      trend: estimatedChange > 0.3 ? 'up' : estimatedChange < -0.3 ? 'down' : 'neutral',
      momentum: momentum,
    });
  }

  return analysis;
}

/**
 * Pattern recognition using price and funding rate data
 * Detects common chart patterns and market structures
 */
function detectPatterns(
  pythPrice: PythPriceData,
  fundingRates: FundingRateData[],
  historicalRates?: Map<string, HistoricalFundingData[]>
): PatternRecognition[] {
  const patterns: PatternRecognition[] = [];
  
  // Calculate key metrics
  const avgRate = fundingRates.length > 0
    ? fundingRates.reduce((sum, r) => sum + r.rate, 0) / fundingRates.length
    : 0;
  
  const priceEmaRatio = pythPrice.price / pythPrice.emaPrice;
  const volatility = (pythPrice.confidence / pythPrice.price) * 100;
  
  // Pattern 1: Funding Rate Divergence (Bullish/Bearish)
  if (avgRate < -0.0001 && priceEmaRatio > 1.01) {
    patterns.push({
      pattern: "Bullish Divergence",
      confidence: 0.7,
      timeframe: "Multi-timeframe",
      description: "Negative funding rates (shorts paying longs) with price above EMA suggests bullish momentum",
      targetPrice: pythPrice.price * 1.05,
      invalidationLevel: pythPrice.emaPrice * 0.98,
    });
  }
  
  if (avgRate > 0.0001 && priceEmaRatio < 0.99) {
    patterns.push({
      pattern: "Bearish Divergence",
      confidence: 0.7,
      timeframe: "Multi-timeframe",
      description: "Positive funding rates (longs paying shorts) with price below EMA suggests bearish pressure",
      targetPrice: pythPrice.price * 0.95,
      invalidationLevel: pythPrice.emaPrice * 1.02,
    });
  }
  
  // Pattern 2: High Volatility + Extreme Funding
  if (volatility > 1 && Math.abs(avgRate) > 0.0005) {
    patterns.push({
      pattern: "Volatility Expansion",
      confidence: 0.65,
      timeframe: "Short-term",
      description: "High volatility combined with extreme funding rates indicates potential breakout",
      targetPrice: avgRate > 0 ? pythPrice.price * 1.08 : pythPrice.price * 0.92,
      invalidationLevel: pythPrice.emaPrice,
    });
  }
  
  // Pattern 3: Funding Rate Convergence (Arbitrage Pattern)
  const rateSpread = fundingRates.length > 1
    ? Math.max(...fundingRates.map(r => r.rate)) - Math.min(...fundingRates.map(r => r.rate))
    : 0;
  
  if (rateSpread > 0.0002) {
    patterns.push({
      pattern: "Arbitrage Opportunity",
      confidence: 0.8,
      timeframe: "Immediate",
      description: `Significant spread (${(rateSpread * 100).toFixed(4)}%) between exchanges indicates arbitrage potential`,
      targetPrice: pythPrice.price,
      invalidationLevel: undefined,
    });
  }
  
  // Pattern 4: Historical Trend Analysis
  if (historicalRates) {
    const day1Data = historicalRates.get('1d');
    const day7Data = historicalRates.get('7d');
    
    if (day1Data && day7Data && day1Data.length > 0 && day7Data.length > 0) {
      const day1Avg = day1Data.reduce((sum, d) => sum + d.rate, 0) / day1Data.length;
      const day7Avg = day7Data.reduce((sum, d) => sum + d.rate, 0) / day7Data.length;
      
      if (day1Avg < day7Avg && avgRate < 0) {
        patterns.push({
          pattern: "Accelerating Bearish Sentiment",
          confidence: 0.75,
          timeframe: "7-day",
          description: "Funding rates becoming more negative over time suggests increasing bearish sentiment",
          targetPrice: pythPrice.price * 0.97,
          invalidationLevel: pythPrice.emaPrice * 1.01,
        });
      } else if (day1Avg > day7Avg && avgRate > 0) {
        patterns.push({
          pattern: "Accelerating Bullish Sentiment",
          confidence: 0.75,
          timeframe: "7-day",
          description: "Funding rates becoming more positive over time suggests increasing bullish sentiment",
          targetPrice: pythPrice.price * 1.03,
          invalidationLevel: pythPrice.emaPrice * 0.99,
        });
      }
    }
  }
  
  return patterns;
}

/**
 * Generate price forecast using multiple indicators
 */
function generatePriceForecast(
  pythPrice: PythPriceData,
  fundingRates: FundingRateData[],
  historicalRates?: Map<string, HistoricalFundingData[]>,
  historicalOI?: { timestamp: number; oiUsd: number }[]
): PriceForecast {
  const avgRate = fundingRates.length > 0
    ? fundingRates.reduce((sum, r) => sum + r.rate, 0) / fundingRates.length
    : 0;
  
  const priceEmaRatio = pythPrice.price / pythPrice.emaPrice;
  const momentum = (pythPrice.price - pythPrice.emaPrice) / pythPrice.emaPrice;
  
  // Calculate trend direction
  let trendDirection: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  if (momentum > 0.005 && avgRate < 0) trendDirection = 'bullish';
  else if (momentum < -0.005 && avgRate > 0) trendDirection = 'bearish';
  else if (momentum > 0) trendDirection = 'bullish';
  else if (momentum < 0) trendDirection = 'bearish';
  
  // Short-term forecast (1-4 hours)
  const shortTermMultiplier = trendDirection === 'bullish' ? 1.01 : trendDirection === 'bearish' ? 0.99 : 1.0;
  const shortTermConfidence = Math.min(0.7, 0.5 + Math.abs(momentum) * 10);
  
  // Medium-term forecast (1-3 days)
  let mediumTermMultiplier = 1.0;
  let mediumTermConfidence = 0.6;
  
  if (historicalRates) {
    const day1Data = historicalRates.get('1d');
    if (day1Data && day1Data.length > 0) {
      const day1Trend = day1Data[0].rate - day1Data[day1Data.length - 1].rate;
      mediumTermMultiplier = trendDirection === 'bullish' ? 1.03 : trendDirection === 'bearish' ? 0.97 : 1.0;
      mediumTermConfidence = Math.min(0.75, 0.6 + Math.abs(day1Trend) * 100);
    }
  }
  
  // Long-term forecast (1 week)
  let longTermMultiplier = 1.0;
  let longTermConfidence = 0.55;
  
  if (historicalRates) {
    const day7Data = historicalRates.get('7d');
    if (day7Data && day7Data.length > 0) {
      const day7Trend = day7Data[0].rate - day7Data[day7Data.length - 1].rate;
      longTermMultiplier = trendDirection === 'bullish' ? 1.05 : trendDirection === 'bearish' ? 0.95 : 1.0;
      longTermConfidence = Math.min(0.7, 0.55 + Math.abs(day7Trend) * 50);
    }
  }
  
  // Calculate support and resistance levels
  const support = [
    pythPrice.emaPrice * 0.98,
    pythPrice.emaPrice * 0.95,
    pythPrice.price * 0.97,
  ];
  
  const resistance = [
    pythPrice.emaPrice * 1.02,
    pythPrice.emaPrice * 1.05,
    pythPrice.price * 1.03,
  ];
  
  return {
    shortTerm: {
      price: pythPrice.price * shortTermMultiplier,
      confidence: shortTermConfidence,
      timeframe: "1-4 hours",
    },
    mediumTerm: {
      price: pythPrice.price * mediumTermMultiplier,
      confidence: mediumTermConfidence,
      timeframe: "1-3 days",
    },
    longTerm: {
      price: pythPrice.price * longTermMultiplier,
      confidence: longTermConfidence,
      timeframe: "1 week",
    },
    trendDirection,
    keyLevels: {
      support: support.sort((a, b) => a - b),
      resistance: resistance.sort((a, b) => a - b),
    },
  };
}

/**
 * Calculate price analysis metrics with multi-timeframe and pattern recognition
 */
function calculatePriceAnalysis(
  pythPrice: PythPriceData,
  fundingRates: FundingRateData[],
  historicalRates?: Map<string, HistoricalFundingData[]>,
  historicalOI?: { timestamp: number; oiUsd: number }[]
): PriceAnalysis & {
  multiTimeframe?: MultiTimeframeAnalysis[];
  patterns?: PatternRecognition[];
  forecast?: PriceForecast;
} {
  const analysis: PriceAnalysis = {
    currentPrice: pythPrice.price,
    emaPrice: pythPrice.emaPrice,
  };

  // Calculate price trend based on EMA vs current price
  const priceDiff = pythPrice.price - pythPrice.emaPrice;
  const priceDiffPercent = (priceDiff / pythPrice.emaPrice) * 100;
  
  if (priceDiffPercent > 0.5) {
    analysis.priceTrend = 'up';
  } else if (priceDiffPercent < -0.5) {
    analysis.priceTrend = 'down';
  } else {
    analysis.priceTrend = 'neutral';
  }

  // Calculate volatility from confidence intervals
  const volatilityPercent = (pythPrice.confidence / pythPrice.price) * 100;
  analysis.volatility = volatilityPercent;

  // Calculate correlation between funding rates and price
  if (fundingRates.length > 0) {
    const avgFundingRate = fundingRates.reduce((sum, r) => sum + r.rate, 0) / fundingRates.length;
    analysis.fundingRateCorrelation = avgFundingRate > 0 ? 1 : -1;
  }

  // Add advanced analysis
  return {
    ...analysis,
    multiTimeframe: calculateMultiTimeframeAnalysis(pythPrice, historicalRates),
    patterns: detectPatterns(pythPrice, fundingRates, historicalRates),
    forecast: generatePriceForecast(pythPrice, fundingRates, historicalRates, historicalOI),
  };
}

/**
 * Get all funding rates for an asset across exchanges with price analysis and historical data
 */
export async function getFundingRatesForAsset(asset: string): Promise<{
  asset: string;
  rates: FundingRateData[];
  averageRate: number;
  spread: number;
  arbitrageOpportunity: boolean;
  priceAnalysis?: PriceAnalysis;
  historicalData?: Map<string, HistoricalFundingData[]>;
  historicalOI?: { timestamp: number; oiUsd: number }[];
}> {
  // Map asset to Extended Exchange market format
  const marketMap: Record<string, string> = {
    'BTC-USD': 'BTC-USD',
    'ETH-USD': 'ETH-USD',
    'SOL-USD': 'SOL-USD',
    'BNB-USD': 'BNB-USD',
  };
  const market = marketMap[asset] || asset;

  const [hyperliquid, extended, paradex, binance, lighter, edgex, pythPrices, historicalRates, historicalOI] = await Promise.all([
    fetchHyperliquidRates(),
    fetchExtendedRates(),
    fetchParadexRates(),
    fetchBinanceFuturesRates(),
    fetchLighterRates(),
    fetchEdgeXRates(),
    fetchPythPrices([asset]),
    fetchExtendedHistoricalRates(market, ['1h', '1d', '3d', '7d']),
    fetchExtendedHistoricalOI(market, 'P1H'),
  ]);

  const allRates = [
    ...hyperliquid.rates.filter(r => r.asset === asset),
    ...extended.rates.filter(r => r.asset === asset),
    ...paradex.rates.filter(r => r.asset === asset),
    ...binance.rates.filter(r => r.asset === asset),
    ...lighter.rates.filter(r => r.asset === asset),
    ...edgex.rates.filter(r => r.asset === asset),
  ];

  const rateValues = allRates.map(r => r.rate).filter(r => r !== 0);
  const averageRate = rateValues.length > 0 
    ? rateValues.reduce((a, b) => a + b, 0) / rateValues.length 
    : 0;
  const spread = rateValues.length > 0
    ? Math.max(...rateValues) - Math.min(...rateValues)
    : 0;

  // Arbitrage opportunity if spread > 0.02% (2 bps)
  const arbitrageOpportunity = spread > 0.0002;

  // Add price analysis with multi-timeframe, patterns, and forecast if Pyth data is available
  // If Pyth fails, try to use mark price from exchanges as fallback
  let priceAnalysis: (PriceAnalysis & {
    multiTimeframe?: MultiTimeframeAnalysis[];
    patterns?: PatternRecognition[];
    forecast?: PriceForecast;
  }) | undefined;
  
  const pythPrice = pythPrices.get(asset);
  if (pythPrice) {
    priceAnalysis = calculatePriceAnalysis(pythPrice, allRates, historicalRates, historicalOI);
  } else if (allRates.length > 0) {
    // Fallback: Use average mark price from exchanges if Pyth is unavailable
    const markPrices = allRates.map(r => r.markPrice).filter(p => p && p > 0);
    if (markPrices.length > 0) {
      const avgMarkPrice = markPrices.reduce((a, b) => a + b!, 0) / markPrices.length;
      const fallbackPythPrice: PythPriceData = {
        asset,
        price: avgMarkPrice,
        confidence: avgMarkPrice * 0.001, // Estimate 0.1% confidence
        publishTime: Date.now() / 1000,
        emaPrice: avgMarkPrice,
        emaConfidence: avgMarkPrice * 0.001,
      };
      priceAnalysis = calculatePriceAnalysis(fallbackPythPrice, allRates, historicalRates, historicalOI);
    }
  }

  return { 
    asset, 
    rates: allRates, 
    averageRate, 
    spread, 
    arbitrageOpportunity,
    priceAnalysis,
    historicalData: historicalRates,
    historicalOI,
  };
}

/**
 * Get all funding rates for all supported assets with price analysis
 */
export async function getAllFundingRates(): Promise<{
  timestamp: string;
  exchanges: ExchangeFundingData[];
  summary: { 
    asset: string; 
    averageRate: number; 
    spread: number;
    highestRate: { exchange: string; rate: number } | null;
    lowestRate: { exchange: string; rate: number } | null;
    arbitrageOpportunity: boolean;
    priceAnalysis?: PriceAnalysis;
  }[];
}> {
  const [hyperliquid, extended, paradex, binance, lighter, edgex, pythPrices] = await Promise.all([
    fetchHyperliquidRates(),
    fetchExtendedRates(),
    fetchParadexRates(),
    fetchBinanceFuturesRates(),
    fetchLighterRates(),
    fetchEdgeXRates(),
    fetchPythPrices(SUPPORTED_ASSETS),
  ]);

  const exchanges = [hyperliquid, extended, paradex, binance, lighter, edgex];
  
  const summary = SUPPORTED_ASSETS.map(asset => {
    const rates = exchanges.flatMap(e => e.rates.filter(r => r.asset === asset));
    const rateValues = rates.filter(r => r.rate !== 0);
    
    const sortedByRate = [...rateValues].sort((a, b) => b.rate - a.rate);
    const highestRate = sortedByRate[0] ? { exchange: sortedByRate[0].exchange, rate: sortedByRate[0].rate } : null;
    const lowestRate = sortedByRate[sortedByRate.length - 1] 
      ? { exchange: sortedByRate[sortedByRate.length - 1].exchange, rate: sortedByRate[sortedByRate.length - 1].rate } 
      : null;

    const avgRate = rateValues.length > 0 
      ? rateValues.reduce((sum, r) => sum + r.rate, 0) / rateValues.length 
      : 0;
    const spread = rateValues.length > 1
      ? (highestRate?.rate || 0) - (lowestRate?.rate || 0)
      : 0;

    // Add price analysis if available
    let priceAnalysis: PriceAnalysis | undefined;
    const pythPrice = pythPrices.get(asset);
    if (pythPrice) {
      priceAnalysis = calculatePriceAnalysis(pythPrice, rates);
    }

    return {
      asset,
      averageRate: avgRate,
      spread,
      highestRate,
      lowestRate,
      arbitrageOpportunity: spread > 0.0002,
      priceAnalysis,
    };
  });

  return {
    timestamp: new Date().toISOString(),
    exchanges,
    summary,
  };
}

export { SUPPORTED_ASSETS };

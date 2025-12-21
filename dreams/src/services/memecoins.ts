/**
 * Memecoins Alert Service - Production
 * Real-time data from DexScreener, Jupiter, and CoinGecko APIs
 */

import OpenAI from "openai";

// Initialize OpenRouter client for AI analysis
const openai = process.env.OPENROUTER_API_KEY ? new OpenAI({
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
}) : null;

const defaultModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini";

export interface MemecoinData {
  symbol: string;
  name: string;
  network: 'solana' | 'ethereum';
  price: number;
  priceChange24h: number;
  priceChange1h: number;
  priceChange5m: number;
  volume24h: number;
  marketCap: number;
  liquidity: number;
  fdv: number;
  contractAddress: string;
  pairAddress?: string;
  dexId?: string;
  isHot: boolean;
  riskLevel: 'low' | 'medium' | 'high' | 'extreme';
  txns24h?: { buys: number; sells: number };
}

export interface MemecoinAlert {
  type: 'pump' | 'dump' | 'volume_spike' | 'new_listing';
  coin: MemecoinData;
  message: string;
  timestamp: string;
}

export interface AIAnalysis {
  sentiment: 'bullish' | 'bearish' | 'neutral';
  score: number; // 0-100
  summary: string; // Very short analysis (1-2 sentences)
  keyFactors: string[];
  buySignal: boolean;
}

// Store for tracking known tokens to detect new listings
const knownTokens = new Set<string>();

async function fetchDexScreenerData(addresses: string[], chain: 'solana' | 'ethereum'): Promise<MemecoinData[]> {
  try {
    const chainId = chain === 'solana' ? 'solana' : 'ethereum';
    const addressList = addresses.join(',');
    
    const response = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${addressList}`,
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) {
      throw new Error(`DexScreener API error: ${response.status}`);
    }

    const data = await response.json();
    const coins: MemecoinData[] = [];

    if (data.pairs && Array.isArray(data.pairs)) {
      const tokenPairs = new Map<string, any>();
      
      for (const pair of data.pairs) {
        if (pair.chainId !== chainId) continue;
        
        const tokenAddress = pair.baseToken?.address;
        if (!tokenAddress) continue;

        const existing = tokenPairs.get(tokenAddress);
        if (!existing || (pair.liquidity?.usd || 0) > (existing.liquidity?.usd || 0)) {
          tokenPairs.set(tokenAddress, pair);
        }
      }

      for (const [address, pair] of tokenPairs) {
        const priceChange5m = parseFloat(pair.priceChange?.m5 || '0');
        const priceChange1h = parseFloat(pair.priceChange?.h1 || '0');
        const priceChange24h = parseFloat(pair.priceChange?.h24 || '0');
        const volume24h = pair.volume?.h24 || 0;
        const liquidity = pair.liquidity?.usd || 0;

        let riskLevel: 'low' | 'medium' | 'high' | 'extreme' = 'medium';
        if (liquidity > 10000000) riskLevel = 'low';
        else if (liquidity > 1000000) riskLevel = 'medium';
        else if (liquidity > 100000) riskLevel = 'high';
        else riskLevel = 'extreme';

        const isHot = Math.abs(priceChange1h) > 10 || 
                      Math.abs(priceChange5m) > 5 ||
                      volume24h > liquidity * 2;

        coins.push({
          symbol: pair.baseToken?.symbol || 'UNKNOWN',
          name: pair.baseToken?.name || 'Unknown Token',
          network: chain,
          price: parseFloat(pair.priceUsd || '0'),
          priceChange24h,
          priceChange1h,
          priceChange5m,
          volume24h,
          marketCap: pair.marketCap || pair.fdv || 0,
          liquidity,
          fdv: pair.fdv || 0,
          contractAddress: address,
          pairAddress: pair.pairAddress,
          dexId: pair.dexId,
          isHot,
          riskLevel,
          txns24h: pair.txns?.h24 ? {
            buys: pair.txns.h24.buys || 0,
            sells: pair.txns.h24.sells || 0,
          } : undefined,
        });
      }
    }

    return coins;
  } catch (error) {
    console.error(`DexScreener fetch error for ${chain}:`, error);
    return [];
  }
}

async function fetchTrendingTokens(chain: 'solana' | 'ethereum'): Promise<MemecoinData[]> {
  try {
    // Use multiple search queries to get more comprehensive data
    const searchQueries = chain === 'solana' 
      ? ['solana', 'sol', 'SOL', 'trending solana']
      : ['ethereum', 'eth', 'ETH', 'trending ethereum'];
    
    const allPairs: any[] = [];

    // Fetch from multiple search queries in parallel
    const responses = await Promise.allSettled(
      searchQueries.map(query => 
        fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`, 
          { headers: { 'Accept': 'application/json' } })
          .then(res => {
            if (!res.ok) return null;
            return res.json();
          })
          .then(data => data?.pairs || [])
          .catch(() => [])
      )
    );

    // Combine all pairs from different queries
    for (const response of responses) {
      if (response.status === 'fulfilled' && Array.isArray(response.value)) {
        allPairs.push(...response.value);
      }
    }

    // Remove duplicates by contract address, keeping the pair with highest liquidity
    const uniquePairs = new Map<string, any>();
    for (const pair of allPairs) {
      const address = pair.baseToken?.address;
      if (address) {
        const existing = uniquePairs.get(address);
        const currentLiquidity = pair.liquidity?.usd || 0;
        const existingLiquidity = existing?.liquidity?.usd || 0;
        if (!existing || currentLiquidity > existingLiquidity) {
          uniquePairs.set(address, pair);
        }
      }
    }

    return processTrendingPairs(Array.from(uniquePairs.values()), chain);
  } catch (error) {
    console.error(`DexScreener trending fetch error:`, error);
    return [];
  }
}

function processTrendingPairs(pairs: any[], chain: 'solana' | 'ethereum'): MemecoinData[] {
  const coins: MemecoinData[] = [];
  const chainId = chain === 'solana' ? 'solana' : 'ethereum';

  // Filter and sort pairs by quality metrics - more lenient for trending
  const filteredPairs = pairs
    .filter(pair => {
      if (pair.chainId !== chainId) return false;
      const liquidity = pair.liquidity?.usd || 0;
      const volume24h = pair.volume?.h24 || 0;
      const priceChange24h = parseFloat(pair.priceChange?.h24 || '0');
      const priceChange1h = parseFloat(pair.priceChange?.h1 || '0');
      const marketCap = pair.marketCap || pair.fdv || 0;
      
      // Filter for tokens worth buying with better criteria:
      // - Minimum liquidity of $25k (lowered to get more results)
      // - Minimum volume of $5k
      // - Positive momentum (24h or 1h positive) OR high volume relative to liquidity
      // - Exclude extreme risk tokens (liquidity < $50k) unless they have strong momentum
      const hasMomentum = priceChange24h > 0 || priceChange1h > 5;
      const hasActivity = volume24h > liquidity * 0.3 || volume24h > 50000;
      const isQuality = liquidity > 50000 || (liquidity > 25000 && hasMomentum && hasActivity);
      
      return liquidity > 25000 && 
             volume24h > 5000 &&
             (hasMomentum || hasActivity) &&
             isQuality &&
             marketCap > 0;
    })
    .sort((a, b) => {
      // Enhanced scoring: prioritize volume, momentum, and liquidity
      const scoreA = (a.volume?.h24 || 0) * 0.35 + 
                     Math.max(parseFloat(a.priceChange?.h24 || '0'), parseFloat(a.priceChange?.h1 || '0') * 2) * 1000 * 0.35 +
                     (a.liquidity?.usd || 0) * 0.0001 * 0.2 +
                     ((a.txns?.h24?.buys || 0) / Math.max((a.txns?.h24?.sells || 0), 1)) * 1000 * 0.1;
      const scoreB = (b.volume?.h24 || 0) * 0.35 + 
                     Math.max(parseFloat(b.priceChange?.h24 || '0'), parseFloat(b.priceChange?.h1 || '0') * 2) * 1000 * 0.35 +
                     (b.liquidity?.usd || 0) * 0.0001 * 0.2 +
                     ((b.txns?.h24?.buys || 0) / Math.max((b.txns?.h24?.sells || 0), 1)) * 1000 * 0.1;
      return scoreB - scoreA;
    })
    .slice(0, 50); // Get top 50 trending tokens

  for (const pair of filteredPairs) {
    const priceChange5m = parseFloat(pair.priceChange?.m5 || '0');
    const priceChange1h = parseFloat(pair.priceChange?.h1 || '0');
    const priceChange24h = parseFloat(pair.priceChange?.h24 || '0');
    const volume24h = pair.volume?.h24 || 0;
    const liquidity = pair.liquidity?.usd || 0;

    let riskLevel: 'low' | 'medium' | 'high' | 'extreme' = 'medium';
    if (liquidity > 10000000) riskLevel = 'low';
    else if (liquidity > 1000000) riskLevel = 'medium';
    else if (liquidity > 100000) riskLevel = 'high';
    else riskLevel = 'extreme';

    const isHot = Math.abs(priceChange1h) > 10 || 
                  Math.abs(priceChange5m) > 5 ||
                  volume24h > liquidity * 2;

    coins.push({
      symbol: pair.baseToken?.symbol || 'UNKNOWN',
      name: pair.baseToken?.name || 'Unknown Token',
      network: chain,
      price: parseFloat(pair.priceUsd || '0'),
      priceChange24h,
      priceChange1h,
      priceChange5m,
      volume24h,
      marketCap: pair.marketCap || pair.fdv || 0,
      liquidity,
      fdv: pair.fdv || 0,
      contractAddress: pair.baseToken?.address || '',
      pairAddress: pair.pairAddress,
      dexId: pair.dexId,
      isHot,
      riskLevel,
      txns24h: pair.txns?.h24 ? {
        buys: pair.txns.h24.buys || 0,
        sells: pair.txns.h24.sells || 0,
      } : undefined,
    });
  }

  return coins;
}

async function fetchJupiterPrices(addresses: string[]): Promise<Map<string, number>> {
  try {
    const ids = addresses.join(',');
    const response = await fetch(
      `https://api.jup.ag/price/v2?ids=${ids}`,
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) {
      // Jupiter API may require authentication or have rate limits
      // Return empty map instead of throwing - we'll use DexScreener data as fallback
      if (response.status === 401 || response.status === 403) {
        console.warn(`Jupiter API authentication required (${response.status}). Using DexScreener data only.`);
      } else {
        console.warn(`Jupiter API error: ${response.status}. Using DexScreener data only.`);
      }
      return new Map();
    }

    const data = await response.json();
    const prices = new Map<string, number>();

    if (data.data) {
      for (const [address, priceData] of Object.entries(data.data)) {
        if (priceData && typeof priceData === 'object' && 'price' in priceData) {
          prices.set(address, parseFloat((priceData as any).price || '0'));
        }
      }
    }

    return prices;
  } catch (error) {
    // Silently fail - we'll use DexScreener data as fallback
    console.warn('Jupiter price fetch error (using fallback):', error instanceof Error ? error.message : String(error));
    return new Map();
  }
}

async function fetchSolanaMemecoins(): Promise<MemecoinData[]> {
  // Use trending tokens instead of hardcoded list
  return fetchTrendingTokens('solana');
}

async function fetchEthereumMemecoins(): Promise<MemecoinData[]> {
  // Use trending tokens instead of hardcoded list
  return fetchTrendingTokens('ethereum');
}

async function detectNewListings(chain: 'solana' | 'ethereum'): Promise<MemecoinData[]> {
  try {
    // Use multiple search queries to get more new listings
    const searchQueries = chain === 'solana' 
      ? ['solana', 'sol', 'new solana']
      : ['ethereum', 'eth', 'new ethereum'];
    
    const allPairs: any[] = [];

    // Fetch from multiple search queries in parallel
    const responses = await Promise.allSettled(
      searchQueries.map(query => 
        fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`, 
          { headers: { 'Accept': 'application/json' } })
          .then(res => {
            if (!res.ok) return null;
            return res.json();
          })
          .then(data => data?.pairs || [])
          .catch(() => [])
      )
    );

    // Combine all pairs
    for (const response of responses) {
      if (response.status === 'fulfilled' && Array.isArray(response.value)) {
        allPairs.push(...response.value);
      }
    }

    const newListings: MemecoinData[] = [];
    const chainId = chain === 'solana' ? 'solana' : 'ethereum';
    const now = Date.now();
    const threeDaysAgo = now - 3 * 24 * 60 * 60 * 1000; // 3 days ago (more lenient)

    // Remove duplicates and process
    const uniquePairs = new Map<string, any>();
    for (const pair of allPairs) {
      if (pair.chainId !== chainId) continue;
      
      const pairCreatedAt = pair.pairCreatedAt ? parseInt(pair.pairCreatedAt) * 1000 : 0;
      const tokenAddress = pair.baseToken?.address;
      
      if (!tokenAddress) continue;

      // Check if this is a new listing (created in last 3 days)
      if (pairCreatedAt > threeDaysAgo) {
        const existing = uniquePairs.get(tokenAddress);
        if (!existing || pairCreatedAt > (existing.pairCreatedAt ? parseInt(existing.pairCreatedAt) * 1000 : 0)) {
          uniquePairs.set(tokenAddress, pair);
        }
      }
    }

    // Process unique new listings
    for (const pair of uniquePairs.values()) {
      const priceChange5m = parseFloat(pair.priceChange?.m5 || '0');
      const priceChange1h = parseFloat(pair.priceChange?.h1 || '0');
      const priceChange24h = parseFloat(pair.priceChange?.h24 || '0');
      const volume24h = pair.volume?.h24 || 0;
      const liquidity = pair.liquidity?.usd || 0;
      const marketCap = pair.marketCap || pair.fdv || 0;

      // Filter for quality new listings worth showing:
      // - Minimum liquidity of $25k
      // - Some volume activity
      // - Not already in known tokens (or add it)
      if (liquidity > 25000 && volume24h > 1000 && marketCap > 0) {
        let riskLevel: 'low' | 'medium' | 'high' | 'extreme' = 'medium';
        if (liquidity > 10000000) riskLevel = 'low';
        else if (liquidity > 1000000) riskLevel = 'medium';
        else if (liquidity > 100000) riskLevel = 'high';
        else riskLevel = 'extreme';

        newListings.push({
          symbol: pair.baseToken?.symbol || 'UNKNOWN',
          name: pair.baseToken?.name || 'Unknown Token',
          network: chain,
          price: parseFloat(pair.priceUsd || '0'),
          priceChange24h,
          priceChange1h,
          priceChange5m,
          volume24h,
          marketCap,
          liquidity,
          fdv: pair.fdv || 0,
          contractAddress: pair.baseToken?.address || '',
          pairAddress: pair.pairAddress,
          dexId: pair.dexId,
          isHot: true,
          riskLevel,
          txns24h: pair.txns?.h24 ? {
            buys: pair.txns.h24.buys || 0,
            sells: pair.txns.h24.sells || 0,
          } : undefined,
        });

        knownTokens.add(pair.baseToken?.address);
      }
    }

    // Sort by creation time (newest first) and liquidity
    return newListings
      .sort((a, b) => {
        const aPair = uniquePairs.get(a.contractAddress);
        const bPair = uniquePairs.get(b.contractAddress);
        const aTime = aPair?.pairCreatedAt ? parseInt(aPair.pairCreatedAt) : 0;
        const bTime = bPair?.pairCreatedAt ? parseInt(bPair.pairCreatedAt) : 0;
        if (Math.abs(aTime - bTime) < 3600) { // Within 1 hour, sort by liquidity
          return b.liquidity - a.liquidity;
        }
        return bTime - aTime;
      })
      .slice(0, 20); // Return top 20 new listings
  } catch (error) {
    console.error(`New listings detection error for ${chain}:`, error);
    return [];
  }
}

function detectAlerts(coins: MemecoinData[]): MemecoinAlert[] {
  const alerts: MemecoinAlert[] = [];

  for (const coin of coins) {
    if (coin.priceChange24h > 20 || coin.priceChange1h > 10 || coin.priceChange5m > 5) {
      const timeframe = coin.priceChange5m > 5 ? `+${coin.priceChange5m.toFixed(1)}% (5m)` :
                       coin.priceChange1h > 10 ? `+${coin.priceChange1h.toFixed(1)}% (1h)` :
                       `+${coin.priceChange24h.toFixed(1)}% (24h)`;
      alerts.push({
        type: 'pump',
        coin,
        message: `ðŸš€ ${coin.symbol} pumping ${timeframe}`,
        timestamp: new Date().toISOString(),
      });
    }

    if (coin.priceChange24h < -15 || coin.priceChange1h < -8 || coin.priceChange5m < -5) {
      const timeframe = coin.priceChange5m < -5 ? `${coin.priceChange5m.toFixed(1)}% (5m)` :
                       coin.priceChange1h < -8 ? `${coin.priceChange1h.toFixed(1)}% (1h)` :
                       `${coin.priceChange24h.toFixed(1)}% (24h)`;
      alerts.push({
        type: 'dump',
        coin,
        message: `ðŸ”» ${coin.symbol} dumping ${timeframe}`,
        timestamp: new Date().toISOString(),
      });
    }

    if (coin.isHot && coin.volume24h > 0) {
      alerts.push({
        type: 'volume_spike',
        coin,
        message: `ðŸ”¥ ${coin.symbol} trending with $${(coin.volume24h / 1000000).toFixed(1)}M volume`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  return alerts;
}

export async function getTopMemecoins(network: 'solana' | 'ethereum' | 'all'): Promise<{
  network: string;
  coins: MemecoinData[];
  alerts: MemecoinAlert[];
}[]> {
  const results: { network: string; coins: MemecoinData[]; alerts: MemecoinAlert[] }[] = [];

  if (network === 'solana' || network === 'all') {
    const solanaCoins = await fetchSolanaMemecoins();
    results.push({
      network: 'solana',
      coins: solanaCoins.sort((a, b) => b.marketCap - a.marketCap),
      alerts: detectAlerts(solanaCoins),
    });
  }

  if (network === 'ethereum' || network === 'all') {
    const ethCoins = await fetchEthereumMemecoins();
    results.push({
      network: 'ethereum',
      coins: ethCoins.sort((a, b) => b.marketCap - a.marketCap),
      alerts: detectAlerts(ethCoins),
    });
  }

  return results;
}

export async function getMemecoinSummary(): Promise<{
  timestamp: string;
  totalMarketCap: number;
  total24hVolume: number;
  topGainers: MemecoinData[];
  topLosers: MemecoinData[];
  hotCoins: MemecoinData[];
  activeAlerts: MemecoinAlert[];
}> {
  const [solanaData, ethereumData] = await Promise.all([
    fetchSolanaMemecoins(),
    fetchEthereumMemecoins(),
  ]);

  const allCoins = [...solanaData, ...ethereumData].filter(c => c.price > 0);
  const allAlerts = detectAlerts(allCoins);

  return {
    timestamp: new Date().toISOString(),
    totalMarketCap: allCoins.reduce((sum, c) => sum + c.marketCap, 0),
    total24hVolume: allCoins.reduce((sum, c) => sum + c.volume24h, 0),
    topGainers: [...allCoins].sort((a, b) => b.priceChange24h - a.priceChange24h).slice(0, 5),
    topLosers: [...allCoins].sort((a, b) => a.priceChange24h - b.priceChange24h).slice(0, 5),
    hotCoins: allCoins.filter(c => c.isHot),
    activeAlerts: allAlerts,
  };
}

export async function getTrendingTokensWorthBuying(network: 'solana' | 'ethereum' | 'all'): Promise<{
  network: string;
  coins: MemecoinData[];
}[]> {
  const results: { network: string; coins: MemecoinData[] }[] = [];

  if (network === 'solana' || network === 'all') {
    const solanaCoins = await fetchTrendingTokens('solana');
    results.push({
      network: 'solana',
      coins: solanaCoins,
    });
  }

  if (network === 'ethereum' || network === 'all') {
    const ethCoins = await fetchTrendingTokens('ethereum');
    results.push({
      network: 'ethereum',
      coins: ethCoins,
    });
  }

  return results;
}

export async function getNewListings(network: 'solana' | 'ethereum' | 'all'): Promise<{
  network: string;
  coins: MemecoinData[];
}[]> {
  const results: { network: string; coins: MemecoinData[] }[] = [];

  if (network === 'solana' || network === 'all') {
    const solanaListings = await detectNewListings('solana');
    results.push({
      network: 'solana',
      coins: solanaListings,
    });
  }

  if (network === 'ethereum' || network === 'all') {
    const ethListings = await detectNewListings('ethereum');
    results.push({
      network: 'ethereum',
      coins: ethListings,
    });
  }

  return results;
}

export async function generateAIAnalysis(coin: MemecoinData): Promise<AIAnalysis> {
  // If no OpenAI key, return basic analysis
  if (!openai) {
    const buyScore = (coin.priceChange24h > 0 ? 30 : 0) +
                     (coin.priceChange1h > 5 ? 20 : 0) +
                     (coin.liquidity > 1000000 ? 20 : 0) +
                     (coin.volume24h > coin.liquidity ? 20 : 0) +
                     (coin.txns24h && coin.txns24h.buys > coin.txns24h.sells ? 10 : 0);
    
    return {
      sentiment: buyScore > 50 ? 'bullish' : buyScore > 30 ? 'neutral' : 'bearish',
      score: buyScore,
      summary: `${coin.symbol} shows ${coin.priceChange24h > 0 ? 'positive' : 'negative'} momentum with ${coin.liquidity > 1000000 ? 'strong' : 'moderate'} liquidity.`,
      keyFactors: [
        coin.priceChange24h > 0 ? 'Positive 24h trend' : 'Negative 24h trend',
        coin.liquidity > 1000000 ? 'High liquidity' : 'Moderate liquidity',
        coin.volume24h > coin.liquidity ? 'High volume activity' : 'Normal volume',
      ],
      buySignal: buyScore > 50,
    };
  }

  try {
    const prompt = `Analyze this memecoin token and provide a VERY SHORT analysis (1-2 sentences max):

Token: ${coin.symbol} (${coin.name})
Network: ${coin.network}
Price: $${coin.price.toFixed(8)}
24h Change: ${coin.priceChange24h > 0 ? '+' : ''}${coin.priceChange24h.toFixed(2)}%
1h Change: ${coin.priceChange1h > 0 ? '+' : ''}${coin.priceChange1h.toFixed(2)}%
5m Change: ${coin.priceChange5m > 0 ? '+' : ''}${coin.priceChange5m.toFixed(2)}%
Volume 24h: $${(coin.volume24h / 1000000).toFixed(2)}M
Liquidity: $${(coin.liquidity / 1000000).toFixed(2)}M
Market Cap: $${(coin.marketCap / 1000000).toFixed(2)}M
Risk Level: ${coin.riskLevel}
${coin.txns24h ? `Buy/Sell Ratio: ${(coin.txns24h.buys / (coin.txns24h.sells || 1)).toFixed(2)}` : ''}

Provide a JSON response with:
{
  "sentiment": "bullish" | "bearish" | "neutral",
  "score": 0-100,
  "summary": "Very short 1-2 sentence analysis",
  "keyFactors": ["factor1", "factor2", "factor3"],
  "buySignal": true/false
}`;

    const response = await openai.chat.completions.create({
      model: defaultModel,
      messages: [
        {
          role: "system",
          content: "You are a crypto trading analyst. Provide concise, actionable memecoin analysis. Always respond with valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("Empty response from AI");
    }

    const parsed = JSON.parse(content);
    return {
      sentiment: parsed.sentiment || 'neutral',
      score: Math.max(0, Math.min(100, parsed.score || 50)),
      summary: parsed.summary || 'Analysis unavailable',
      keyFactors: Array.isArray(parsed.keyFactors) ? parsed.keyFactors.slice(0, 3) : [],
      buySignal: parsed.buySignal === true,
    };
  } catch (error) {
    console.error('AI analysis error:', error);
    // Return fallback analysis
    const buyScore = (coin.priceChange24h > 0 ? 30 : 0) +
                     (coin.priceChange1h > 5 ? 20 : 0) +
                     (coin.liquidity > 1000000 ? 20 : 0) +
                     (coin.volume24h > coin.liquidity ? 20 : 0) +
                     (coin.txns24h && coin.txns24h.buys > coin.txns24h.sells ? 10 : 0);
    
    return {
      sentiment: buyScore > 50 ? 'bullish' : buyScore > 30 ? 'neutral' : 'bearish',
      score: buyScore,
      summary: `${coin.symbol} shows ${coin.priceChange24h > 0 ? 'positive' : 'negative'} momentum with ${coin.liquidity > 1000000 ? 'strong' : 'moderate'} liquidity.`,
      keyFactors: [
        coin.priceChange24h > 0 ? 'Positive 24h trend' : 'Negative 24h trend',
        coin.liquidity > 1000000 ? 'High liquidity' : 'Moderate liquidity',
        coin.volume24h > coin.liquidity ? 'High volume activity' : 'Normal volume',
      ],
      buySignal: buyScore > 50,
    };
  }
}

export async function searchToken(query: string): Promise<MemecoinData | null> {
  try {
    const response = await fetch(
      `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`,
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) return null;

    const data = await response.json();
    if (!data.pairs || data.pairs.length === 0) return null;

    const pair = data.pairs[0];
    const priceChange5m = parseFloat(pair.priceChange?.m5 || '0');
    const priceChange1h = parseFloat(pair.priceChange?.h1 || '0');
    const priceChange24h = parseFloat(pair.priceChange?.h24 || '0');
    const volume24h = pair.volume?.h24 || 0;
    const liquidity = pair.liquidity?.usd || 0;

    let riskLevel: 'low' | 'medium' | 'high' | 'extreme' = 'medium';
    if (liquidity > 10000000) riskLevel = 'low';
    else if (liquidity > 1000000) riskLevel = 'medium';
    else if (liquidity > 100000) riskLevel = 'high';
    else riskLevel = 'extreme';

    return {
      symbol: pair.baseToken?.symbol || 'UNKNOWN',
      name: pair.baseToken?.name || 'Unknown Token',
      network: pair.chainId === 'solana' ? 'solana' : 'ethereum',
      price: parseFloat(pair.priceUsd || '0'),
      priceChange24h,
      priceChange1h,
      priceChange5m,
      volume24h,
      marketCap: pair.marketCap || pair.fdv || 0,
      liquidity,
      fdv: pair.fdv || 0,
      contractAddress: pair.baseToken?.address || '',
      pairAddress: pair.pairAddress,
      dexId: pair.dexId,
      isHot: Math.abs(priceChange1h) > 10 || volume24h > liquidity * 2,
      riskLevel,
      txns24h: pair.txns?.h24 ? {
        buys: pair.txns.h24.buys || 0,
        sells: pair.txns.h24.sells || 0,
      } : undefined,
    };
  } catch (error) {
    console.error('Token search error:', error);
    return null;
  }
}
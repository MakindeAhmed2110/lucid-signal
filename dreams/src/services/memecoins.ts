/**
 * Memecoins Alert Service - Production
 * Real-time data from DexScreener, Jupiter, and CoinGecko APIs
 */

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

const SOLANA_MEMECOINS = [
  { symbol: 'BONK', address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'WIF', address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { symbol: 'POPCAT', address: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr' },
  { symbol: 'MEW', address: 'MEW1gQWJ3nEXg2qgERiKu7FAFj79PHvQVREQUzScPP5' },
  { symbol: 'FARTCOIN', address: '9BB6NFEcjBCtnNLFko2FqVQBq8HHM13kCyYcdQbgpump' },
  { symbol: 'GOAT', address: 'CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump' },
  { symbol: 'PNUT', address: '2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump' },
  { symbol: 'AI16Z', address: 'HeLp6NuQkmYB4pYWo2zYs22mESHXPQYzXbB8n4V98jwC' },
];

const ETHEREUM_MEMECOINS = [
  { symbol: 'PEPE', address: '0x6982508145454Ce325dDbE47a25d4ec3d2311933' },
  { symbol: 'SHIB', address: '0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE' },
  { symbol: 'FLOKI', address: '0xcf0C122c6b73ff809C693DB761e7BaeBe62b6a2E' },
  { symbol: 'MOG', address: '0xaaeE1A9723aaDB7afA2810263653A34bA2C21C7a' },
  { symbol: 'BRETT', address: '0x532f27101965dd16442E59d40670FaF5eBB142E4' },
  { symbol: 'SPX', address: '0xE0f63A424a4439cBE457D80E4f4b51aD25b2c56C' },
];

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
    const response = await fetch(
      `https://api.dexscreener.com/latest/dex/search?q=trending`,
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) {
      throw new Error(`DexScreener trending API error: ${response.status}`);
    }

    const data = await response.json();
    const coins: MemecoinData[] = [];
    const chainId = chain === 'solana' ? 'solana' : 'ethereum';

    if (data.pairs && Array.isArray(data.pairs)) {
      for (const pair of data.pairs.slice(0, 20)) {
        if (pair.chainId !== chainId) continue;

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
          isHot: true,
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
    console.error(`DexScreener trending fetch error:`, error);
    return [];
  }
}

async function fetchJupiterPrices(addresses: string[]): Promise<Map<string, number>> {
  try {
    const ids = addresses.join(',');
    const response = await fetch(
      `https://api.jup.ag/price/v2?ids=${ids}`,
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) {
      throw new Error(`Jupiter API error: ${response.status}`);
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
    console.error('Jupiter price fetch error:', error);
    return new Map();
  }
}

async function fetchSolanaMemecoins(): Promise<MemecoinData[]> {
  const addresses = SOLANA_MEMECOINS.map(m => m.address);
  const dexScreenerData = await fetchDexScreenerData(addresses, 'solana');
  const jupiterPrices = await fetchJupiterPrices(addresses);
  
  for (const coin of dexScreenerData) {
    const jupPrice = jupiterPrices.get(coin.contractAddress);
    if (jupPrice && coin.price === 0) {
      coin.price = jupPrice;
    }
  }

  for (const memecoin of SOLANA_MEMECOINS) {
    if (!dexScreenerData.find(c => c.contractAddress === memecoin.address)) {
      const jupPrice = jupiterPrices.get(memecoin.address);
      if (jupPrice) {
        dexScreenerData.push({
          symbol: memecoin.symbol,
          name: memecoin.symbol,
          network: 'solana',
          price: jupPrice,
          priceChange24h: 0,
          priceChange1h: 0,
          priceChange5m: 0,
          volume24h: 0,
          marketCap: 0,
          liquidity: 0,
          fdv: 0,
          contractAddress: memecoin.address,
          isHot: false,
          riskLevel: 'medium',
        });
      }
    }
  }

  return dexScreenerData;
}

async function fetchEthereumMemecoins(): Promise<MemecoinData[]> {
  const addresses = ETHEREUM_MEMECOINS.map(m => m.address);
  return fetchDexScreenerData(addresses, 'ethereum');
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
/**
 * Yield Curve Opportunities Service - Production
 * Real-time data from DeFi Llama Yields API
 * Results organized by asset (USDC, ETH, WBTC, etc.)
 */

export interface YieldOpportunity {
  poolId: string;
  platform: string;
  protocol: string;
  asset: string;
  chain: string;
  apy: number;
  apyBase: number;
  apyReward: number;
  tvl: number;
  rewardTokens: string[];
  riskLevel: "low" | "medium" | "high";
  type: "lending" | "liquidity" | "staking" | "yield_trading";
  url?: string;
  predictions?: {
    predictedClass: string;
    predictedProbability: number;
  };
}

export interface AssetYieldData {
  asset: string;
  opportunities: YieldOpportunity[];
  bestApy: number;
  bestPlatform: string;
  totalTvl: number;
  avgApy: number;
  poolCount: number;
}

export interface PlatformYieldData {
  platform: string;
  opportunities: YieldOpportunity[];
  totalTvl: number;
  avgApy: number;
}

export interface AssetPreview {
  asset: string;
  bestApy: number;
  bestPlatform: string;
  poolCount: number;
  totalTvl: number;
}

const TOP_ASSETS = [
  "USDC", "USDT", "DAI", "FRAX", "crvUSD", "GHO", "LUSD",
  "ETH", "WETH", "stETH", "wstETH", "rETH", "cbETH", "frxETH",
  "WBTC", "BTC", "tBTC", "sBTC",
  "AAVE", "CRV", "CVX", "PENDLE",
  "USDe", "sUSDe", "eETH", "weETH",
];

function normalizeAsset(symbol: string): string {
  const s = symbol.toUpperCase();
  
  if (s.includes("WETH") || s === "ETH") return "ETH";
  if (s.includes("STETH") || s.includes("WSTETH")) return "stETH";
  if (s.includes("RETH")) return "rETH";
  if (s.includes("CBETH")) return "cbETH";
  if (s.includes("EETH") || s.includes("WEETH")) return "eETH";
  
  if (s.includes("WBTC") || s.includes("TBTC") || s.includes("SBTC")) return "WBTC";
  
  if (s.includes("USDC")) return "USDC";
  if (s.includes("USDT")) return "USDT";
  if (s.includes("DAI")) return "DAI";
  if (s.includes("FRAX") && !s.includes("FRXETH")) return "FRAX";
  if (s.includes("CRVUSD")) return "crvUSD";
  if (s.includes("USDE")) return "USDe";
  if (s.includes("SUSDE")) return "sUSDe";
  if (s.includes("GHO")) return "GHO";
  if (s.includes("LUSD")) return "LUSD";
  
  if (s.includes("-")) {
    const parts = s.split("-");
    return normalizeAsset(parts[0]);
  }
  if (s.includes("/")) {
    const parts = s.split("/");
    return normalizeAsset(parts[0]);
  }
  
  return s;
}

let cachedAssetPreviews: AssetPreview[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000;

async function fetchDefiLlamaYields(): Promise<YieldOpportunity[]> {
  try {
    const response = await fetch("https://yields.llama.fi/pools", {
      headers: { "Accept": "application/json" },
    });

    if (!response.ok) {
      console.error(`DeFi Llama API error: ${response.status} ${response.statusText}`);
      throw new Error(`DeFi Llama API error: ${response.status}`);
    }

    const data = await response.json();
    const opportunities: YieldOpportunity[] = [];

    // Handle different response formats
    let pools: any[] = [];
    if (data.status === "success" && Array.isArray(data.data)) {
      pools = data.data;
    } else if (Array.isArray(data)) {
      pools = data;
    } else if (data.data && Array.isArray(data.data)) {
      pools = data.data;
    } else {
      console.warn("Unexpected DeFi Llama API response format:", Object.keys(data));
      return [];
    }

    for (const pool of pools) {
      const projectLower = (pool.project || "").toLowerCase();
      
      const isAave = projectLower.includes("aave");
      const isCurve = projectLower.includes("curve") || projectLower.includes("convex");
      const isPendle = projectLower.includes("pendle");

      if (!isAave && !isCurve && !isPendle) continue;

      // More lenient filtering - allow pools with lower TVL
      if (!pool.apy || pool.apy <= 0) continue;
      if (!pool.tvlUsd || pool.tvlUsd < 50000) continue; // Lowered from 100k to 50k

      let platform = "Other";
      if (isAave) platform = "Aave";
      else if (isCurve) platform = "Curve";
      else if (isPendle) platform = "Pendle";

      let riskLevel: "low" | "medium" | "high" = "medium";
      if (pool.tvlUsd > 100000000) riskLevel = "low";
      else if (pool.tvlUsd > 10000000) riskLevel = "medium";
      else riskLevel = "high";

      let type: "lending" | "liquidity" | "staking" | "yield_trading" = "lending";
      if (isAave) type = "lending";
      else if (isCurve) type = "liquidity";
      else if (isPendle) type = "yield_trading";

      opportunities.push({
        poolId: pool.pool || pool.poolId || "",
        platform,
        protocol: pool.project || "",
        asset: pool.symbol || "Unknown",
        chain: pool.chain || "Unknown",
        apy: pool.apy || 0,
        apyBase: pool.apyBase || 0,
        apyReward: pool.apyReward || 0,
        tvl: pool.tvlUsd || 0,
        rewardTokens: pool.rewardTokens || [],
        riskLevel,
        type,
        url: pool.url,
        predictions: pool.predictions ? {
          predictedClass: pool.predictions.predictedClass,
          predictedProbability: pool.predictions.predictedProbability,
        } : undefined,
      });
    }

    console.log(`Fetched ${opportunities.length} yield opportunities from DeFi Llama`);
    return opportunities;
  } catch (error) {
    console.error("DeFi Llama fetch error:", error);
    return [];
  }
}

export async function getAvailableAssets(): Promise<{
  timestamp: string;
  assets: AssetPreview[];
  categories: {
    stablecoins: AssetPreview[];
    eth: AssetPreview[];
    btc: AssetPreview[];
    other: AssetPreview[];
  };
}> {
  if (cachedAssetPreviews && Date.now() - cacheTimestamp < CACHE_TTL) {
    const stablecoins = cachedAssetPreviews.filter(a => 
      ["USDC", "USDT", "DAI", "FRAX", "crvUSD", "GHO", "LUSD", "USDe", "sUSDe"].includes(a.asset)
    );
    const eth = cachedAssetPreviews.filter(a => 
      ["ETH", "stETH", "rETH", "cbETH", "eETH", "frxETH"].includes(a.asset)
    );
    const btc = cachedAssetPreviews.filter(a => 
      ["WBTC", "BTC", "tBTC"].includes(a.asset)
    );
    const other = cachedAssetPreviews.filter(a => 
      !stablecoins.includes(a) && !eth.includes(a) && !btc.includes(a)
    );

    return {
      timestamp: new Date(cacheTimestamp).toISOString(),
      assets: cachedAssetPreviews,
      categories: { stablecoins, eth, btc, other },
    };
  }

  const opportunities = await fetchDefiLlamaYields();
  
  const assetMap = new Map<string, YieldOpportunity[]>();
  for (const opp of opportunities) {
    const normalizedAsset = normalizeAsset(opp.asset);
    if (!assetMap.has(normalizedAsset)) {
      assetMap.set(normalizedAsset, []);
    }
    assetMap.get(normalizedAsset)!.push(opp);
  }

  const previews: AssetPreview[] = [];
  for (const [asset, pools] of assetMap) {
    const sortedPools = pools.sort((a, b) => b.apy - a.apy);
    const bestPool = sortedPools[0];
    
    previews.push({
      asset,
      bestApy: bestPool?.apy || 0,
      bestPlatform: bestPool?.platform || "None",
      poolCount: pools.length,
      totalTvl: pools.reduce((sum, p) => sum + p.tvl, 0),
    });
  }

  previews.sort((a, b) => b.bestApy - a.bestApy);

  cachedAssetPreviews = previews;
  cacheTimestamp = Date.now();

  const stablecoins = previews.filter(a => 
    ["USDC", "USDT", "DAI", "FRAX", "crvUSD", "GHO", "LUSD", "USDe", "sUSDe"].includes(a.asset)
  );
  const eth = previews.filter(a => 
    ["ETH", "stETH", "rETH", "cbETH", "eETH", "frxETH"].includes(a.asset)
  );
  const btc = previews.filter(a => 
    ["WBTC", "BTC", "tBTC"].includes(a.asset)
  );
  const other = previews.filter(a => 
    !stablecoins.includes(a) && !eth.includes(a) && !btc.includes(a)
  );

  return {
    timestamp: new Date().toISOString(),
    assets: previews,
    categories: { stablecoins, eth, btc, other },
  };
}

export async function getYieldsByAsset(options?: {
  assets?: string[];
  minApy?: number;
  maxRisk?: "low" | "medium" | "high";
  chain?: string;
}): Promise<{
  timestamp: string;
  assets: AssetYieldData[];
  summary: {
    totalTvl: number;
    avgApy: number;
    assetCount: number;
    poolCount: number;
  };
}> {
  let opportunities = await fetchDefiLlamaYields();

  if (options?.minApy) {
    opportunities = opportunities.filter(o => o.apy >= options.minApy!);
  }
  
  if (options?.maxRisk) {
    const riskOrder = { low: 1, medium: 2, high: 3 };
    const maxRiskLevel = riskOrder[options.maxRisk];
    opportunities = opportunities.filter(o => riskOrder[o.riskLevel] <= maxRiskLevel);
  }

  if (options?.chain) {
    const chainLower = options.chain.toLowerCase();
    opportunities = opportunities.filter(o => 
      o.chain.toLowerCase() === chainLower
    );
  }

  const assetMap = new Map<string, YieldOpportunity[]>();
  
  for (const opp of opportunities) {
    const normalizedAsset = normalizeAsset(opp.asset);
    
    if (options?.assets && options.assets.length > 0) {
      const assetsLower = options.assets.map(a => a.toLowerCase());
      if (!assetsLower.includes(normalizedAsset.toLowerCase())) continue;
    }
    
    if (!assetMap.has(normalizedAsset)) {
      assetMap.set(normalizedAsset, []);
    }
    assetMap.get(normalizedAsset)!.push(opp);
  }

  const assets: AssetYieldData[] = [];
  
  for (const [asset, pools] of assetMap) {
    const sortedPools = pools.sort((a, b) => b.apy - a.apy);
    const bestPool = sortedPools[0];
    
    assets.push({
      asset,
      opportunities: sortedPools.slice(0, 10),
      bestApy: bestPool?.apy || 0,
      bestPlatform: bestPool?.platform || "None",
      totalTvl: pools.reduce((sum, p) => sum + p.tvl, 0),
      avgApy: pools.reduce((sum, p) => sum + p.apy, 0) / pools.length,
      poolCount: pools.length,
    });
  }

  assets.sort((a, b) => b.bestApy - a.bestApy);

  return {
    timestamp: new Date().toISOString(),
    assets,
    summary: {
      totalTvl: assets.reduce((sum, a) => sum + a.totalTvl, 0),
      avgApy: assets.length > 0 
        ? assets.reduce((sum, a) => sum + a.avgApy, 0) / assets.length 
        : 0,
      assetCount: assets.length,
      poolCount: opportunities.length,
    },
  };
}

export async function getPlatformYields(platform: "aave" | "curve" | "pendle" | "all"): Promise<PlatformYieldData[]> {
  const allYields = await fetchDefiLlamaYields();
  const results: PlatformYieldData[] = [];

  const platforms = platform === "all" 
    ? ["Aave", "Curve", "Pendle"] 
    : [platform.charAt(0).toUpperCase() + platform.slice(1)];

  for (const p of platforms) {
    const platformYields = allYields.filter(y => y.platform === p);
    
    if (platformYields.length > 0) {
      results.push({
        platform: p,
        opportunities: platformYields.sort((a, b) => b.apy - a.apy),
        totalTvl: platformYields.reduce((sum, y) => sum + y.tvl, 0),
        avgApy: platformYields.reduce((sum, y) => sum + y.apy, 0) / platformYields.length,
      });
    }
  }

  return results;
}

export async function getTopYieldOpportunities(options?: {
  minApy?: number;
  maxRisk?: "low" | "medium" | "high";
  asset?: string;
  chain?: string;
  limit?: number;
}): Promise<{
  timestamp: string;
  opportunities: YieldOpportunity[];
  byAsset: AssetYieldData[];
  summary: {
    totalTvl: number;
    avgApy: number;
    topPlatform: string;
    poolCount: number;
  };
}> {
  const assetData = await getYieldsByAsset({
    assets: options?.asset ? [options.asset] : undefined,
    minApy: options?.minApy,
    maxRisk: options?.maxRisk,
    chain: options?.chain,
  });

  let allOpportunities = assetData.assets.flatMap(a => a.opportunities);
  allOpportunities.sort((a, b) => b.apy - a.apy);

  const limit = options?.limit || 20;
  allOpportunities = allOpportunities.slice(0, limit);

  const platformTvl = new Map<string, number>();
  for (const opp of allOpportunities) {
    platformTvl.set(opp.platform, (platformTvl.get(opp.platform) || 0) + opp.tvl);
  }

  let topPlatform = "None";
  let maxTvl = 0;
  for (const [platform, tvl] of platformTvl) {
    if (tvl > maxTvl) {
      maxTvl = tvl;
      topPlatform = platform;
    }
  }

  return {
    timestamp: assetData.timestamp,
    opportunities: allOpportunities,
    byAsset: assetData.assets.slice(0, 10),
    summary: {
      totalTvl: assetData.summary.totalTvl,
      avgApy: allOpportunities.length > 0
        ? allOpportunities.reduce((sum, o) => sum + o.apy, 0) / allOpportunities.length
        : 0,
      topPlatform,
      poolCount: allOpportunities.length,
    },
  };
}

export async function getBestYieldForAsset(asset: string): Promise<{
  asset: string;
  bestOpportunity: YieldOpportunity | null;
  alternatives: YieldOpportunity[];
  summary: {
    bestApy: number;
    bestPlatform: string;
    avgApy: number;
    poolCount: number;
  };
} | null> {
  const data = await getYieldsByAsset({ assets: [asset] });
  
  if (data.assets.length === 0) return null;
  
  const assetData = data.assets[0];
  
  return {
    asset: assetData.asset,
    bestOpportunity: assetData.opportunities[0] || null,
    alternatives: assetData.opportunities.slice(1, 5),
    summary: {
      bestApy: assetData.bestApy,
      bestPlatform: assetData.bestPlatform,
      avgApy: assetData.avgApy,
      poolCount: assetData.poolCount,
    },
  };
}

export async function getPoolHistory(poolId: string): Promise<{
  poolId: string;
  history: {
    timestamp: string;
    tvl: number;
    apy: number;
    apyBase: number;
    apyReward: number;
  }[];
} | null> {
  try {
    const response = await fetch("https://yields.llama.fi/chart/", {
      headers: { "Accept": "application/json" },
    });

    if (!response.ok) return null;

    const data = await response.json();
    
    if (data.status !== "success" || !Array.isArray(data.data)) {
      return null;
    }

    return {
      poolId,
      history: data.data.map((item: any) => ({
        timestamp: item.timestamp,
        tvl: item.tvlUsd || 0,
        apy: item.apy || 0,
        apyBase: item.apyBase || 0,
        apyReward: item.apyReward || 0,
      })),
    };
  } catch (error) {
    console.error("Pool history fetch error:", error);
    return null;
  }
}

export async function compareAssetYields(assets: string[]): Promise<{
  timestamp: string;
  comparison: {
    asset: string;
    bestApy: number;
    bestPlatform: string;
    bestChain: string;
    totalTvl: number;
    poolCount: number;
  }[];
}> {
  const data = await getYieldsByAsset({ assets });
  
  return {
    timestamp: data.timestamp,
    comparison: data.assets.map(a => ({
      asset: a.asset,
      bestApy: a.bestApy,
      bestPlatform: a.bestPlatform,
      bestChain: a.opportunities[0]?.chain || "Unknown",
      totalTvl: a.totalTvl,
      poolCount: a.poolCount,
    })),
  };
}
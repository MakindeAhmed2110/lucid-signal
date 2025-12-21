import { useState, useEffect } from "react";
import { invokeEntrypoint } from "../lib/api";
import { useWallet } from "../lib/useWallet";

interface YieldOpportunity {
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
}

interface AssetYieldData {
  asset: string;
  opportunities: YieldOpportunity[];
  bestApy: number;
  bestPlatform: string;
  totalTvl: number;
  avgApy: number;
  poolCount: number;
  bestOpportunity?: YieldOpportunity | null;
  alternatives?: YieldOpportunity[];
  summary?: {
    bestApy: number;
    bestPlatform: string;
    avgApy: number;
    poolCount: number;
  };
}

interface TopOpportunitiesData {
  opportunities: YieldOpportunity[];
  byAsset: AssetYieldData[];
  summary: {
    totalTvl: number;
    avgApy: number;
    topPlatform: string;
    poolCount: number;
  };
}

export function YieldOpportunities() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [asset, setAsset] = useState("");
  const [minApy, setMinApy] = useState("");
  const [maxRisk, setMaxRisk] = useState<"low" | "medium" | "high" | "">("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AssetYieldData | TopOpportunitiesData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleFetch = async () => {
    if (!isConnected || !walletClient) {
      setError("Please connect your wallet first");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const input: any = {};
      if (asset.trim()) {
        input.asset = asset.trim().toUpperCase();
      }
      if (minApy.trim()) {
        const apy = parseFloat(minApy);
        if (!isNaN(apy)) {
          input.minApy = apy;
        }
      }
      if (maxRisk) {
        input.maxRisk = maxRisk;
      }
      input.limit = 20;

      const response = await invokeEntrypoint(
        "yield-opportunities",
        input,
        walletClient
      );

      console.log("Full response:", response);

      if (response.error) {
        let errorMsg: string;
        if (typeof response.error === "string") {
          errorMsg = response.error;
        } else if (typeof response.error === "object" && response.error !== null) {
          const errObj = response.error as Record<string, unknown>;
          errorMsg = (typeof errObj.message === "string" ? errObj.message : JSON.stringify(response.error));
        } else {
          errorMsg = String(response.error);
        }
        throw new Error(errorMsg);
      }

      if (response.output?.data) {
        console.log("Yield opportunities response:", response.output.data);
        const data = response.output.data;
        
        // More lenient check - accept data if it has any of the expected structures
        const hasOpportunities = "opportunities" in data && Array.isArray(data.opportunities) && data.opportunities.length > 0;
        const hasBestOpportunity = "bestOpportunity" in data && data.bestOpportunity !== null;
        const hasByAsset = "byAsset" in data && Array.isArray(data.byAsset) && data.byAsset.length > 0;
        const hasSummary = "summary" in data;
        const hasAssets = "assets" in data && Array.isArray(data.assets) && data.assets.length > 0;
        
        // Accept data if it has any recognizable structure
        if (hasOpportunities || hasBestOpportunity || hasByAsset || hasSummary || hasAssets || (typeof data === "object" && data !== null && Object.keys(data).length > 0)) {
          console.log("Setting result with data structure:", {
            hasOpportunities,
            hasBestOpportunity,
            hasByAsset,
            hasSummary,
            hasAssets,
            dataKeys: Object.keys(data),
            dataType: typeof data
          });
          setResult(data as AssetYieldData | TopOpportunitiesData);
          setError(null); // Clear any previous errors
        } else {
          console.warn("No yield opportunities found in response. Data structure:", {
            dataKeys: Object.keys(data),
            dataType: typeof data,
            isArray: Array.isArray(data),
            dataValue: data
          });
          setError("No yield opportunities found. The DeFi Llama API may be temporarily unavailable or no pools match your criteria.");
        }
      } else {
        console.error("Unexpected response format:", response);
        throw new Error("Unexpected response format: missing output.data");
      }
    } catch (err: any) {
      console.error("Error in handleFetch:", err);
      let errorMessage = "Failed to fetch yield opportunities. Please try again.";
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === "string") {
        errorMessage = err;
      } else if (err && typeof err === "object") {
        // Handle various error object formats
        if ("message" in err) {
          errorMessage = String(err.message);
        } else if ("error" in err) {
          errorMessage = typeof err.error === "string" ? err.error : String(err.error);
        } else {
          errorMessage = JSON.stringify(err);
        }
      }
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const formatUsd = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
  };

  const formatApy = (apy: number) => {
    return `${apy.toFixed(2)}%`;
  };

  const getRiskColor = (risk: string) => {
    if (risk === "low") return "#35c19f";
    if (risk === "medium") return "#ffc107";
    return "#ff6b6b";
  };

  const availableAssets = {
    stablecoins: ["USDC", "USDT", "DAI", "FRAX", "crvUSD", "GHO", "LUSD", "USDe", "sUSDe"],
    eth: ["ETH", "WETH", "stETH", "wstETH", "rETH", "cbETH", "frxETH", "eETH", "weETH"],
    btc: ["WBTC", "BTC", "tBTC", "sBTC"],
    other: ["AAVE", "CRV", "CVX", "PENDLE"],
  };

  const handleAssetClick = (assetName: string) => {
    setAsset(assetName);
    // Scroll to the input field
    const inputElement = document.querySelector('input[type="text"][placeholder*="USDC"]') as HTMLInputElement;
    if (inputElement) {
      inputElement.focus();
      inputElement.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const renderAvailableAssets = () => {
    const categories = [
      { name: "Stablecoins", assets: availableAssets.stablecoins, icon: "💵" },
      { name: "Ethereum Variants", assets: availableAssets.eth, icon: "🔷" },
      { name: "Bitcoin Variants", assets: availableAssets.btc, icon: "₿" },
      { name: "Other Tokens", assets: availableAssets.other, icon: "🪙" },
    ];

    return (
      <div style={{ display: "grid", gap: "2rem" }}>
        {categories.map((category) => (
          <div key={category.name}>
            <h3 style={{
              fontSize: "1.25rem",
              marginBottom: "1rem",
              color: "#35c19f",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}>
              <span>{category.icon}</span>
              {category.name}
            </h3>
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}>
              {category.assets.map((assetName) => {
                const isSelected = asset.toUpperCase() === assetName.toUpperCase();
                return (
                  <button
                    key={assetName}
                    onClick={() => handleAssetClick(assetName)}
                  style={{
                    padding: isMobile ? "0.5rem 1rem" : "0.75rem 1.5rem",
                    fontSize: isMobile ? "0.85rem" : "0.95rem",
                    fontWeight: "500",
                    color: isSelected ? "#35c19f" : "rgba(255, 255, 255, 0.8)",
                    backgroundColor: isSelected ? "rgba(53, 193, 159, 0.1)" : "transparent",
                    border: `1px solid ${isSelected ? "#35c19f" : "rgba(53, 193, 159, 0.3)"}`,
                    borderRadius: "0.5rem",
                    cursor: "pointer",
                    transition: "all 0.3s ease",
                    fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                  }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = "#35c19f";
                        e.currentTarget.style.color = "#35c19f";
                        e.currentTarget.style.backgroundColor = "rgba(53, 193, 159, 0.1)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = "rgba(53, 193, 159, 0.3)";
                        e.currentTarget.style.color = "rgba(255, 255, 255, 0.8)";
                        e.currentTarget.style.backgroundColor = "transparent";
                      }
                    }}
                  >
                    {assetName}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderAssetData = (data: AssetYieldData) => {
    const bestOpportunity: YieldOpportunity | null = data.bestOpportunity || (data.opportunities && data.opportunities.length > 0 ? data.opportunities[0] : null) || null;
    const alternatives = data.alternatives || (data.opportunities && data.opportunities.length > 1 ? data.opportunities.slice(1, 5) : []);
    const bestApy = data.summary?.bestApy || data.bestApy;
    const bestPlatform = data.summary?.bestPlatform || data.bestPlatform;
    const avgApy = data.summary?.avgApy || data.avgApy;
    const poolCount = data.summary?.poolCount || data.poolCount;

    return (
      <div>
        <div style={{ 
          marginBottom: "2rem", 
          padding: "2rem", 
          backgroundColor: "transparent",
          borderRadius: "1rem",
          border: "1px solid rgba(53, 193, 159, 0.2)",
        }}>
          <h2 style={{ 
            fontSize: "2rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            {data.asset} Yield Opportunities
          </h2>
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit, minmax(200px, 1fr))", 
            gap: isMobile ? "1rem" : "1.5rem",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
              <strong style={{ color: "#35c19f" }}>Best APY:</strong>{" "}
              <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatApy(bestApy)}</span>
            </div>
            <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
              <strong style={{ color: "#35c19f" }}>Best Platform:</strong>{" "}
              <span style={{ color: "#fff" }}>{bestPlatform}</span>
            </div>
            <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
              <strong style={{ color: "#35c19f" }}>Average APY:</strong>{" "}
              <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatApy(avgApy)}</span>
            </div>
            <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
              <strong style={{ color: "#35c19f" }}>Total Pools:</strong>{" "}
              <span style={{ color: "#fff", fontSize: "1.1rem" }}>{poolCount}</span>
            </div>
          </div>
        </div>

        {bestOpportunity && (
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>🏆 Best Opportunity</h2>
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "transparent",
              borderRadius: "0.5rem",
              border: "2px solid #35c19f",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ fontSize: "1.25rem", margin: 0 }}>
                {bestOpportunity.platform} - {bestOpportunity.asset}
              </h3>
              <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#35c19f" }}>
                {formatApy(bestOpportunity.apy)}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "1rem" }}>
              <div>
                <strong>Base APY:</strong> {formatApy(bestOpportunity.apyBase)}
              </div>
              <div>
                <strong>Reward APY:</strong> {formatApy(bestOpportunity.apyReward)}
              </div>
              <div>
                <strong>TVL:</strong> {formatUsd(bestOpportunity.tvl)}
              </div>
              <div>
                <strong>Chain:</strong> {bestOpportunity.chain}
              </div>
              <div>
                <strong>Type:</strong> {bestOpportunity.type}
              </div>
              <div>
                <strong>Risk:</strong>{" "}
                <span style={{ color: getRiskColor(bestOpportunity.riskLevel) }}>
                  {bestOpportunity.riskLevel.toUpperCase()}
                </span>
              </div>
            </div>
            {bestOpportunity.url && (
              <div style={{ marginTop: "1rem" }}>
                <a
                  href={bestOpportunity.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#007bff", textDecoration: "none" }}
                >
                  View on Platform →
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {alternatives && alternatives.length > 0 && (
        <div>
          <h2 style={{ 
            fontSize: "2rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            Alternative Opportunities
          </h2>
          <div style={{ display: "grid", gap: "1.5rem" }}>
            {alternatives.map((opp, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1.5rem",
                  backgroundColor: "transparent",
                  borderRadius: "1rem",
                  border: "1px solid rgba(53, 193, 159, 0.2)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                    <strong style={{ color: "#35c19f" }}>{opp.platform}</strong> - {opp.asset} ({opp.chain})
                  </div>
                  <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#35c19f" }}>
                    {formatApy(opp.apy)}
                  </div>
                </div>
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", 
                  gap: "1rem", 
                  fontSize: "0.9rem", 
                  color: "rgba(255, 255, 255, 0.6)" 
                }}>
                  <div>Base: <span style={{ color: "#fff" }}>{formatApy(opp.apyBase)}</span></div>
                  <div>Reward: <span style={{ color: "#fff" }}>{formatApy(opp.apyReward)}</span></div>
                  <div>TVL: <span style={{ color: "#fff" }}>{formatUsd(opp.tvl)}</span></div>
                  <div>
                    Risk: <span style={{ color: getRiskColor(opp.riskLevel) }}>{opp.riskLevel.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    );
  };

  const renderTopOpportunities = (data: TopOpportunitiesData) => (
    <div>
      <div style={{ 
        marginBottom: "2rem", 
        padding: "2rem", 
        backgroundColor: "transparent",
        borderRadius: "1rem",
        border: "1px solid rgba(53, 193, 159, 0.2)",
      }}>
        <h2 style={{ 
          fontSize: "2rem", 
          marginBottom: "1.5rem",
          color: "#fff",
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
        }}>
          Market Summary
        </h2>
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit, minmax(200px, 1fr))", 
          gap: isMobile ? "1rem" : "1.5rem",
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
        }}>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Total TVL:</strong>{" "}
            <span style={{ color: "#fff", fontSize: isMobile ? "1rem" : "1.1rem" }}>{formatUsd(data.summary.totalTvl)}</span>
          </div>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Average APY:</strong>{" "}
            <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatApy(data.summary.avgApy)}</span>
          </div>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Top Platform:</strong>{" "}
            <span style={{ color: "#fff" }}>{data.summary.topPlatform}</span>
          </div>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Total Pools:</strong>{" "}
            <span style={{ color: "#fff", fontSize: "1.1rem" }}>{data.summary.poolCount}</span>
          </div>
        </div>
      </div>

      {data.opportunities && data.opportunities.length > 0 && (
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ 
            fontSize: isMobile ? "1.5rem" : "2rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            Top Yield Opportunities
          </h2>
          <div style={{ display: "grid", gap: "1.5rem" }}>
            {data.opportunities.map((opp, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1.5rem",
                  backgroundColor: "transparent",
                  borderRadius: "1rem",
                  border: "1px solid rgba(53, 193, 159, 0.2)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                    <strong style={{ color: "#35c19f" }}>{opp.platform}</strong> - {opp.asset} ({opp.chain})
                  </div>
                  <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#35c19f" }}>
                    {formatApy(opp.apy)}
                  </div>
                </div>
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", 
                  gap: "1rem", 
                  fontSize: "0.9rem", 
                  color: "rgba(255, 255, 255, 0.6)" 
                }}>
                  <div>Base: <span style={{ color: "#fff" }}>{formatApy(opp.apyBase)}</span></div>
                  <div>Reward: <span style={{ color: "#fff" }}>{formatApy(opp.apyReward)}</span></div>
                  <div>TVL: <span style={{ color: "#fff" }}>{formatUsd(opp.tvl)}</span></div>
                  <div>Type: <span style={{ color: "#fff" }}>{opp.type}</span></div>
                  <div>
                    Risk: <span style={{ color: getRiskColor(opp.riskLevel) }}>{opp.riskLevel.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.byAsset && data.byAsset.length > 0 && (
        <div>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>By Asset</h2>
          <div style={{ display: "grid", gap: "1.5rem" }}>
            {data.byAsset.map((assetData) => (
              <div
                key={assetData.asset}
                style={{
                  padding: "1.5rem",
                  backgroundColor: "transparent",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(53, 193, 159, 0.2)",
                }}
              >
                <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>{assetData.asset}</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.5rem", marginBottom: "1rem" }}>
                  <div>
                    <strong>Best APY:</strong> {formatApy(assetData.bestApy)}
                  </div>
                  <div>
                    <strong>Platform:</strong> {assetData.bestPlatform}
                  </div>
                  <div>
                    <strong>Pools:</strong> {assetData.poolCount}
                  </div>
                </div>
                {assetData.opportunities && assetData.opportunities.length > 0 && (
                  <div style={{ padding: "0.75rem", backgroundColor: "transparent", borderRadius: "0.25rem", border: "1px solid rgba(53, 193, 159, 0.2)" }}>
                    <strong>{assetData.opportunities[0].platform}</strong>: {formatApy(assetData.opportunities[0].apy)} APY
                    {" "}(TVL: {formatUsd(assetData.opportunities[0].tvl)})
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ position: "relative", minHeight: "100vh", backgroundColor: "rgba(0, 0, 0, 0.8)" }}>
      {/* Hero Section */}
      <div style={{ 
        position: "relative", 
        width: "100%", 
        height: isMobile ? "50vh" : "60vh", 
        overflow: "hidden",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        paddingTop: isMobile ? "80px" : "0",
      }}>
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: "radial-gradient(circle at 30% 50%, rgba(53, 193, 159, 0.1) 0%, transparent 50%)",
          animation: "pulse 4s ease-in-out infinite",
        }} />
        
        <div style={{
          position: "absolute",
          top: isMobile ? "80px" : "100px",
          left: 0,
          width: "100%",
          height: "calc(100% - 100px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          zIndex: 10,
          padding: isMobile ? "1rem" : "2rem",
          paddingBottom: isMobile ? "10%" : "15%",
        }}>
          <h1 style={{ 
            fontSize: isMobile ? "1.75rem" : "2rem", 
            marginBottom: "0.1rem",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
          }}>
            DeFi Yield Opportunities
          </h1>
          
          <p style={{ 
            fontSize: isMobile ? "1rem" : "1.5rem", 
            color: "#35c19f",
            marginBottom: isMobile ? "1.5rem" : "2rem",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
            maxWidth: "800px",
            padding: isMobile ? "0 1rem" : "0",
          }}>
            Get DeFi yield curve opportunities from Aave, Curve, and Pendle. Organized by asset with best APY and risk levels
          </p>

          {!isConnected ? (
            <button
              onClick={connect}
              disabled={isConnecting}
              style={{
                padding: isMobile ? "0.75rem 2rem" : "1rem 3rem",
                fontSize: isMobile ? "1rem" : "1.25rem",
                fontWeight: "bold",
                color: "#fff",
                backgroundColor: "rgba(53, 193, 159, 0.6)",
                border: "2px solid #35c19f",
                borderRadius: "0.5rem",
                cursor: isConnecting ? "not-allowed" : "pointer",
                textShadow: "0 0 10px rgba(53, 193, 159, 0.5)",
                boxShadow: "0 0 20px rgba(53, 193, 159, 0.3)",
                transition: "all 0.3s ease",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                opacity: isConnecting ? 0.6 : 1,
                width: isMobile ? "auto" : "auto",
                maxWidth: isMobile ? "90%" : "none",
              }}
              onMouseEnter={(e) => {
                if (!isConnecting) {
                  e.currentTarget.style.transform = "scale(1.05)";
                  e.currentTarget.style.boxShadow = "0 0 30px rgba(53, 193, 159, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isConnecting) {
                  e.currentTarget.style.transform = "scale(1)";
                  e.currentTarget.style.boxShadow = "0 0 20px rgba(53, 193, 159, 0.3)";
                }
              }}
            >
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", width: "100%", maxWidth: "800px" }}>
              <p style={{ 
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                fontSize: isMobile ? "0.9rem" : "1rem",
                textAlign: "center",
              }}>
                <strong>Connected:</strong>{" "}
                <span style={{ fontFamily: "monospace", color: "#35c19f" }}>
                  {address?.slice(0, 6)}...{address?.slice(-4)}
                </span>
              </p>
              <div style={{ display: "flex", gap: isMobile ? "0.5rem" : "1rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center", width: "100%" }}>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Asset (optional):
                  <input
                    type="text"
                    value={asset}
                    onChange={(e) => setAsset(e.target.value)}
                    placeholder="USDC, ETH, WBTC"
                    style={{
                      marginLeft: "0.5rem",
                      padding: "0.5rem 1rem",
                      fontSize: "1rem",
                      border: "1px solid rgba(53, 193, 159, 0.3)",
                      borderRadius: "0.5rem",
                      width: "120px",
                      backgroundColor: "rgba(0, 0, 0, 0.5)",
                      color: "#fff",
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}
                  />
                </label>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Min APY (%):
                  <input
                    type="number"
                    value={minApy}
                    onChange={(e) => setMinApy(e.target.value)}
                    placeholder="5"
                    style={{
                      marginLeft: "0.5rem",
                      padding: "0.5rem 1rem",
                      fontSize: "1rem",
                      border: "1px solid rgba(53, 193, 159, 0.3)",
                      borderRadius: "0.5rem",
                      width: "80px",
                      backgroundColor: "rgba(0, 0, 0, 0.5)",
                      color: "#fff",
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}
                  />
                </label>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Max Risk:
                  <select
                    value={maxRisk}
                    onChange={(e) => setMaxRisk(e.target.value as "low" | "medium" | "high" | "")}
                    style={{
                      marginLeft: "0.5rem",
                      padding: "0.5rem 1rem",
                      fontSize: "1rem",
                      border: "1px solid rgba(53, 193, 159, 0.3)",
                      borderRadius: "0.5rem",
                      backgroundColor: "rgba(0, 0, 0, 0.5)",
                      color: "#fff",
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}
                  >
                    <option value="">Any</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
                <button
                  onClick={handleFetch}
                  disabled={isLoading}
                  style={{
                    padding: "1rem 3rem",
                    fontSize: "1.25rem",
                    fontWeight: "bold",
                    color: isLoading ? "rgba(255, 255, 255, 0.5)" : "#35c19f",
                    backgroundColor: "transparent",
                    border: "1px solid #35c19f",
                    borderRadius: "0.5rem",
                    cursor: isLoading ? "not-allowed" : "pointer",
                    transition: "all 0.3s ease",
                    fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    opacity: isLoading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoading) {
                      e.currentTarget.style.color = "#fff";
                      e.currentTarget.style.backgroundColor = "rgba(53, 193, 159, 0.2)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading) {
                      e.currentTarget.style.color = "#35c19f";
                      e.currentTarget.style.backgroundColor = "transparent";
                    }
                  }}
                >
                  {isLoading ? "Fetching..." : "Get Yield Opportunities"}
                </button>
              </div>
            </div>
          )}
          
          {walletError && (
            <p style={{ 
              color: "#ff6b6b", 
              marginTop: "1rem",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            }}>
              {walletError}
            </p>
          )}
        </div>
      </div>

      {/* Content Section */}
      <div style={{ 
        maxWidth: "1200px", 
        margin: "0 auto", 
        padding: isMobile ? "2rem 1rem" : "4rem 2rem",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
      }}>
        {error && (
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "transparent",
              color: "#ff6b6b",
              borderRadius: "0.5rem",
              marginBottom: "2rem",
              border: "1px solid rgba(255, 107, 107, 0.3)",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            }}
          >
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Available Assets List - shown before fetching */}
        {!result && !isLoading && (
          <div style={{
            marginBottom: "3rem",
            padding: isMobile ? "1.5rem" : "2rem",
            backgroundColor: "transparent",
            borderRadius: "1rem",
            border: "1px solid rgba(53, 193, 159, 0.2)",
          }}>
            <h2 style={{
              fontSize: isMobile ? "1.25rem" : "1.75rem",
              marginBottom: "1.5rem",
              color: "#fff",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            }}>
              Available Assets for Yield Opportunities
            </h2>
            <p style={{
              fontSize: isMobile ? "0.9rem" : "1rem",
              color: "rgba(255, 255, 255, 0.7)",
              marginBottom: "2rem",
              fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            }}>
              Click on any asset below to auto-fill the search field, or leave empty to see all opportunities.
            </p>
            
            {renderAvailableAssets()}
          </div>
        )}

      {result && (
        <>
          {("bestOpportunity" in result || ("summary" in result && "bestApy" in (result as any).summary)) && 
            renderAssetData(result as AssetYieldData)}
          {("opportunities" in result && Array.isArray((result as TopOpportunitiesData).opportunities)) && 
            renderTopOpportunities(result as TopOpportunitiesData)}
        </>
      )}
      
      {result && 
        ("opportunities" in result && Array.isArray((result as TopOpportunitiesData).opportunities) && (result as TopOpportunitiesData).opportunities.length === 0) && 
        (!("bestOpportunity" in result)) && (
        <div style={{
          padding: "3rem",
          textAlign: "center",
          color: "rgba(255, 255, 255, 0.6)",
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
        }}>
          No yield opportunities found matching your criteria. Try adjusting your filters or check if the DeFi Llama API is available.
        </div>
      )}
      </div>
    </div>
  );
}




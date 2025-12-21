import { useState, useEffect } from "react";
import { invokeEntrypoint } from "../lib/api";
import { useWallet } from "../lib/useWallet";

interface MemecoinData {
  symbol: string;
  name: string;
  network: "solana" | "ethereum";
  price: number;
  priceChange24h: number;
  priceChange1h: number;
  priceChange5m: number;
  volume24h: number;
  marketCap: number;
  liquidity: number;
  fdv: number;
  contractAddress: string;
  isHot: boolean;
  riskLevel: "low" | "medium" | "high" | "extreme";
  aiAnalysis?: AIAnalysis | null;
}

interface AIAnalysis {
  sentiment: "bullish" | "bearish" | "neutral";
  score: number;
  summary: string;
  keyFactors: string[];
  buySignal: boolean;
}

interface MemecoinResponse {
  trendingTokens: MemecoinData[];
  newListings: MemecoinData[];
  network?: string;
}

export function MemecoinAlerts() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [network, setNetwork] = useState<"solana" | "ethereum" | "all">("all");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<MemecoinResponse | MemecoinData | null>(null);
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
      const input: any = { network };
      if (query.trim()) {
        input.query = query.trim();
      }

      const response = await invokeEntrypoint(
        "memecoin-alerts",
        input,
        walletClient
      );

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.output?.data) {
        setResult(response.output.data);
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err: any) {
      let errorMessage = "Failed to fetch memecoins. Please try again.";
      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === "string") {
        errorMessage = err;
      } else if (err && typeof err === "object" && "message" in err) {
        errorMessage = String(err.message);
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

  const formatPercent = (value: number) => {
    const sign = value >= 0 ? "+" : "";
    return `${sign}${value.toFixed(2)}%`;
  };

  const getRiskColor = (risk: string) => {
    if (risk === "low") return "#28a745";
    if (risk === "medium") return "#ffc107";
    if (risk === "high") return "#fd7e14";
    return "#dc3545";
  };

  const renderTokenCard = (coin: MemecoinData, isNewListing: boolean = false) => {
    const aiAnalysis = coin.aiAnalysis;
    const sentimentColor = aiAnalysis?.sentiment === 'bullish' ? '#35c19f' : 
                          aiAnalysis?.sentiment === 'bearish' ? '#ff6b6b' : 
                          'rgba(255, 255, 255, 0.6)';
    
    return (
      <div
        key={coin.contractAddress}
        style={{
          padding: "1.5rem",
          backgroundColor: "rgba(255, 255, 255, 0.03)",
          backdropFilter: "blur(20px)",
          borderRadius: "1rem",
          border: `1px solid ${isNewListing ? 'rgba(255, 193, 7, 0.4)' : 'rgba(53, 193, 159, 0.2)'}`,
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          transition: "all 0.3s ease",
          position: "relative",
          overflow: "hidden",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-4px)";
          e.currentTarget.style.borderColor = isNewListing ? 'rgba(255, 193, 7, 0.6)' : 'rgba(53, 193, 159, 0.4)';
          e.currentTarget.style.boxShadow = "0 8px 32px rgba(0, 0, 0, 0.3)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.borderColor = isNewListing ? 'rgba(255, 193, 7, 0.4)' : 'rgba(53, 193, 159, 0.2)';
          e.currentTarget.style.boxShadow = "none";
        }}
      >
        {isNewListing && (
          <div style={{
            position: "absolute",
            top: "0.75rem",
            right: "0.75rem",
            padding: "0.25rem 0.75rem",
            backgroundColor: "rgba(255, 193, 7, 0.2)",
            color: "#ffc107",
            borderRadius: "0.5rem",
            fontSize: "0.75rem",
            fontWeight: "bold",
            textTransform: "uppercase",
          }}>
            🆕 New
          </div>
        )}
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div>
            <h3 style={{ margin: 0, color: "#fff", fontSize: "1.5rem", fontWeight: "bold" }}>
              {coin.symbol}
            </h3>
            <p style={{ margin: "0.25rem 0 0 0", color: "rgba(255, 255, 255, 0.6)", fontSize: "0.875rem" }}>
              {coin.name}
            </p>
          </div>
          <div style={{ 
            padding: "0.5rem 1rem", 
            backgroundColor: "rgba(53, 193, 159, 0.1)",
            borderRadius: "0.5rem",
            fontSize: "0.75rem",
            textTransform: "capitalize",
            color: "#35c19f",
          }}>
            {coin.network}
          </div>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "1.75rem", fontWeight: "bold", marginBottom: "0.5rem", color: "#fff" }}>
            ${coin.price.toFixed(8)}
          </div>
          <div style={{ 
            display: "flex", 
            gap: "1rem", 
            fontSize: "0.875rem",
            color: "rgba(255, 255, 255, 0.7)",
          }}>
            <span style={{ color: coin.priceChange24h >= 0 ? "#35c19f" : "#ff6b6b" }}>
              24h: {formatPercent(coin.priceChange24h)}
            </span>
            <span style={{ color: coin.priceChange1h >= 0 ? "#35c19f" : "#ff6b6b" }}>
              1h: {formatPercent(coin.priceChange1h)}
            </span>
          </div>
        </div>

        {aiAnalysis && (
          <div style={{
            marginBottom: "1rem",
            padding: "1rem",
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            borderRadius: "0.75rem",
            border: `1px solid ${sentimentColor}40`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <span style={{ 
                fontSize: "0.875rem", 
                fontWeight: "bold",
                color: sentimentColor,
                textTransform: "uppercase",
              }}>
                {aiAnalysis.sentiment} {aiAnalysis.buySignal && '🟢'}
              </span>
              <span style={{ 
                fontSize: "0.875rem", 
                color: sentimentColor,
              }}>
                Score: {aiAnalysis.score}/100
              </span>
            </div>
            <p style={{ 
              margin: "0.5rem 0", 
              color: "rgba(255, 255, 255, 0.9)",
              fontSize: "0.875rem",
              lineHeight: "1.4",
            }}>
              {aiAnalysis.summary}
            </p>
            {aiAnalysis.keyFactors && aiAnalysis.keyFactors.length > 0 && (
              <div style={{ marginTop: "0.75rem", fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.7)" }}>
                {aiAnalysis.keyFactors.slice(0, 2).map((factor, idx) => (
                  <div key={idx} style={{ marginTop: "0.25rem" }}>• {factor}</div>
                ))}
              </div>
            )}
          </div>
        )}

        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "1fr 1fr", 
          gap: "0.75rem",
          fontSize: "0.75rem",
          color: "rgba(255, 255, 255, 0.7)",
        }}>
          <div>
            <div style={{ color: "rgba(255, 255, 255, 0.5)" }}>Volume</div>
            <div style={{ color: "#fff", fontWeight: "500" }}>{formatUsd(coin.volume24h)}</div>
          </div>
          <div>
            <div style={{ color: "rgba(255, 255, 255, 0.5)" }}>Liquidity</div>
            <div style={{ color: "#fff", fontWeight: "500" }}>{formatUsd(coin.liquidity)}</div>
          </div>
        </div>

        <div style={{ marginTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span
            style={{
              padding: "0.375rem 0.75rem",
              backgroundColor: getRiskColor(coin.riskLevel) + "30",
              color: getRiskColor(coin.riskLevel),
              borderRadius: "0.5rem",
              fontSize: "0.75rem",
              textTransform: "uppercase",
              fontWeight: "500",
            }}
          >
            {coin.riskLevel} Risk
          </span>
          {coin.isHot && (
            <span style={{ fontSize: "1.25rem" }}>🔥</span>
          )}
        </div>
      </div>
    );
  };

  const renderMemecoinData = (data: MemecoinResponse) => (
    <div>
      {data.trendingTokens && data.trendingTokens.length > 0 && (
        <div style={{ marginBottom: "3rem" }}>
          <h2 style={{ 
            fontSize: "2.5rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            fontWeight: "bold",
          }}>
            📈 Trending Tokens Worth Buying
          </h2>
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", 
            gap: "1.5rem",
            width: "100%",
          }}>
            {data.trendingTokens.map((coin) => renderTokenCard(coin, false))}
          </div>
          {data.trendingTokens.length === 0 && (
            <div style={{
              padding: "2rem",
              textAlign: "center",
              color: "rgba(255, 255, 255, 0.6)",
            }}>
              No trending tokens found. Try selecting a specific network.
            </div>
          )}
        </div>
      )}

      {data.newListings && data.newListings.length > 0 && (
        <div>
          <h2 style={{ 
            fontSize: "2.5rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            fontWeight: "bold",
          }}>
            🆕 New Listings
          </h2>
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", 
            gap: "1.5rem",
            width: "100%",
          }}>
            {data.newListings.map((coin) => renderTokenCard(coin, true))}
          </div>
          {data.newListings.length === 0 && (
            <div style={{
              padding: "2rem",
              textAlign: "center",
              color: "rgba(255, 255, 255, 0.6)",
            }}>
              No new listings found. Try selecting a specific network.
            </div>
          )}
        </div>
      )}

      {(!data.trendingTokens || data.trendingTokens.length === 0) && 
       (!data.newListings || data.newListings.length === 0) && (
        <div style={{
          padding: "3rem",
          textAlign: "center",
          color: "rgba(255, 255, 255, 0.6)",
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
        }}>
          No tokens found. Try selecting a different network.
        </div>
      )}
    </div>
  );

  const renderSingleCoin = (coin: MemecoinData) => {
    const aiAnalysis = coin.aiAnalysis;
    return (
      <div style={{ 
        padding: "2rem", 
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        backdropFilter: "blur(20px)",
        borderRadius: "1rem",
        border: "1px solid rgba(53, 193, 159, 0.2)",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
        fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
      }}>
        <h2 style={{ 
          fontSize: "2rem", 
          marginBottom: "1.5rem",
          color: "#fff",
        }}>
          {coin.name} ({coin.symbol})
        </h2>
        <div style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
          gap: "1.5rem",
          color: "rgba(255, 255, 255, 0.8)",
          marginBottom: aiAnalysis ? "2rem" : "0",
        }}>
          <div>
            <strong style={{ color: "#35c19f" }}>Price:</strong>{" "}
            <span style={{ color: "#fff" }}>${coin.price.toFixed(6)}</span>
          </div>
          <div style={{ color: coin.priceChange24h >= 0 ? "#35c19f" : "#ff6b6b" }}>
            <strong style={{ color: "#35c19f" }}>24h Change:</strong> {formatPercent(coin.priceChange24h)}
          </div>
          <div>
            <strong style={{ color: "#35c19f" }}>Market Cap:</strong>{" "}
            <span style={{ color: "#fff" }}>{formatUsd(coin.marketCap)}</span>
          </div>
          <div>
            <strong style={{ color: "#35c19f" }}>Volume 24h:</strong>{" "}
            <span style={{ color: "#fff" }}>{formatUsd(coin.volume24h)}</span>
          </div>
          <div>
            <strong style={{ color: "#35c19f" }}>Network:</strong>{" "}
            <span style={{ color: "#fff", textTransform: "capitalize" }}>{coin.network}</span>
          </div>
          <div>
            <strong style={{ color: "#35c19f" }}>Risk Level:</strong>{" "}
            <span style={{ color: getRiskColor(coin.riskLevel) }}>{coin.riskLevel.toUpperCase()}</span>
          </div>
        </div>
        {aiAnalysis && (
          <div style={{
            marginTop: "2rem",
            padding: "1.5rem",
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            borderRadius: "0.75rem",
            border: `1px solid ${aiAnalysis.sentiment === 'bullish' ? 'rgba(53, 193, 159, 0.4)' : aiAnalysis.sentiment === 'bearish' ? 'rgba(255, 107, 107, 0.4)' : 'rgba(255, 255, 255, 0.2)'}`,
          }}>
            <h3 style={{ 
              color: aiAnalysis.sentiment === 'bullish' ? '#35c19f' : aiAnalysis.sentiment === 'bearish' ? '#ff6b6b' : 'rgba(255, 255, 255, 0.8)',
              marginBottom: "1rem",
              fontSize: "1.25rem",
            }}>
              AI Analysis {aiAnalysis.buySignal && '🟢'}
            </h3>
            <p style={{ color: "rgba(255, 255, 255, 0.9)", marginBottom: "1rem", lineHeight: "1.6" }}>
              {aiAnalysis.summary}
            </p>
            {aiAnalysis.keyFactors && aiAnalysis.keyFactors.length > 0 && (
              <div>
                <strong style={{ color: "#35c19f", display: "block", marginBottom: "0.5rem" }}>Key Factors:</strong>
                <ul style={{ margin: 0, paddingLeft: "1.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
                  {aiAnalysis.keyFactors.map((factor, idx) => (
                    <li key={idx} style={{ marginBottom: "0.25rem" }}>{factor}</li>
                  ))}
                </ul>
              </div>
            )}
            <div style={{ marginTop: "1rem", color: "rgba(255, 255, 255, 0.7)", fontSize: "0.875rem" }}>
              Score: {aiAnalysis.score}/100
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ position: "relative", minHeight: "100vh", backgroundColor: "rgba(0, 0, 0, 0.8)" }}>
      {/* Hero Section */}
      <div style={{ 
        position: "relative", 
        width: "100%", 
        height: isMobile ? "50vh" : "60vh", 
        overflow: "hidden",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        paddingTop: isMobile ? "120px" : "0", // Add padding on mobile to account for header
      }}>
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: "radial-gradient(circle at 30% 50%, rgba(53, 193, 159, 0.1) 0%, transparent 50%)",
          animation: "pulse 4s ease-in-out infinite",
          zIndex: 1,
        }} />
        
        <div style={{
          position: "absolute",
          top: isMobile ? "120px" : "100px",
          left: 0,
          width: "100%",
          height: "calc(100% - 100px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          zIndex: 15,
          padding: isMobile ? "1rem" : "2rem",
          paddingTop: isMobile ? "3rem" : "0",
          paddingBottom: isMobile ? "10%" : "15%",
        }}>
          <h1 style={{ 
            fontSize: isMobile ? "2rem" : "4rem", 
            marginBottom: "0.1rem",
            marginTop: isMobile ? "1.5rem" : "0",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
          }}>
            Memecoins
          </h1>
          
          <p style={{ 
            fontSize: isMobile ? "1rem" : "1.5rem", 
            color: "#35c19f",
            marginBottom: "2rem",
            marginTop: isMobile ? "1rem" : "0",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
            maxWidth: "800px",
            padding: isMobile ? "0 1rem" : "0",
          }}>
            Discover trending tokens worth buying and new listings with AI-powered analysis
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
                position: "relative",
                zIndex: 20,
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
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <p style={{ 
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                <strong>Connected:</strong>{" "}
                <span style={{ fontFamily: "monospace", color: "#35c19f" }}>
                  {address?.slice(0, 6)}...{address?.slice(-4)}
                </span>
              </p>
              <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Network:
                  <select
                    value={network}
                    onChange={(e) => setNetwork(e.target.value as "solana" | "ethereum" | "all")}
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
                    <option value="all">All Networks</option>
                    <option value="solana">Solana</option>
                    <option value="ethereum">Ethereum</option>
                  </select>
                </label>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Search Token:
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Address or symbol"
                    style={{
                      marginLeft: "0.5rem",
                      padding: "0.5rem 1rem",
                      fontSize: "1rem",
                      border: "1px solid rgba(53, 193, 159, 0.3)",
                      borderRadius: "0.5rem",
                      width: "200px",
                      backgroundColor: "rgba(0, 0, 0, 0.5)",
                      color: "#fff",
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}
                  />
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
                  {isLoading ? "Fetching..." : "Get Memecoins"}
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
        paddingTop: isMobile ? "3rem" : "4rem",
        backgroundColor: "#000",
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

        {result && (
          <>
            {("trendingTokens" in result || "newListings" in result) && renderMemecoinData(result as MemecoinResponse)}
            {("symbol" in result && !("trendingTokens" in result)) && renderSingleCoin(result as MemecoinData)}
          </>
        )}
      </div>
    </div>
  );
}






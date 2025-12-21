import { useState, useEffect } from "react";
import { invokeEntrypoint } from "../lib/api";
import { useWallet } from "../lib/useWallet";

interface FundingRateData {
  exchange: string;
  asset: string;
  rate: number;
  nextFundingTime: string;
  markPrice?: number;
}

interface PriceAnalysis {
  currentPrice: number;
  emaPrice: number;
  priceTrend?: "up" | "down" | "neutral";
  volatility?: number;
  fundingRateCorrelation?: number;
}

interface AIRecommendation {
  recommendation: "LONG" | "SHORT";
  confidence: number;
  reasoning: string;
  keyFactors: string[];
  riskLevel: "low" | "medium" | "high";
  leverage: number;
  entryPrice: number;
  targetPrice: number;
  watchOut: string[];
}

interface AssetAnalysis {
  asset: string;
  rates: FundingRateData[];
  averageRate: number;
  spread: number;
  arbitrageOpportunity: boolean;
  priceAnalysis?: PriceAnalysis;
  aiRecommendation?: AIRecommendation;
}

export function FundingArbitrage() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AssetAnalysis[] | null>(null);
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
      const response = await invokeEntrypoint(
        "funding-arbitrage",
        {},
        walletClient
      );

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.output?.data) {
        // Response is always an array of asset analyses with AI recommendations
        if (Array.isArray(response.output.data)) {
          setResult(response.output.data);
        } else {
          throw new Error("Unexpected response format: expected array");
        }
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err: any) {
      let errorMessage = "Failed to fetch funding rates. Please try again.";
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

  const formatRate = (rate: number) => {
    return `${(rate * 100).toFixed(4)}%`;
  };

  const getRecommendationColor = (rec?: "LONG" | "SHORT") => {
    if (!rec) return "#6c757d";
    if (rec === "LONG") return "#28a745";
    if (rec === "SHORT") return "#dc3545";
    return "#6c757d";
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
        paddingTop: isMobile ? "80px" : "0", // Add padding on mobile to account for header
      }}>
        {/* Subtle animated background effect */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: "radial-gradient(circle at 30% 50%, rgba(53, 193, 159, 0.1) 0%, transparent 50%)",
          animation: "pulse 4s ease-in-out infinite",
        }} />
        
        {/* Hero Content */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          zIndex: 10,
          padding: isMobile ? "1rem" : "2rem",
          paddingBottom: isMobile ? "10%" : "15%",
        }}>
          <h1 style={{ 
            fontSize: isMobile ? "2rem" : "4rem", 
            marginBottom: "0.5rem",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
          }}>
            {isMobile ? "Signals" : "Funding Rate Arbitrage Signals"}
          </h1>
          
          <p style={{ 
            fontSize: isMobile ? "1rem" : "1.5rem", 
            color: "#35c19f",
            marginBottom: "2rem",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
            maxWidth: "800px",
            padding: isMobile ? "0 1rem" : "0",
          }}>
            Get real-time funding rates from Hyperliquid, Extended, Paradex, Binance Futures, Lighter, and EdgeX with AI-powered trading recommendations
          </p>

          {!isConnected ? (
            <button
              onClick={connect}
              disabled={isConnecting}
              style={{
                padding: "1rem 3rem",
                fontSize: "1.25rem",
                fontWeight: "bold",
                color: "#35c19f",
                backgroundColor: "transparent",
                border: "1px solid #35c19f",
                borderRadius: "0.5rem",
                cursor: isConnecting ? "not-allowed" : "pointer",
                transition: "all 0.3s ease",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                opacity: isConnecting ? 0.6 : 1,
              }}
              onMouseEnter={(e) => {
                if (!isConnecting) {
                  e.currentTarget.style.color = "#fff";
                  e.currentTarget.style.backgroundColor = "rgba(53, 193, 159, 0.2)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isConnecting) {
                  e.currentTarget.style.color = "#35c19f";
                  e.currentTarget.style.backgroundColor = "transparent";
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
                {isLoading ? "Fetching..." : "Get Funding Rate Signals"}
              </button>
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
        maxWidth: "1400px", 
        margin: "0 auto", 
        padding: "4rem 2rem",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
      }}>
        {/* Info Cards Section - Show when not connected or no results */}
        {!isConnected && !result && (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "2rem",
            marginBottom: "4rem",
          }}>
            <div style={{
              padding: "2rem",
              backgroundColor: "transparent",
              borderRadius: "1rem",
              border: "1px solid rgba(53, 193, 159, 0.2)",
            }}>
              <div style={{
                fontSize: "2.5rem",
                marginBottom: "1rem",
                color: "#35c19f",
              }}>📊</div>
              <h3 style={{
                fontSize: "1.5rem",
                color: "#fff",
                marginBottom: "0.5rem",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Real-Time Data
              </h3>
              <p style={{
                color: "rgba(255, 255, 255, 0.7)",
                lineHeight: "1.6",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Get live funding rates from multiple exchanges including Hyperliquid, Binance, and more
              </p>
            </div>
            
            <div style={{
              padding: "2rem",
              backgroundColor: "transparent",
              borderRadius: "1rem",
              border: "1px solid rgba(53, 193, 159, 0.2)",
            }}>
              <div style={{
                fontSize: "2.5rem",
                marginBottom: "1rem",
                color: "#35c19f",
              }}>🤖</div>
              <h3 style={{
                fontSize: "1.5rem",
                color: "#fff",
                marginBottom: "0.5rem",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                AI-Powered Analysis
              </h3>
              <p style={{
                color: "rgba(255, 255, 255, 0.7)",
                lineHeight: "1.6",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Advanced AI recommendations with confidence scores, risk assessment, and entry/exit points
              </p>
            </div>
            
            <div style={{
              padding: "2rem",
              backgroundColor: "transparent",
              borderRadius: "1rem",
              border: "1px solid rgba(53, 193, 159, 0.2)",
            }}>
              <div style={{
                fontSize: "2.5rem",
                marginBottom: "1rem",
                color: "#35c19f",
              }}>⚡</div>
              <h3 style={{
                fontSize: "1.5rem",
                color: "#fff",
                marginBottom: "0.5rem",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Arbitrage Opportunities
              </h3>
              <p style={{
                color: "rgba(255, 255, 255, 0.7)",
                lineHeight: "1.6",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Identify profitable funding rate spreads across different exchanges and platforms
              </p>
            </div>
          </div>
        )}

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

        {result && result.length > 0 && (
          <div style={{ display: "grid", gap: "2rem" }}>
            {result.map((analysis) => (
              <div
                key={analysis.asset}
                style={{
                  padding: "2rem",
                  backgroundColor: "transparent",
                  borderRadius: "1rem",
                  border: "1px solid rgba(53, 193, 159, 0.2)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                  <h2 style={{ 
                    fontSize: "2rem", 
                    margin: 0,
                    color: "#fff",
                    fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                  }}>
                    {analysis.asset}
                  </h2>
                  {analysis.arbitrageOpportunity && (
                    <span
                      style={{
                        padding: "0.5rem 1rem",
                        backgroundColor: "transparent",
                        color: "#ffc107",
                        borderRadius: "0.5rem",
                        fontSize: "0.875rem",
                        fontWeight: "bold",
                        border: "1px solid rgba(255, 193, 7, 0.3)",
                        fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                      }}
                    >
                      Arbitrage Opportunity
                    </span>
                  )}
                </div>

                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
                  gap: "1.5rem", 
                  marginBottom: "1.5rem",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                    <strong style={{ color: "#35c19f" }}>Average Rate:</strong>{" "}
                    <span style={{ color: analysis.averageRate >= 0 ? "#35c19f" : "#ff6b6b" }}>
                      {formatRate(analysis.averageRate)}
                    </span>
                  </div>
                  <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                    <strong style={{ color: "#35c19f" }}>Spread:</strong>{" "}
                    <span style={{ color: "#fff" }}>{formatRate(analysis.spread)}</span>
                  </div>
                  {analysis.priceAnalysis && (
                    <>
                      <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                        <strong style={{ color: "#35c19f" }}>Current Price:</strong>{" "}
                        <span style={{ color: "#fff" }}>${analysis.priceAnalysis.currentPrice.toFixed(2)}</span>
                      </div>
                      <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                        <strong style={{ color: "#35c19f" }}>Price Trend:</strong>{" "}
                        <span style={{
                          color: analysis.priceAnalysis.priceTrend === "up" ? "#35c19f" : 
                                 analysis.priceAnalysis.priceTrend === "down" ? "#ff6b6b" : "rgba(255, 255, 255, 0.6)"
                        }}>
                          {analysis.priceAnalysis.priceTrend?.toUpperCase() || "N/A"}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {analysis.rates && analysis.rates.length > 0 && (
                  <div style={{ marginBottom: "1.5rem" }}>
                    <h3 style={{ 
                      fontSize: "1.25rem", 
                      marginBottom: "1rem",
                      color: "#fff",
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}>
                      Rates by Exchange
                    </h3>
                    <div style={{ display: "grid", gap: "0.75rem" }}>
                      {analysis.rates.map((rate, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: "1rem",
                            backgroundColor: "transparent",
                            borderRadius: "0.5rem",
                            display: "flex",
                            justifyContent: "space-between",
                            border: "1px solid rgba(53, 193, 159, 0.1)",
                            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                          }}
                        >
                          <span style={{ color: "#fff" }}>
                            <strong style={{ color: "#35c19f" }}>{rate.exchange}:</strong>{" "}
                            <span style={{ color: rate.rate >= 0 ? "#35c19f" : "#ff6b6b" }}>
                              {formatRate(rate.rate)}
                            </span>
                          </span>
                          {rate.markPrice && (
                            <span style={{ color: "rgba(255, 255, 255, 0.6)" }}>
                              Mark: ${rate.markPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.aiRecommendation && (
                  <div
                    style={{
                      padding: "1.5rem",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      borderRadius: "0.75rem",
                      border: `2px solid ${getRecommendationColor(analysis.aiRecommendation.recommendation)}`,
                      fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                      <h3 style={{ 
                        fontSize: "1.5rem", 
                        margin: 0,
                        color: "#fff",
                      }}>
                        AI Recommendation:{" "}
                        <span style={{ 
                          color: getRecommendationColor(analysis.aiRecommendation.recommendation),
                          textShadow: `0 0 10px ${getRecommendationColor(analysis.aiRecommendation.recommendation)}`,
                        }}>
                          {analysis.aiRecommendation.recommendation}
                        </span>
                      </h3>
                      <span
                        style={{
                          padding: "0.5rem 1rem",
                          backgroundColor: "transparent",
                          color: analysis.aiRecommendation.riskLevel === "low" ? "#35c19f" :
                                 analysis.aiRecommendation.riskLevel === "high" ? "#ff6b6b" : "#ffc107",
                          borderRadius: "0.5rem",
                          fontSize: "0.875rem",
                          fontWeight: "bold",
                          border: `1px solid ${analysis.aiRecommendation.riskLevel === "low" ? "rgba(53, 193, 159, 0.3)" :
                                 analysis.aiRecommendation.riskLevel === "high" ? "rgba(255, 107, 107, 0.3)" : "rgba(255, 193, 7, 0.3)"}`,
                        }}
                      >
                        {analysis.aiRecommendation.riskLevel.toUpperCase()} RISK
                      </span>
                    </div>
                    <p style={{ 
                      marginBottom: "1rem", 
                      lineHeight: "1.6",
                      color: "rgba(255, 255, 255, 0.8)",
                    }}>
                      <strong style={{ color: "#35c19f" }}>Confidence:</strong>{" "}
                      <span style={{ color: "#fff" }}>{(analysis.aiRecommendation.confidence * 100).toFixed(0)}%</span>
                    </p>
                    <p style={{ 
                      marginBottom: "1rem", 
                      lineHeight: "1.6",
                      color: "rgba(255, 255, 255, 0.9)",
                    }}>
                      {analysis.aiRecommendation.reasoning}
                    </p>
                    
                    {/* Trading Parameters */}
                    <div style={{ 
                      marginTop: "1.5rem", 
                      padding: "1.5rem", 
                      backgroundColor: "transparent",
                      borderRadius: "0.5rem",
                      border: "1px solid rgba(53, 193, 159, 0.2)",
                    }}>
                      <h4 style={{ 
                        fontSize: "1.25rem", 
                        marginBottom: "1rem", 
                        fontWeight: "bold",
                        color: "#35c19f",
                      }}>
                        Trading Parameters
                      </h4>
                      <div style={{ 
                        display: "grid", 
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
                        gap: "1rem",
                        color: "rgba(255, 255, 255, 0.8)",
                      }}>
                        <div>
                          <strong style={{ color: "#35c19f" }}>Leverage:</strong>{" "}
                          <span style={{ color: "#fff" }}>{analysis.aiRecommendation.leverage}x</span>
                        </div>
                        <div>
                          <strong style={{ color: "#35c19f" }}>Entry Price:</strong>{" "}
                          <span style={{ color: "#fff" }}>${analysis.aiRecommendation.entryPrice.toFixed(2)}</span>
                        </div>
                        <div style={{ color: "#35c19f" }}>
                          <strong>Target Price:</strong>{" "}
                          <span style={{ color: "#35c19f", textShadow: "0 0 10px rgba(53, 193, 159, 0.5)" }}>
                            ${analysis.aiRecommendation.targetPrice.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: "1.5rem" }}>
                      <strong style={{ color: "#35c19f", fontSize: "1.1rem" }}>Key Factors:</strong>
                      <ul style={{ marginTop: "0.75rem", paddingLeft: "1.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
                        {analysis.aiRecommendation.keyFactors.map((factor, idx) => (
                          <li key={idx} style={{ marginBottom: "0.5rem", lineHeight: "1.6" }}>{factor}</li>
                        ))}
                      </ul>
                    </div>

                    {analysis.aiRecommendation.watchOut && analysis.aiRecommendation.watchOut.length > 0 && (
                      <div style={{ 
                        marginTop: "1.5rem", 
                        padding: "1rem", 
                        backgroundColor: "transparent",
                        borderRadius: "0.5rem", 
                        borderLeft: "4px solid #ffc107",
                        border: "1px solid rgba(255, 193, 7, 0.3)",
                      }}>
                        <strong style={{ color: "#ffc107" }}>⚠️ Watch Out:</strong>
                        <ul style={{ marginTop: "0.75rem", paddingLeft: "1.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
                          {analysis.aiRecommendation.watchOut.map((warning, idx) => (
                            <li key={idx} style={{ marginBottom: "0.5rem", lineHeight: "1.6" }}>{warning}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}







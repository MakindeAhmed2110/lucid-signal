import { useState } from "react";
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
}

interface MemecoinAlert {
  type: "pump" | "dump" | "volume_spike" | "new_listing";
  coin: MemecoinData;
  message: string;
  timestamp: string;
}

interface NetworkData {
  network: string;
  coins: MemecoinData[];
  alerts: MemecoinAlert[];
}

interface SummaryData {
  totalMarketCap: number;
  total24hVolume: number;
  topGainers: MemecoinData[];
  topLosers: MemecoinData[];
  hotCoins: MemecoinData[];
  activeAlerts: MemecoinAlert[];
}

export function MemecoinAlerts() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [network, setNetwork] = useState<"solana" | "ethereum" | "all">("all");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<NetworkData | SummaryData | MemecoinData | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      let errorMessage = "Failed to fetch memecoin alerts. Please try again.";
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

  const renderSummary = (data: SummaryData) => (
    <div>
      <div style={{ 
        marginBottom: "2rem", 
        padding: "2rem", 
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        backdropFilter: "blur(20px)",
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
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
          gap: "1.5rem",
          fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
        }}>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Total Market Cap:</strong>{" "}
            <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatUsd(data.totalMarketCap)}</span>
          </div>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>24h Volume:</strong>{" "}
            <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatUsd(data.total24hVolume)}</span>
          </div>
          <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
            <strong style={{ color: "#35c19f" }}>Active Alerts:</strong>{" "}
            <span style={{ color: "#fff", fontSize: "1.1rem" }}>{data.activeAlerts.length}</span>
          </div>
        </div>
      </div>

      {data.hotCoins && data.hotCoins.length > 0 && (
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>🔥 Hot Coins</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
            {data.hotCoins.map((coin, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1rem",
                  backgroundColor: "#f8f9fa",
                  borderRadius: "0.5rem",
                  border: "1px solid #dee2e6",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <h3 style={{ margin: 0 }}>{coin.symbol}</h3>
                  <span style={{ fontSize: "0.875rem", color: "#666", textTransform: "capitalize" }}>
                    {coin.network}
                  </span>
                </div>
                <div style={{ fontSize: "1.25rem", fontWeight: "bold", marginBottom: "0.5rem" }}>
                  ${coin.price.toFixed(6)}
                </div>
                <div style={{ color: coin.priceChange24h >= 0 ? "#28a745" : "#dc3545" }}>
                  {formatPercent(coin.priceChange24h)} (24h)
                </div>
                <div style={{ fontSize: "0.875rem", color: "#666", marginTop: "0.5rem" }}>
                  MCap: {formatUsd(coin.marketCap)} | Vol: {formatUsd(coin.volume24h)}
                </div>
                <div style={{ marginTop: "0.5rem" }}>
                  <span
                    style={{
                      padding: "0.25rem 0.5rem",
                      backgroundColor: getRiskColor(coin.riskLevel),
                      color: "white",
                      borderRadius: "0.25rem",
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                    }}
                  >
                    {coin.riskLevel} Risk
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.activeAlerts && data.activeAlerts.length > 0 && (
        <div>
          <h2 style={{ 
            fontSize: "2rem", 
            marginBottom: "1.5rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            🚨 Active Alerts
          </h2>
          <div style={{ display: "grid", gap: "1rem" }}>
            {data.activeAlerts.map((alert, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1.5rem",
                  backgroundColor: "transparent",
                  borderRadius: "0.75rem",
                  border: `2px solid ${alert.type === "pump" ? "rgba(53, 193, 159, 0.5)" : alert.type === "dump" ? "rgba(255, 107, 107, 0.5)" : "rgba(255, 193, 7, 0.5)"}`,
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}
              >
                <div style={{ 
                  fontWeight: "bold", 
                  marginBottom: "0.75rem",
                  color: alert.type === "pump" ? "#35c19f" : alert.type === "dump" ? "#ff6b6b" : "#ffc107",
                  fontSize: "1.1rem",
                }}>
                  {alert.type.toUpperCase().replace("_", " ")}: {alert.coin.symbol}
                </div>
                <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>{alert.message}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderNetworkData = (data: NetworkData) => (
    <div>
      <h2 style={{ 
        fontSize: "2rem", 
        marginBottom: "1.5rem", 
        textTransform: "capitalize",
        color: "#fff",
        fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
      }}>
        {data.network} Memecoins
      </h2>
      {data.coins && data.coins.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
          {data.coins.map((coin, idx) => (
            <div
              key={idx}
              style={{
                padding: "1.5rem",
                backgroundColor: "transparent",
                backdropFilter: "blur(20px)",
                borderRadius: "1rem",
                border: "1px solid rgba(53, 193, 159, 0.2)",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "1.5rem" }}>{coin.symbol}</h3>
                {coin.isHot && <span style={{ fontSize: "1.25rem" }}>🔥</span>}
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: "bold", marginBottom: "0.5rem", color: "#fff" }}>
                ${coin.price.toFixed(6)}
              </div>
              <div style={{ color: coin.priceChange24h >= 0 ? "#35c19f" : "#ff6b6b", fontSize: "1.1rem" }}>
                {formatPercent(coin.priceChange24h)} (24h)
              </div>
            </div>
          ))}
        </div>
      )}
      {data.alerts && data.alerts.length > 0 && (
        <div>
          <h3 style={{ 
            fontSize: "1.5rem", 
            marginBottom: "1rem",
            color: "#fff",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
          }}>
            Alerts
          </h3>
          <div style={{ display: "grid", gap: "1rem" }}>
            {data.alerts.map((alert, idx) => (
              <div
                key={idx}
                style={{
                  padding: "1.5rem",
                  backgroundColor: alert.type === "pump" ? "rgba(53, 193, 159, 0.1)" : "rgba(255, 107, 107, 0.1)",
                  borderRadius: "0.75rem",
                  border: `2px solid ${alert.type === "pump" ? "rgba(53, 193, 159, 0.5)" : "rgba(255, 107, 107, 0.5)"}`,
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}
              >
                <strong style={{ color: alert.type === "pump" ? "#35c19f" : "#ff6b6b" }}>
                  {alert.type.toUpperCase()}:
                </strong>{" "}
                <span style={{ color: "rgba(255, 255, 255, 0.8)" }}>{alert.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderSingleCoin = (coin: MemecoinData) => (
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
    </div>
  );

  return (
    <div style={{ position: "relative", minHeight: "100vh", backgroundColor: "rgba(0, 0, 0, 0.8)" }}>
      {/* Hero Section */}
      <div style={{ 
        position: "relative", 
        width: "100%", 
        height: "60vh", 
        overflow: "hidden",
        backgroundColor: "rgba(0, 0, 0, 0.8)",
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
          top: "100px",
          left: 0,
          width: "100%",
          height: "calc(100% - 100px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          zIndex: 10,
          padding: "2rem",
          paddingBottom: "15%",
        }}>
          <h1 style={{ 
            fontSize: "4rem", 
            marginBottom: "0.5rem",
            color: "#fff",
            textShadow: "0 0 20px rgba(53, 193, 159, 0.5)",
            fontWeight: "bold",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
          }}>
            Memecoin Alerts
          </h1>
          
          <p style={{ 
            fontSize: "1.5rem", 
            color: "#35c19f",
            marginBottom: "2rem",
            textShadow: "0 0 10px rgba(53, 193, 159, 0.3)",
            fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
            textAlign: "center",
            maxWidth: "800px",
          }}>
            Get real-time memecoin alerts for Solana and Ethereum. Detects pumps, dumps, and volume spikes
          </p>

          {!isConnected ? (
            <button
              onClick={connect}
              disabled={isConnecting}
              style={{
                padding: "1rem 3rem",
                fontSize: "1.25rem",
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
                  {isLoading ? "Fetching..." : "Get Memecoin Alerts"}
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
        padding: "4rem 2rem",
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
            {("totalMarketCap" in result) && renderSummary(result as SummaryData)}
            {("network" in result && "coins" in result) && renderNetworkData(result as NetworkData)}
            {("symbol" in result && !("coins" in result)) && renderSingleCoin(result as MemecoinData)}
          </>
        )}
      </div>
    </div>
  );
}





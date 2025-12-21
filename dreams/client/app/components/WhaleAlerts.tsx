import { useState } from "react";
import { invokeEntrypoint } from "../lib/api";
import { useWallet } from "../lib/useWallet";

interface WhaleTransaction {
  hash: string;
  network: "solana" | "starknet";
  from: string;
  to: string;
  amount: number;
  token: string;
  usdValue: number;
  timestamp: string;
  type: "transfer" | "swap" | "bridge" | "unknown";
}

interface WhaleAlertSummary {
  network: string;
  totalVolume: number;
  transactionCount: number;
  largestTransaction: WhaleTransaction | null;
  recentTransactions: WhaleTransaction[];
}

interface WhaleAlertsData {
  timestamp: string;
  totalVolumeUsd: number;
  networks: WhaleAlertSummary[];
  topTransactions: WhaleTransaction[];
}

export function WhaleAlerts() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [network, setNetwork] = useState<"solana" | "starknet" | "all">("all");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<WhaleAlertsData | null>(null);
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
      const response = await invokeEntrypoint(
        "whale-alerts",
        { network },
        walletClient
      );

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.output) {
        setResult(response.output);
      } else {
        throw new Error("Unexpected response format");
      }
    } catch (err: any) {
      let errorMessage = "Failed to fetch whale alerts. Please try again.";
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
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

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
            Whale Alerts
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
            Monitor large transactions ($100k+ USD) on Solana and Starknet networks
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
              <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
                <label style={{ 
                  fontWeight: "500",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Network:
                  <select
                    value={network}
                    onChange={(e) => setNetwork(e.target.value as "solana" | "starknet" | "all")}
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
                    <option value="starknet">Starknet</option>
                  </select>
                </label>
                <button
                  onClick={handleFetch}
                  disabled={isLoading}
                  style={{
                    padding: "1rem 3rem",
                    fontSize: "1.25rem",
                    fontWeight: "bold",
                    color: "#fff",
                    backgroundColor: isLoading ? "rgba(108, 117, 125, 0.6)" : "rgba(53, 193, 159, 0.6)",
                    border: "2px solid #35c19f",
                    borderRadius: "0.5rem",
                    cursor: isLoading ? "not-allowed" : "pointer",
                    textShadow: "0 0 10px rgba(53, 193, 159, 0.5)",
                    boxShadow: "0 0 20px rgba(53, 193, 159, 0.3)",
                    transition: "all 0.3s ease",
                    fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                    opacity: isLoading ? 0.6 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoading) {
                      e.currentTarget.style.transform = "scale(1.05)";
                      e.currentTarget.style.boxShadow = "0 0 30px rgba(53, 193, 159, 0.5)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading) {
                      e.currentTarget.style.transform = "scale(1)";
                      e.currentTarget.style.boxShadow = "0 0 20px rgba(53, 193, 159, 0.3)";
                    }
                  }}
                >
                  {isLoading ? "Fetching..." : "Get Whale Alerts"}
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
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        minHeight: "30vh",
      }}>
        {error && (
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "rgba(255, 107, 107, 0.1)",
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
          <div>
            <div style={{ 
              marginBottom: "2rem", 
              padding: "2rem", 
              backgroundColor: "transparent",
              borderRadius: "1rem",
              border: "1px solid rgba(53, 193, 159, 0.2)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
            }}>
              <h2 style={{ 
                fontSize: "2rem", 
                marginBottom: "1.5rem",
                color: "#fff",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                Summary
              </h2>
              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
                gap: "1.5rem",
                fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
              }}>
                <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                  <strong style={{ color: "#35c19f" }}>Total Volume:</strong>{" "}
                  <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatUsd(result.totalVolumeUsd)}</span>
                </div>
                <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                  <strong style={{ color: "#35c19f" }}>Total Transactions:</strong>{" "}
                  <span style={{ color: "#fff", fontSize: "1.1rem" }}>{result.topTransactions.length}</span>
                </div>
                <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                  <strong style={{ color: "#35c19f" }}>Networks Monitored:</strong>{" "}
                  <span style={{ color: "#fff", fontSize: "1.1rem" }}>{result.networks.length}</span>
                </div>
              </div>
            </div>

            {result.networks && result.networks.length > 0 && (
              <div style={{ marginBottom: "2rem" }}>
                <h2 style={{ 
                  fontSize: "2rem", 
                  marginBottom: "1.5rem",
                  color: "#fff",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Network Breakdown
                </h2>
                <div style={{ display: "grid", gap: "1.5rem" }}>
                  {result.networks.map((networkData) => (
                    <div
                      key={networkData.network}
                      style={{
                        padding: "2rem",
                        backgroundColor: "transparent",
                        borderRadius: "1rem",
                        border: "1px solid rgba(53, 193, 159, 0.2)",
                        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                        fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                        <h3 style={{ 
                          fontSize: "1.5rem", 
                          margin: 0, 
                          textTransform: "capitalize",
                          color: "#fff",
                        }}>
                          {networkData.network}
                        </h3>
                        <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                          <strong style={{ color: "#35c19f" }}>Volume:</strong> {formatUsd(networkData.totalVolume)} |{" "}
                          <strong style={{ color: "#35c19f" }}>Count:</strong> {networkData.transactionCount}
                        </div>
                      </div>
                      {networkData.largestTransaction && (
                        <div style={{ 
                          padding: "1.5rem", 
                          backgroundColor: "rgba(0, 0, 0, 0.3)",
                          borderRadius: "0.5rem", 
                          marginBottom: "1rem",
                          border: "1px solid rgba(53, 193, 159, 0.2)",
                        }}>
                          <strong style={{ color: "#35c19f" }}>Largest Transaction:</strong>{" "}
                          <span style={{ color: "#fff", fontSize: "1.1rem" }}>{formatUsd(networkData.largestTransaction.usdValue)}</span>
                          <div style={{ fontSize: "0.875rem", color: "rgba(255, 255, 255, 0.6)", marginTop: "0.5rem" }}>
                            {networkData.largestTransaction.type.toUpperCase()} • {formatAddress(networkData.largestTransaction.from)} → {formatAddress(networkData.largestTransaction.to)}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.topTransactions && result.topTransactions.length > 0 && (
              <div>
                <h2 style={{ 
                  fontSize: "2rem", 
                  marginBottom: "1.5rem",
                  color: "#fff",
                  fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                }}>
                  Top Transactions
                </h2>
                <div style={{ display: "grid", gap: "1rem" }}>
                  {result.topTransactions.map((tx, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "1.5rem",
                        backgroundColor: "transparent",
                        borderRadius: "0.75rem",
                        border: "1px solid rgba(53, 193, 159, 0.2)",
                        fontFamily: '"PolySans Neutral", ui-sans-serif, system-ui, sans-serif',
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                        <div style={{ color: "rgba(255, 255, 255, 0.8)" }}>
                          <strong style={{ color: "#35c19f", textTransform: "capitalize" }}>{tx.network}</strong> • {tx.type.toUpperCase()}
                        </div>
                        <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "#35c19f" }}>
                          {formatUsd(tx.usdValue)}
                        </div>
                      </div>
                      <div style={{ fontSize: "0.9rem", color: "rgba(255, 255, 255, 0.6)", display: "grid", gap: "0.5rem" }}>
                        <div>
                          <strong style={{ color: "#35c19f" }}>From:</strong> <span style={{ fontFamily: "monospace" }}>{formatAddress(tx.from)}</span>
                        </div>
                        <div>
                          <strong style={{ color: "#35c19f" }}>To:</strong> <span style={{ fontFamily: "monospace" }}>{formatAddress(tx.to)}</span>
                        </div>
                        <div>
                          <strong style={{ color: "#35c19f" }}>Amount:</strong> {tx.amount.toLocaleString()} {tx.token}
                        </div>
                        <div>
                          <strong style={{ color: "#35c19f" }}>Time:</strong> {new Date(tx.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}





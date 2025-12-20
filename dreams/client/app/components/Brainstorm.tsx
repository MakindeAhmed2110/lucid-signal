import { useState } from "react";
import { invokeEntrypoint } from "../lib/api";
import { useWallet } from "../lib/useWallet";

export function Brainstorm() {
  const { address, walletClient, connect, isConnected, isConnecting, error: walletError } = useWallet();
  const [topic, setTopic] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    summary: string;
    ideas: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isConnected || !walletClient) {
      setError("Please connect your wallet first");
      return;
    }

    if (!topic.trim()) {
      setError("Please enter a topic");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // invokeEntrypoint uses wrapFetchWithPayment which will:
      // 1. Make initial request to /entrypoints/brainstorm/invoke
      // 2. If 402, automatically create payment, sign with wallet, and retry
      // 3. Return the result
      const response = await invokeEntrypoint(
        "brainstorm",
        {
          topic: topic.trim(),
        },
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
      // Extract error message properly
      let errorMessage = "Failed to brainstorm. Please try again.";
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

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", padding: "2rem" }}>
      <h1 style={{ fontSize: "2rem", marginBottom: "1rem" }}>
        AI Brainstorming Agent
      </h1>

      <div style={{ marginBottom: "2rem" }}>
        {!isConnected ? (
          <div>
            <p style={{ marginBottom: "1rem" }}>
              Connect your MetaMask wallet to use the brainstorming agent.
              You will need to sign and pay for each request.
            </p>
            <button
              onClick={connect}
              disabled={isConnecting}
              style={{
                padding: "0.75rem 1.5rem",
                fontSize: "1rem",
                backgroundColor: "#007bff",
                color: "white",
                border: "none",
                borderRadius: "0.25rem",
                cursor: isConnecting ? "not-allowed" : "pointer",
                opacity: isConnecting ? 0.6 : 1,
              }}
            >
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
            {walletError && (
              <p style={{ color: "red", marginTop: "0.5rem" }}>{walletError}</p>
            )}
          </div>
        ) : (
          <div>
            <p style={{ marginBottom: "0.5rem" }}>
              <strong>Connected:</strong>{" "}
              <span style={{ fontFamily: "monospace" }}>
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
            </p>
            <p style={{ fontSize: "0.9rem", color: "#666" }}>
              Wallet connected. You will sign and pay for each request with your wallet.
            </p>
          </div>
        )}
      </div>

      {isConnected && (
        <form onSubmit={handleSubmit} style={{ marginBottom: "2rem" }}>
          <div style={{ marginBottom: "1rem" }}>
            <label
              htmlFor="topic"
              style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "500",
              }}
            >
              Topic
            </label>
            <input
              id="topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter a topic to brainstorm about..."
              disabled={isLoading}
              style={{
                width: "100%",
                padding: "0.75rem",
                fontSize: "1rem",
                border: "1px solid #ddd",
                borderRadius: "0.25rem",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !topic.trim()}
            style={{
              padding: "0.75rem 1.5rem",
              fontSize: "1rem",
              backgroundColor: isLoading ? "#6c757d" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "0.25rem",
              cursor: isLoading || !topic.trim() ? "not-allowed" : "pointer",
              opacity: isLoading || !topic.trim() ? 0.6 : 1,
            }}
          >
            {isLoading ? "Brainstorming..." : "Brainstorm"}
          </button>
        </form>
      )}

      {error && (
        <div
          style={{
            padding: "1rem",
            backgroundColor: "#f8d7da",
            color: "#721c24",
            borderRadius: "0.25rem",
            marginBottom: "1rem",
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {result && (
        <div
          style={{
            padding: "1.5rem",
            backgroundColor: "#f8f9fa",
            borderRadius: "0.25rem",
            border: "1px solid #dee2e6",
          }}
        >
          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Summary</h2>
          <p style={{ marginBottom: "1.5rem", lineHeight: "1.6" }}>
            {result.summary}
          </p>

          <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
            Follow-up Ideas
          </h2>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {result.ideas.map((idea, index) => (
              <li
                key={index}
                style={{
                  padding: "0.75rem",
                  marginBottom: "0.5rem",
                  backgroundColor: "white",
                  borderRadius: "0.25rem",
                  borderLeft: "3px solid #007bff",
                }}
              >
                {idea}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

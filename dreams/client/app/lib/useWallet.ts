import { useState, useEffect, useCallback } from "react";
import { type Address, createWalletClient, custom, type WalletClient } from "viem";
import { base } from "viem/chains";

/**
 * Hook for connecting to MetaMask wallet on Base network
 * Returns wallet client for x402 payment signing
 */
export function useWallet() {
  const [address, setAddress] = useState<Address | null>(null);
  const [walletClient, setWalletClient] = useState<WalletClient | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if wallet is already connected
  useEffect(() => {
    if (typeof window !== "undefined" && window.ethereum) {
      window.ethereum
        .request({ method: "eth_accounts" })
        .then((accounts: string[]) => {
          if (accounts.length > 0) {
            const account = accounts[0] as Address;
            setAddress(account);
            // Create wallet client for existing connection
            const client = createWalletClient({
              account,
              chain: base,
              transport: custom(window.ethereum),
            });
            setWalletClient(client);
          }
        })
        .catch(() => {
          // Ignore errors on initial check
        });
    }
  }, []);

  const connect = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      setError("MetaMask is not installed. Please install MetaMask to continue.");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts.length === 0) {
        throw new Error("No accounts found");
      }

      const account = accounts[0] as Address;
      setAddress(account);

      // Create wallet client for x402 payments (browser with MetaMask)
      const client = createWalletClient({
        account,
        chain: base,
        transport: custom(window.ethereum),
      });
      setWalletClient(client);

      // Switch to Base network if needed
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: `0x${base.id.toString(16)}` }],
        });
      } catch (switchError: any) {
        // If the chain doesn't exist, add it
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: `0x${base.id.toString(16)}`,
                chainName: "Base",
                nativeCurrency: {
                  name: "ETH",
                  symbol: "ETH",
                  decimals: 18,
                },
                rpcUrls: ["https://mainnet.base.org"],
                blockExplorerUrls: ["https://basescan.org"],
              },
            ],
          });
        } else {
          throw switchError;
        }
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect wallet");
      setAddress(null);
      setWalletClient(null);
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setWalletClient(null);
    setError(null);
  }, []);

  // Listen for account changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) {
      return;
    }

    const handleAccountsChanged = async (accounts: string[]) => {
      if (accounts.length === 0) {
        setAddress(null);
        setWalletClient(null);
      } else {
        const account = accounts[0] as Address;
        setAddress(account);
        
        // Recreate wallet client with new account
        if (window.ethereum) {
          const client = createWalletClient({
            account,
            chain: base,
            transport: custom(window.ethereum),
          });
          setWalletClient(client);
        }
      }
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
    };
  }, []);

  return {
    address,
    walletClient,
    isConnecting,
    error,
    connect,
    disconnect,
    isConnected: address !== null && walletClient !== null,
  };
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: any[] }) => Promise<any>;
      on: (event: string, handler: (...args: any[]) => void) => void;
      removeListener: (event: string, handler: (...args: any[]) => void) => void;
    };
  }
}

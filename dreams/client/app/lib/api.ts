/**
 * API utility for calling agent endpoints with x402 payments
 * Users sign and pay for transactions using their connected wallet
 */

import { wrapFetchWithPayment } from "x402-fetch";
import type { WalletClient } from "viem";

const API_BASE_URL = "https://lucid-signal-production.up.railway.app";

export interface InvokeRequest {
  entrypoint: string;
  input: Record<string, any>;
}

export interface InvokeResponse {
  run_id?: string;
  status?: string;
  output?: any;
  error?: string;
  message?: string;
}

/**
 * Invoke an agent entrypoint directly with x402 payment handling
 * 
 * Communication flow:
 * 1. Frontend calls agent endpoint: /entrypoints/{entrypoint}/invoke
 * 2. Server's payment middleware checks for X-PAYMENT header
 * 3. If no payment: Returns 402 with payment requirements
 * 4. wrapFetchWithPayment automatically handles 402:
 *    - Creates payment transaction
 *    - Signs with user's wallet
 *    - Retries request with X-PAYMENT header
 * 5. Server processes paid request and returns result
 */
export async function invokeEntrypoint(
  entrypoint: string,
  input: Record<string, any>,
  walletClient: WalletClient
): Promise<InvokeResponse> {
  // Wrap fetch with x402 payment handling
  // This will automatically handle 402 responses by creating and signing payments
  const fetchWithPayment = wrapFetchWithPayment(fetch, walletClient);

  // Call the agent endpoint directly (not through proxy)
  // The server's payment middleware will require payment
  const endpoint = `${API_BASE_URL}/entrypoints/${entrypoint}/invoke`;
  
  const response = await fetchWithPayment(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ input }),
  });

  if (!response.ok) {
    let errorData: any;
    try {
      errorData = await response.json();
    } catch {
      errorData = {
        error: `HTTP ${response.status}: ${response.statusText}`,
        message: `Server returned ${response.status} ${response.statusText}`,
      };
    }
    
    // Extract error message from various possible formats
    const errorMessage = 
      errorData.message || 
      errorData.error || 
      (typeof errorData === "string" ? errorData : "Request failed");
    
    throw new Error(errorMessage);
  }

  return await response.json();
}

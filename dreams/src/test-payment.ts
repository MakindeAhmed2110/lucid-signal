import { createX402Fetch, accountFromPrivateKey } from "@lucid-dreams/agent-kit";

/**
 * Test script to verify the payment flow works correctly
 * 
 * Usage: bun run src/test-payment.ts
 * 
 * Make sure you have PRIVATE_KEY set in your .env file
 */

async function testPaymentFlow() {
  const endpoint = "http://localhost:8787/entrypoints/brainstorm/invoke";
  const topic = "artificial intelligence";

  if (!process.env.PRIVATE_KEY) {
    console.error("❌ PRIVATE_KEY not set in environment variables");
    console.log("Please set PRIVATE_KEY in your .env file");
    process.exit(1);
  }

  console.log("🧪 Testing payment flow...");
  console.log(`📍 Endpoint: ${endpoint}`);
  console.log(`📝 Topic: ${topic}\n`);

  try {
    // Create payment-wrapped fetch
    console.log("1️⃣ Creating payment-wrapped fetch...");
    const rawKey = process.env.PRIVATE_KEY.trim();
    const privateKey = (rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as `0x${string}`;
    const account = accountFromPrivateKey(privateKey);
    const fetchWithPayment = createX402Fetch({ account });
    
    if (account && typeof account === "object" && "address" in account) {
      console.log(`   ✅ Account address: ${(account as { address: string }).address}`);
    }
    console.log("   ✅ Payment fetch created\n");

    // Make the request with payment
    console.log("2️⃣ Making request with payment...");
    const response = await fetchWithPayment(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: {
          topic,
        },
      }),
    });

    console.log(`   Status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`   ❌ Request failed: ${errorText}`);
      
      // Check if it's a payment requirement
      const paymentHeader = response.headers.get("X-PAYMENT-RESPONSE");
      if (paymentHeader) {
        console.log(`   💰 Payment header: ${paymentHeader}`);
      }
      
      process.exit(1);
    }

    // Parse the response
    const result = await response.json();
    console.log("   ✅ Request successful!\n");

    console.log("3️⃣ Response:");
    console.log(JSON.stringify(result, null, 2));

    // Check for payment info in headers
    const paymentHeader = response.headers.get("X-PAYMENT-RESPONSE");
    if (paymentHeader) {
      console.log(`\n💰 Payment processed: ${paymentHeader}`);
    }

    console.log("\n✅ Payment flow test completed successfully!");

  } catch (error) {
    console.error("\n❌ Error during test:", error);
    if (error instanceof Error) {
      console.error("   Message:", error.message);
      console.error("   Stack:", error.stack);
    }
    process.exit(1);
  }
}

// Run the test
testPaymentFlow();

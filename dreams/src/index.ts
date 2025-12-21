import { app } from "./agent";

const port = Number(process.env.PORT ?? 8787);

// CORS headers for preflight (OPTIONS) - allow all headers to fix CORS issues
const corsPreflightHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*", // Allow all headers to fix CORS issues
  "Access-Control-Max-Age": "86400",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
};

// CORS headers for actual responses - include Expose-Headers here
const corsResponseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*", // Allow all headers
  "Access-Control-Expose-Headers": "X-PAYMENT, X-PAYMENT-RESPONSE, Content-Type",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

// Wrap the app to handle HEAD and OPTIONS requests for CORS/COOP checks
// Clients now call endpoints directly and handle payments themselves using x402-fetch
const wrappedFetch = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  
  // Handle OPTIONS requests for CORS preflight FIRST - before any other checks
  // This must be handled before any other middleware to ensure CORS works
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsPreflightHeaders,
    });
  }
  
  // Handle HEAD requests - return 200 OK without going through payment middleware
  // HEAD is just for CORS/COOP checks, shouldn't require payment
  if (request.method === "HEAD") {
    // For entrypoint routes, return 200 OK with CORS headers (bypass payment)
    if (url.pathname.includes("/entrypoints/")) {
      return new Response(null, {
        status: 200,
        statusText: "OK",
        headers: {
          ...corsResponseHeaders,
          "Content-Type": "application/json",
        },
      });
    }
    // For other routes (like .well-known), let the app handle it
    const getRequest = new Request(request.url, {
      method: "GET",
      headers: request.headers,
    });
    const response = await app.fetch(getRequest);
    const headers = new Headers(response.headers);
    Object.entries(corsResponseHeaders).forEach(([key, value]) => {
      headers.set(key, value);
    });
    return new Response(null, {
      status: response.status,
      statusText: response.statusText,
      headers: headers,
    });
  }
  
  // Handle GET requests on invoke endpoints - return method not allowed
  if (request.method === "GET" && url.pathname.includes("/entrypoints/") && url.pathname.includes("/invoke")) {
    return new Response(
      JSON.stringify({
        error: "Method not allowed",
        message: "Use POST to invoke this entrypoint",
        allowedMethods: ["POST"],
      }),
      {
        status: 405,
        statusText: "Method Not Allowed",
        headers: {
          ...corsResponseHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
  
  // For all other requests, use the app's fetch and add CORS headers
  // The agent's payment middleware will handle requiring payments from clients
  // Clients use x402-fetch to automatically handle 402 responses
  const response = await app.fetch(request);
  const headers = new Headers(response.headers);
  
  // Add CORS headers to all responses (including Expose-Headers)
  Object.entries(corsResponseHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers,
  });
};

const server = Bun.serve({
  port,
  hostname: "0.0.0.0", // Listen on all interfaces for Railway deployment
  fetch: wrappedFetch,
});

console.log(
  `🚀 Agent ready at http://${server.hostname}:${server.port}/.well-known/agent.json`
);
console.log(`📡 Clients should call endpoints directly (e.g., /entrypoints/brainstorm/invoke)`);
console.log(`💳 Payment handling is done client-side using x402-fetch`);

import { z } from "zod";
import {
  createAgentApp,
  AgentKitConfig,
  createX402Fetch,
  accountFromPrivateKey,
  createRuntimePaymentContext,
} from "@lucid-dreams/agent-kit";
import OpenAI from "openai";

/**
 * This example demonstrates using OpenRouter with OpenAI SDK.
 * The flow creates a short summary for a topic and then follows up
 * with a handful of ideas the caller could explore next.
 *
 * Required environment variables:
 *   - OPENROUTER_API_KEY   (OpenRouter API key)
 *   - PRIVATE_KEY           (used for x402 payments)
 *   - OPENROUTER_MODEL      (optional, defaults to 'openai/gpt-4o')
 *   - YOUR_SITE_URL         (optional, for OpenRouter rankings)
 *   - YOUR_SITE_NAME        (optional, for OpenRouter rankings)
 */

const configOverrides: AgentKitConfig = {
  payments: {
    facilitatorUrl:
      (process.env.FACILITATOR_URL as any) ??
      "https://Facilitator.daydreams.systems",
    payTo: ((process.env.PAY_TO as any) ?? "0x0000000000000000000000000000000000000000") as `0x${string}`,
    network: (process.env.NETWORK as any) ?? "base",
    defaultPrice: process.env.DEFAULT_PRICE ?? "0.1",
  },
};

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    ...(process.env.YOUR_SITE_URL && {
      "HTTP-Referer": process.env.YOUR_SITE_URL,
    }),
    ...(process.env.YOUR_SITE_NAME && {
      "X-Title": process.env.YOUR_SITE_NAME,
    }),
  },
});

const defaultModel = process.env.OPENROUTER_MODEL ?? "openai/gpt-4o";

if (!process.env.OPENROUTER_API_KEY) {
  console.warn(
    "[examples] OpenRouter API key not configured — the flow will fall back to scripted output."
  );
}

const { app, addEntrypoint } = createAgentApp(
  {
    name: "openrouter-agent",
    version: "0.0.1",
    description:
      "Demonstrates using OpenRouter with OpenAI SDK for brainstorming.",
  },
  {
    config: configOverrides,
  }
);

addEntrypoint({
  key: "brainstorm",
  description:
    "Summarise a topic and suggest three follow-up ideas using OpenRouter.",
  input: z.object({
    topic: z
      .string()
      .min(1, { message: "Provide a topic to analyse." })
      .describe("High level topic to explore."),
  }),
  output: z.object({
    summary: z.string(),
    ideas: z.array(z.string()),
  }),
  async handler(ctx) {
    const topic = String(ctx.input.topic ?? "").trim();
    if (!topic) {
      throw new Error("Topic cannot be empty.");
    }

    if (!process.env.OPENROUTER_API_KEY) {
      const fallbackSummary = `OpenRouter is not configured. Pretend summary for "${topic}".`;
      return {
        output: {
          summary: fallbackSummary,
          ideas: [
            "Set OPENROUTER_API_KEY to enable the OpenRouter integration.",
            "Provide a PRIVATE_KEY so x402 can sign requests.",
            "Re-run the request once credentials are configured.",
          ],
        },
        model: "openrouter-fallback",
      };
    }

    // Use fetchWithPayment from payment context if available
    // This is the recommended approach per the dev
    let fetchWithPayment: typeof fetch = fetch;
    
    // Create x402 payment-wrapped fetch for payment handling
    // Base network uses Ethereum-style private keys (0x prefix)
    try {
      if (process.env.PRIVATE_KEY) {
        const network = (process.env.NETWORK as any) ?? "base";
        let account: any;
        
        // Base is an EVM network, so use Ethereum-style account creation
        const rawKey = process.env.PRIVATE_KEY.trim();
        const privateKey = (rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as `0x${string}`;
        account = accountFromPrivateKey(privateKey);
        
        // Create payment-wrapped fetch using createX402Fetch
        fetchWithPayment = createX402Fetch({ account });
      }
    } catch (error) {
      console.warn(
        "[examples] Failed to create x402 fetch, using regular fetch",
        error
      );
    }

    // Create OpenAI client with fetchWithPayment for payment handling
    const openaiWithPayment = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
      defaultHeaders: {
        ...(process.env.YOUR_SITE_URL && {
          "HTTP-Referer": process.env.YOUR_SITE_URL,
        }),
        ...(process.env.YOUR_SITE_NAME && {
          "X-Title": process.env.YOUR_SITE_NAME,
        }),
      },
      fetch: fetchWithPayment,
    });

    // Step 1: Generate summary
    const summaryResponse = await openaiWithPayment.chat.completions.create({
      model: defaultModel,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that creates concise summaries. Provide exactly two concise sentences describing the given topic.",
        },
        {
          role: "user",
          content: `Topic: ${topic}`,
        },
      ],
    });

    const summary =
      summaryResponse.choices[0]?.message?.content?.trim() ?? "";

    // Step 2: Generate ideas based on summary
    const ideasResponse = await openaiWithPayment.chat.completions.create({
      model: defaultModel,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant that generates creative ideas. Provide exactly three short follow-up ideas as a JSON object with an 'ideas' key containing an array of strings.",
        },
        {
          role: "user",
          content: `Based on this summary: "${summary}"\n\nProvide three short follow-up ideas. Return a JSON object with this exact format: {"ideas": ["idea1", "idea2", "idea3"]}`,
        },
      ],
      response_format: { type: "json_object" },
    });

    let ideas: string[] = [];
    try {
      const ideasContent = ideasResponse.choices[0]?.message?.content?.trim();
      if (ideasContent) {
        const parsed = JSON.parse(ideasContent);
        if (parsed.ideas && Array.isArray(parsed.ideas)) {
          ideas = parsed.ideas.filter((idea: any) => typeof idea === "string");
        } else if (Array.isArray(parsed)) {
          ideas = parsed.filter((idea: any) => typeof idea === "string");
        }
      }
    } catch (error) {
      console.warn(
        "[examples] Failed to parse ideas JSON, trying text extraction",
        error
      );
      // Fallback: try to extract ideas from text
      const ideasContent = ideasResponse.choices[0]?.message?.content?.trim();
      if (ideasContent) {
        // Try to extract numbered or bulleted list items
        const lines = ideasContent
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
          .map((line) => line.replace(/^[-•\d.\s)]+/, "").trim())
          .filter((line) => line.length > 0);
        if (lines.length >= 3) {
          ideas = lines.slice(0, 3);
        }
      }
    }

    // Ensure we have exactly 3 ideas
    if (ideas.length < 3) {
      const fallbackIdeas = [
        "Explore the topic in more depth",
        "Research related concepts and applications",
        "Consider practical implementations",
      ];
      ideas = [...ideas, ...fallbackIdeas].slice(0, 3);
    }

    return {
      output: {
        summary,
        ideas,
      },
      model: summaryResponse.model ?? defaultModel,
    };
  },
});

export { app };

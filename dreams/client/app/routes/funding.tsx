import type { Route } from "./+types/funding";
import { FundingArbitrage } from "../components/FundingArbitrage";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Funding Rate Arbitrage Signals - Lucid Signal" },
    { name: "description", content: "Get funding rate arbitrage signals with AI-powered trading recommendations" },
  ];
}

export default function Funding() {
  return <FundingArbitrage />;
}





import type { Route } from "./+types/yield";
import { YieldOpportunities } from "../components/YieldOpportunities";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "DeFi Yield Opportunities - Lucid Signal" },
    { name: "description", content: "Get DeFi yield curve opportunities from Aave, Curve, and Pendle" },
  ];
}

export default function Yield() {
  return <YieldOpportunities />;
}





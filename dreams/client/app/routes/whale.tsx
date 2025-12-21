import type { Route } from "./+types/whale";
import { WhaleAlerts } from "../components/WhaleAlerts";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Whale Alerts - Lucid Signal" },
    { name: "description", content: "Monitor large transactions on Solana and Starknet networks" },
  ];
}

export default function Whale() {
  return <WhaleAlerts />;
}



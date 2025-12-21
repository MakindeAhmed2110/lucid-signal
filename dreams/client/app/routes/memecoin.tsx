import type { Route } from "./+types/memecoin";
import { MemecoinAlerts } from "../components/MemecoinAlerts";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Memecoin Alerts - Lucid Signal" },
    { name: "description", content: "Get real-time memecoin alerts for Solana and Ethereum networks" },
  ];
}

export default function Memecoin() {
  return <MemecoinAlerts />;
}



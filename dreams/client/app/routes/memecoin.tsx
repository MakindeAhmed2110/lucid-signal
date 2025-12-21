import type { Route } from "./+types/memecoin";
import { MemecoinAlerts } from "../components/MemecoinAlerts";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Memecoins - Lucid Signal" },
    { name: "description", content: "Discover trending memecoins worth buying and new listings with AI-powered analysis" },
  ];
}

export default function Memecoin() {
  return <MemecoinAlerts />;
}





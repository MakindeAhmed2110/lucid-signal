import type { Route } from "./+types/home";
import { Brainstorm } from "../components/Brainstorm";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "AI Brainstorming Agent" },
    { name: "description", content: "Brainstorm ideas with AI using x402 payments" },
  ];
}

export default function Home() {
  return <Brainstorm />;
}

import type { Metadata } from "next";
import { AiReCase } from "@/components/case/ai-re-case";

export const metadata: Metadata = {
  title: "AI-RE · Arij Ben Hammadi",
  description: "Case study: AI-RE, a calmer workspace for real estate development.",
};

/** The AI-RE case study: View case on the home page zooms into this page. */
export default function Page() {
  return <AiReCase />;
}

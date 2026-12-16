import type { Metadata } from "next";
import { CortexCase } from "@/components/case/case-page";

export const metadata: Metadata = {
  title: "KORA · Cortex · Arij Ben Hammadi",
  description: "Case study: Cortex, a UX workspace that thinks like a brain.",
};

/** The Cortex case study: View case on the home page zooms into this page. */
export default function Page() {
  return <CortexCase />;
}

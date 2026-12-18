import type { Metadata } from "next";
import { AvidiaCase } from "@/components/case/avidia-case";

export const metadata: Metadata = {
  title: "Avidia · Arij Ben Hammadi",
  description: "Case study: making HR self-service clear and accessible on mobile.",
};

/** The Avidia case study: View case on the home page zooms into this page. */
export default function Page() {
  return <AvidiaCase />;
}

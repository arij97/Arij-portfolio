import type { Metadata } from "next";
import { EyDataCase } from "@/components/case/ey-data-case";

export const metadata: Metadata = {
  title: "Data Modernization Platform · Arij Ben Hammadi",
  description: "Case study: the EY Canada Data Modernization Platform, modernizing code with an LLM.",
};

/** The Data Modernization Platform case study: View case on the home page zooms into this page. */
export default function Page() {
  return <EyDataCase />;
}

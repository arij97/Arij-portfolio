import type { Metadata } from "next";
import { WinderonCase } from "@/components/case/winderon-case";

export const metadata: Metadata = {
  title: "Winderon · Arij Ben Hammadi",
  description: "Case study: Winderon, a bespoke website for a London software agency.",
};

/** The Winderon case study: View case on the home page zooms into this page. */
export default function Page() {
  return <WinderonCase />;
}

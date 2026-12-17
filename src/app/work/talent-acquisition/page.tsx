import type { Metadata } from "next";
import { TaCase } from "@/components/case/ta-case";

export const metadata: Metadata = {
  title: "ClearCompany · Talent Acquisition · Arij Ben Hammadi",
  description: "Case study: rethinking the recruiter's workflow, with AI as a coworker.",
};

/** The Talent Acquisition case study: View case on the home page opens this page. */
export default function Page() {
  return <TaCase />;
}

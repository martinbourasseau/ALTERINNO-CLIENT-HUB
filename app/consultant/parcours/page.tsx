import type { Metadata } from "next";
import { JourneyView } from "@/components/views/journey";

export const metadata: Metadata = { title: "Suivi de mission" };

export default function Page() {
  return <JourneyView />;
}

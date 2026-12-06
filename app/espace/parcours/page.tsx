import type { Metadata } from "next";
import { JourneyView } from "@/components/views/journey";

export const metadata: Metadata = { title: "Mon parcours" };

export default function Page() {
  return <JourneyView />;
}

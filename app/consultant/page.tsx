import type { Metadata } from "next";
import { ConsultantOverview } from "@/components/views/consultant";

export const metadata: Metadata = { title: "Pilotage" };

export default function Page() {
  return <ConsultantOverview />;
}

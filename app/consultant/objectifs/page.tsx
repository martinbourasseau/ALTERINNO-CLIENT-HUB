import type { Metadata } from "next";
import { GoalsView } from "@/components/views/journey";

export const metadata: Metadata = { title: "Objectifs" };

export default function Page() {
  return <GoalsView />;
}

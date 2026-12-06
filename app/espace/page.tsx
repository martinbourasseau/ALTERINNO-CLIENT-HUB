import type { Metadata } from "next";
import { ClientOverview } from "@/components/views/overview";

export const metadata: Metadata = { title: "Vue d'ensemble" };

export default function Page() {
  return <ClientOverview />;
}

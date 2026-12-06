import type { Metadata } from "next";
import { RequestsView } from "@/components/views/consultant";

export const metadata: Metadata = { title: "Demandes de contact" };

export default function Page() {
  return <RequestsView />;
}

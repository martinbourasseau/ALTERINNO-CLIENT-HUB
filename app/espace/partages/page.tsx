import type { Metadata } from "next";
import { SharesView } from "@/components/views/documents";

export const metadata: Metadata = { title: "Mes partages" };

export default function Page() {
  return <SharesView />;
}

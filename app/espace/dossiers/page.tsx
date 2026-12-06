import type { Metadata } from "next";
import { FoldersView } from "@/components/views/folders";

export const metadata: Metadata = { title: "Mes dossiers" };

export default function Page() {
  return <FoldersView />;
}

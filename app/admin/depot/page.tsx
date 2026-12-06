import type { Metadata } from "next";
import { AdminUpload } from "@/components/views/admin";

export const metadata: Metadata = { title: "Dépôt de documents" };

export default function Page() {
  return <AdminUpload />;
}

import type { Metadata } from "next";
import { AuditView } from "@/components/views/admin";

export const metadata: Metadata = { title: "Historique des opérations" };

export default function Page() {
  return <AuditView />;
}

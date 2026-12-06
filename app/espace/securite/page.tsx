import type { Metadata } from "next";
import { SecurityView } from "@/components/views/account";

export const metadata: Metadata = { title: "Sécurité" };

export default function Page() {
  return <SecurityView />;
}

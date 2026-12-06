import type { Metadata } from "next";
import { SecurityAdmin } from "@/components/views/admin";

export const metadata: Metadata = { title: "Rôles et sécurité" };

export default function Page() {
  return <SecurityAdmin />;
}

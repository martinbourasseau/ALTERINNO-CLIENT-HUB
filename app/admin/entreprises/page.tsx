import type { Metadata } from "next";
import { CompaniesAdmin } from "@/components/views/admin";

export const metadata: Metadata = { title: "Entreprises" };

export default function Page() {
  return <CompaniesAdmin />;
}

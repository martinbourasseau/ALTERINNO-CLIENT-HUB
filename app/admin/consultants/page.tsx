import type { Metadata } from "next";
import { ConsultantsAdmin } from "@/components/views/admin";

export const metadata: Metadata = { title: "Consultants" };

export default function Page() {
  return <ConsultantsAdmin />;
}

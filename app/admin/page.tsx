import type { Metadata } from "next";
import { AdminDashboard } from "@/components/views/admin";

export const metadata: Metadata = { title: "Administration" };

export default function Page() {
  return <AdminDashboard />;
}

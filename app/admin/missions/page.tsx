import type { Metadata } from "next";
import { MissionsAdmin } from "@/components/views/admin";

export const metadata: Metadata = { title: "Missions" };

export default function Page() {
  return <MissionsAdmin />;
}

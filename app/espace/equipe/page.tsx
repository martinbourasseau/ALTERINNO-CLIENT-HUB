import type { Metadata } from "next";
import { TeamView } from "@/components/views/team";

export const metadata: Metadata = { title: "Mon équipe" };

export default function Page() {
  return <TeamView />;
}

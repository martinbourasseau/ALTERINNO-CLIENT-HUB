import type { Metadata } from "next";
import { ActionsView } from "@/components/views/actions";

export const metadata: Metadata = { title: "Plan d'action" };

export default function Page() {
  return <ActionsView />;
}

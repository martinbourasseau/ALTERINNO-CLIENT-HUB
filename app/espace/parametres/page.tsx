import type { Metadata } from "next";
import { SettingsView } from "@/components/views/account";

export const metadata: Metadata = { title: "Paramètres" };

export default function Page() {
  return <SettingsView />;
}

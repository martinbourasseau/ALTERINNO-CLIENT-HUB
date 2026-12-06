import type { Metadata } from "next";
import { ContactView } from "@/components/views/communication";

export const metadata: Metadata = { title: "Contacter Alterinno" };

export default function Page() {
  return <ContactView />;
}

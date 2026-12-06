import type { Metadata } from "next";
import { UsersAdmin } from "@/components/views/admin";

export const metadata: Metadata = { title: "Utilisateurs" };

export default function Page() {
  return <UsersAdmin />;
}

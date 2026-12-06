import type { Metadata } from "next";
import { ProfileView } from "@/components/views/account";

export const metadata: Metadata = { title: "Mon profil" };

export default function Page() {
  return <ProfileView />;
}

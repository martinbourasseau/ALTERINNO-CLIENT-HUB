import type { Metadata } from "next";
import { AdminNotifications } from "@/components/views/admin";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <AdminNotifications />;
}

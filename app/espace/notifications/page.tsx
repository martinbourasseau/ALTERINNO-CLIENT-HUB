import type { Metadata } from "next";
import { NotificationsView } from "@/components/views/communication";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsView />;
}

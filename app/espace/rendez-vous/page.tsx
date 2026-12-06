import type { Metadata } from "next";
import { AppointmentsView } from "@/components/views/appointments";

export const metadata: Metadata = { title: "Mes rendez-vous" };

export default function Page() {
  return <AppointmentsView />;
}

import type { Metadata } from "next";
import { AllAppointments } from "@/components/views/admin";
import { AppointmentsView } from "@/components/views/appointments";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Rendez-vous" };

export default function Page() {
  return (
    <>
      <AllAppointments />
      <Scoped>
        <AppointmentsView />
      </Scoped>
    </>
  );
}

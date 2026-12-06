import type { Metadata } from "next";
import { JourneyView } from "@/components/views/journey";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Suivi d'accompagnement" };

export default function Page() {
  return (
    <Scoped>
      <JourneyView />
    </Scoped>
  );
}

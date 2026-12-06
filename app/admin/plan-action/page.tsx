import type { Metadata } from "next";
import { ActionsView } from "@/components/views/actions";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Plans d'action" };

export default function Page() {
  return (
    <Scoped>
      <ActionsView />
    </Scoped>
  );
}

import type { Metadata } from "next";
import { SharesView } from "@/components/views/documents";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Visibilité et partages" };

export default function Page() {
  return (
    <Scoped>
      <SharesView />
    </Scoped>
  );
}

import type { Metadata } from "next";
import { MessagesView } from "@/components/views/messages";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Messagerie" };

export default function Page() {
  return (
    <Scoped>
      <MessagesView />
    </Scoped>
  );
}

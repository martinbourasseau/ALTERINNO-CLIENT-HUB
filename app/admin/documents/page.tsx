import type { Metadata } from "next";
import { FoldersView } from "@/components/views/folders";
import { Scoped } from "@/components/views/scoped";

export const metadata: Metadata = { title: "Explorateur global" };

export default function Page() {
  return (
    <Scoped>
      <FoldersView />
    </Scoped>
  );
}

import { AppShell } from "@/components/shell/app-shell";

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="client">{children}</AppShell>;
}

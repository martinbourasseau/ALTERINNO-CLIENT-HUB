import { AppShell } from "@/components/shell/app-shell";

export default function ConsultantLayout({ children }: { children: React.ReactNode }) {
  return <AppShell zone="consultant">{children}</AppShell>;
}

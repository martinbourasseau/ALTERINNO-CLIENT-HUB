import {
  Activity,
  FileUp,
  History,
  KeyRound,
  ListChecks,
  UserCog,
  UsersRound,
  Bell,
  BookOpenCheck,
  Building2,
  CalendarDays,
  FileText,
  FolderTree,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  type LucideIcon,
  MessageSquare,
  Route,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Target,
  UserRound,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "messages" | "notifications" | "requests" };
export type NavGroup = { label: string; items: NavItem[] };

export const CLIENT_NAV: NavGroup[] = [
  {
    label: "Espace personnel",
    items: [
      { href: "/espace", label: "Vue d'ensemble", icon: LayoutDashboard },
      { href: "/espace/dossiers", label: "Mes dossiers", icon: FolderTree },
      { href: "/espace/documents", label: "Mes documents", icon: FileText },
      { href: "/espace/partages", label: "Mes partages", icon: Share2 },
    ],
  },
  {
    label: "Accompagnement",
    items: [
      { href: "/espace/parcours", label: "Mon parcours", icon: Route },
      { href: "/espace/objectifs", label: "Mes objectifs", icon: Target },
      { href: "/espace/plan-action", label: "Plan d'action", icon: KanbanSquare },
      { href: "/espace/rendez-vous", label: "Mes rendez-vous", icon: CalendarDays },
    ],
  },
  {
    label: "Communication",
    items: [
      { href: "/espace/messagerie", label: "Messagerie", icon: MessageSquare, badge: "messages" },
      { href: "/espace/contact", label: "Contacter Alterinno", icon: Send },
      { href: "/espace/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
    ],
  },
  {
    label: "Compte",
    items: [
      { href: "/espace/profil", label: "Mon profil", icon: UserRound },
      { href: "/espace/equipe", label: "Mon équipe", icon: UsersRound },
      { href: "/espace/parametres", label: "Paramètres", icon: Settings },
      { href: "/espace/securite", label: "Sécurité", icon: ShieldCheck },
    ],
  },
];

export const CONSULTANT_NAV: NavGroup[] = [
  {
    label: "Pilotage Alterinno",
    items: [
      { href: "/consultant", label: "Vue d'ensemble", icon: Activity },
      { href: "/consultant/clients", label: "Mes clients", icon: Building2 },
      { href: "/consultant/demandes", label: "Demandes de contact", icon: Inbox, badge: "requests" },
    ],
  },
  {
    label: "Espace du client",
    items: [
      { href: "/consultant/dossiers", label: "Dossiers", icon: FolderTree },
      { href: "/consultant/documents", label: "Documents et dépôt", icon: FileText },
      { href: "/consultant/partages", label: "Partages", icon: Share2 },
      { href: "/consultant/parcours", label: "Suivi de mission", icon: BookOpenCheck },
      { href: "/consultant/objectifs", label: "Objectifs", icon: Target },
      { href: "/consultant/plan-action", label: "Plan d'action", icon: KanbanSquare },
      { href: "/consultant/rendez-vous", label: "Rendez-vous", icon: CalendarDays },
      { href: "/consultant/messagerie", label: "Messagerie", icon: MessageSquare, badge: "messages" },
    ],
  },
  {
    label: "Compte",
    items: [{ href: "/consultant/profil", label: "Mon profil", icon: UserRound }],
  },
];

export function findNav(pathname: string, groups: NavGroup[]) {
  let best: { group: NavGroup; item: NavItem } | null = null;
  for (const group of groups)
    for (const item of group.items)
      if (pathname === item.href || pathname.startsWith(item.href + "/"))
        if (!best || item.href.length > best.item.href.length) best = { group, item };
  return best;
}

export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Administration",
    items: [
      { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/admin/entreprises", label: "Entreprises", icon: Building2 },
      { href: "/admin/utilisateurs", label: "Utilisateurs", icon: UserCog },
      { href: "/admin/consultants", label: "Consultants", icon: UsersRound },
    ],
  },
  {
    label: "Documents",
    items: [
      { href: "/admin/documents", label: "Explorateur global", icon: FolderTree },
      { href: "/admin/depot", label: "Dépôt de documents", icon: FileUp },
      { href: "/admin/partages", label: "Visibilité et partages", icon: Share2 },
    ],
  },
  {
    label: "Accompagnement",
    items: [
      { href: "/admin/missions", label: "Missions", icon: ListChecks },
      { href: "/admin/parcours", label: "Suivi d'accompagnement", icon: BookOpenCheck },
      { href: "/admin/plan-action", label: "Plans d'action", icon: KanbanSquare },
      { href: "/admin/rendez-vous", label: "Rendez-vous", icon: CalendarDays },
    ],
  },
  {
    label: "Communication",
    items: [
      { href: "/admin/messagerie", label: "Messagerie", icon: MessageSquare },
      { href: "/admin/demandes", label: "Demandes de contact", icon: Inbox, badge: "requests" },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Contrôle",
    items: [
      { href: "/admin/historique", label: "Historique des opérations", icon: History },
      { href: "/admin/securite", label: "Rôles et sécurité", icon: KeyRound },
      { href: "/admin/profil", label: "Mon profil", icon: UserRound },
    ],
  },
];

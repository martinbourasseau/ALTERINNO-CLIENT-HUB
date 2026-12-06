"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  Bell,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  FileText,
  FolderClosed,
  Home,
  KanbanSquare,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BootScreen } from "@/components/boot-screen";
import { Logo, LogoMark } from "@/components/logo";
import { Avatar, Badge, EASE, Kbd, cx, toast } from "@/components/ui";
import { auth } from "@/lib/auth";
import { formatBytes } from "@/lib/files";
import { fmtRelative } from "@/lib/format";
import { useCurrentUser, useHydrated, useStorage, useVisibleFiles, useWorkspace } from "@/lib/hooks";
import { ROLE_LABEL, ZONE_BASE, canAccessWorkspace, isStaff, routeAllowed, zoneOf } from "@/lib/permissions";
import type { Zone } from "@/lib/types";
import type { DemoProfile } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { ADMIN_NAV, CLIENT_NAV, CONSULTANT_NAV, findNav, type NavGroup } from "./nav";

export function AppShell({ zone: role, children }: { zone: Zone; children: ReactNode }) {
  const hydrated = useHydrated();
  const session = useStore((s) => s.session);
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);

  // Garde côté client (complète proxy.ts).
  useEffect(() => {
    if (!hydrated) return;
    if (!session) {
      router.replace(`/connexion?suite=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!routeAllowed(session.role, pathname)) {
      router.replace(ZONE_BASE[zoneOf(session.role)]);
      return;
    }
    const t = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, [hydrated, session, pathname, router]);

  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated || !session || zoneOf(session.role) !== role || !ready) return <BootScreen />;

  const nav =
    role === "admin"
      ? ADMIN_NAV
      : role === "consultant"
        ? CONSULTANT_NAV
        : // Le membre client n'a pas accès à la gestion de l'équipe.
          CLIENT_NAV.map((g) => ({ ...g, items: g.items.filter((i) => session.role === "client_admin" || i.href !== "/espace/equipe") }));

  return (
    <div className="min-h-dvh bg-white">
      {/* Sidebar desktop / rail tablette */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[68px] border-r border-line bg-paper md:block lg:w-[256px]">
        <Sidebar nav={nav} role={role} />
      </aside>

      {/* Tiroir mobile */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div className="absolute inset-0 bg-ink/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-paper shadow-float"
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ duration: 0.28, ease: EASE }}
            >
              <Sidebar nav={nav} role={role} forceFull onClose={() => setDrawer(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="md:pl-[68px] lg:pl-[256px]">
        <Header nav={nav} role={role} onMenu={() => setDrawer(true)} onSearch={() => setPalette(true)} />
        <main className="relative min-h-[calc(100dvh-64px-36px)] px-4 pb-24 pt-6 sm:px-6 md:pb-10 lg:px-10 lg:pt-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }} transition={{ duration: 0.26, ease: EASE }} className="mx-auto max-w-[1320px]">
              <Suspense fallback={null}>{children}</Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <StatusBar />
      </div>

      <MobileTabs role={role} />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}

/* ------------------------------ Sidebar ------------------------------ */

function useBadges() {
  const { ws, user } = useWorkspace();
  const workspaces = useStore((s) => s.workspaces);
  const mine = Object.values(workspaces).filter((w) => canAccessWorkspace(user, w.id));
  return {
    // Les compteurs « non lus » du prototype sont ceux du client.
    messages: !isStaff(user?.role) ? ws?.conversations.reduce((s, c) => s + c.unread, 0) ?? 0 : 0,
    notifications: ws?.notifications.filter((n) => !n.read).length ?? 0,
    requests: mine.reduce((s, w) => s + w.contactRequests.filter((r) => r.status === "nouvelle").length, 0),
  };
}

function Sidebar({ nav, role, forceFull, onClose }: { nav: NavGroup[]; role: Zone; forceFull?: boolean; onClose?: () => void }) {
  const pathname = usePathname();
  const user = useCurrentUser();
  const { ws } = useWorkspace();
  const badges = useBadges();
  const signOut = useSignOut();
  const full = forceFull ? "" : "hidden lg:block";
  const fullFlex = forceFull ? "flex" : "hidden lg:flex";
  const railOnly = forceFull ? "hidden" : "lg:hidden";

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link href={ZONE_BASE[role]} className={full} aria-label="Accueil">
          <Logo height={30} />
        </Link>
        <Link href={ZONE_BASE[role]} className={cx(railOnly, "-ml-1.5")} aria-label="Accueil">
          <LogoMark size={30} />
        </Link>
        {onClose && (
          <button onClick={onClose} aria-label="Fermer le menu" className="rounded-md p-1.5 text-mute hover:bg-mist">
            <X className="size-4" />
          </button>
        )}
      </div>

      {role !== "client" && <WorkspaceSwitcher full={full} railOnly={railOnly} />}

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-2" aria-label="Navigation principale">
        {nav.map((group) => (
          <div key={group.label} className="mb-5">
            <p className={cx(full, "mb-1.5 px-2.5 font-display text-[10.5px] font-semibold uppercase tracking-[0.09em] text-mute")}>{group.label}</p>
            <div className={cx(railOnly, "mx-auto mb-2 h-px w-6 bg-line")} />
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = findNav(pathname, nav)?.item.href === item.href;
                const count = item.badge ? badges[item.badge] : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 font-display text-[13.5px] font-medium transition-colors duration-150",
                        active ? "text-ink" : "text-ink-soft hover:bg-white/70 hover:text-ink",
                      )}
                    >
                      {active && <motion.span layoutId={`nav-active-${forceFull ? "m" : "d"}`} className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgb(32_33_36/0.06)] ring-1 ring-line" transition={{ duration: 0.25, ease: EASE }} />}
                      <item.icon className={cx("relative size-[17px] shrink-0", active ? "text-teal-deep" : "text-mute group-hover:text-ink-soft")} strokeWidth={1.8} />
                      <span className={cx(full, "relative flex-1 truncate")}>{item.label}</span>
                      {count > 0 && (
                        <>
                          <span className={cx(full, "num relative rounded-full bg-berry px-1.5 text-[11px] font-semibold leading-[18px] text-white")}>{count}</span>
                          <span className={cx(railOnly, "absolute right-1.5 top-1.5 size-2 rounded-full bg-berry ring-2 ring-paper")} />
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className={cx(fullFlex, "items-center gap-3 rounded-lg px-2 py-2")}>
          {user && <Avatar name={`${user.firstName} ${user.lastName}`} color={user.avatarColor} size={34} />}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[13.5px] font-semibold text-ink">{user?.firstName} {user?.lastName}</p>
            <p className="truncate text-[12px] text-mute">{role === "client" ? ws?.company : user ? ROLE_LABEL[user.role] : ""}</p>
          </div>
          <button onClick={signOut} className="rounded-md p-1.5 text-mute transition-colors hover:bg-white hover:text-berry" aria-label="Déconnexion" title="Déconnexion">
            <LogOut className="size-4" />
          </button>
        </div>
        <button onClick={signOut} className={cx(railOnly, "mx-auto flex size-9 items-center justify-center rounded-lg text-mute hover:bg-white hover:text-berry")} aria-label="Déconnexion" title="Déconnexion">
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );
}

function WorkspaceSwitcher({ full, railOnly }: { full: string; railOnly: string }) {
  const user = useCurrentUser();
  const workspaces = useStore((s) => s.workspaces);
  const active = useStore((s) => s.activeWorkspaceId);
  const setActive = useStore((s) => s.setActiveWorkspace);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  const list = Object.values(workspaces).filter((w) => canAccessWorkspace(user, w.id));
  const current = useWorkspace().ws;

  return (
    <div ref={ref} className="relative px-3 pb-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-white px-2.5 py-2 text-left transition-colors hover:border-line-strong"
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Changer d'espace client"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-ink font-display text-[11px] font-semibold text-white">{current?.company.slice(0, 2).toUpperCase()}</span>
        <span className={cx(full, "min-w-0 flex-1")}>
          <span className="block truncate font-display text-[13px] font-semibold text-ink">{current?.company}</span>
          <span className="block truncate text-[11.5px] text-mute">Espace client actif</span>
        </span>
        <ChevronsUpDown className={cx(full, "size-3.5 text-mute")} />
        <span className={railOnly} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="absolute left-3 top-full z-40 mt-1 w-[232px] rounded-xl border border-line bg-white p-1.5 shadow-pop"
          >
            {list.map((w) => (
              <li key={w.id}>
                <button
                  role="option"
                  aria-selected={w.id === current?.id}
                  onClick={() => {
                    setActive(w.id);
                    setOpen(false);
                    toast({ tone: "info", title: `Espace ${w.company}`, text: "Vous administrez désormais cet espace." });
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-mist"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{w.company}</span>
                    <span className="block truncate text-[11.5px] text-mute">{w.contactName}</span>
                  </span>
                  {w.id === current?.id && <Check className="size-4 text-teal-deep" />}
                </button>
              </li>
            ))}
            <li className="mt-1 border-t border-line pt-1">
              <Link href={user?.role === "super_admin" ? "/admin/entreprises?nouveau=1" : "/consultant/clients"} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-teal-deep hover:bg-mist">
                {user?.role === "super_admin" ? "+ Créer un espace client" : "Voir mes clients"}
              </Link>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------ Header ------------------------------- */

function Header({ nav, role, onMenu, onSearch }: { nav: NavGroup[]; role: Zone; onMenu: () => void; onSearch: () => void }) {
  const pathname = usePathname();
  const found = findNav(pathname, nav);
  const { ws } = useWorkspace();
  const title = found?.item.label ?? "Espace";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-10">
      <button onClick={onMenu} className="-ml-1 rounded-md p-2 text-ink-soft hover:bg-mist md:hidden" aria-label="Ouvrir le menu">
        <Menu className="size-5" />
      </button>
      <div className="min-w-0 flex-1">
        <nav aria-label="Fil d'Ariane" className="hidden items-center gap-1 text-[12px] text-mute sm:flex">
          <span>{role === "client" ? "Espace privé" : "Alterinno"}</span>
          {role !== "client" && ws && found?.group.label === "Espace du client" && (
            <>
              <ChevronRight className="size-3" />
              <span>{ws.company}</span>
            </>
          )}
          {found && (
            <>
              <ChevronRight className="size-3" />
              <span>{found.group.label}</span>
            </>
          )}
        </nav>
        <p className="truncate font-display text-[15.5px] font-semibold leading-tight text-ink">{title}</p>
      </div>

      <button
        onClick={onSearch}
        className="hidden h-9 w-[300px] items-center gap-2 rounded-lg border border-line bg-paper px-3 text-[13px] text-mute transition-colors hover:border-line-strong xl:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Rechercher dans l&apos;espace…</span>
        <Kbd>⌘K</Kbd>
      </button>
      <button onClick={onSearch} className="rounded-md p-2 text-ink-soft hover:bg-mist xl:hidden" aria-label="Rechercher">
        <Search className="size-[18px]" />
      </button>

      <span className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-display text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-soft sm:inline-flex" title="Accès réservé à votre compte">
        <Lock className="size-3 text-teal-deep" /> Espace privé
      </span>

      {role === "client" && <NotificationsMenu />}
      <UserMenu role={role} />
    </header>
  );
}

function useClickOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb();
    const key = (e: KeyboardEvent) => e.key === "Escape" && cb();
    document.addEventListener("mousedown", on);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", on);
      document.removeEventListener("keydown", key);
    };
  }, [ref, cb]);
}

function NotificationsMenu() {
  const { ws, user } = useWorkspace();
  const markRead = useStore((s) => s.markNotificationRead);
  const markAll = useStore((s) => s.markAllNotificationsRead);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  if (!ws) return null;
  const unread = ws.notifications.filter((n) => !n.read).length;
  const base = user ? ZONE_BASE[zoneOf(user.role)] : "/espace";
  const items = [...ws.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} className="relative rounded-md p-2 text-ink-soft hover:bg-mist" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`} aria-expanded={open}>
        <Bell className="size-[18px]" />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="num absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-berry px-1 text-[10px] font-semibold leading-4 text-white ring-2 ring-white">
              {unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="fixed left-3 right-3 top-[60px] z-40 origin-top-right rounded-xl border border-line bg-white shadow-float sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[380px]"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-[14px] font-semibold">Notifications</p>
              {unread > 0 && (
                <button className="text-[12.5px] font-semibold text-teal-deep hover:underline" onClick={() => markAll(ws.id)}>
                  Tout marquer comme lu
                </button>
              )}
            </div>
            <ul className="max-h-[380px] divide-y divide-line overflow-auto">
              {items.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-mute">Aucune notification.</li>}
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => {
                      markRead(ws.id, n.id);
                      setOpen(false);
                      if (n.href) router.push(n.href.replace("/espace", base));
                    }}
                    className="flex w-full gap-3 px-4 py-3 text-left hover:bg-paper"
                  >
                    <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-berry")} />
                    <span className="min-w-0 flex-1">
                      <span className={cx("block text-[13px]", n.read ? "text-ink-soft" : "font-semibold text-ink")}>{n.title}</span>
                      <span className="block truncate text-[12.5px] text-mute">{n.detail}</span>
                    </span>
                    <span className="shrink-0 text-[11.5px] text-mute">{fmtRelative(n.createdAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Link href={`${base === "/consultant" ? "/consultant" : "/espace/notifications"}`} onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-[12.5px] font-semibold text-ink-soft hover:bg-paper">
              {base === "/consultant" ? "Retour au pilotage" : "Voir le centre de notifications"}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function useSignOut() {
  const router = useRouter();
  const setSession = useStore((s) => s.setSession);
  return async () => {
    await auth.signOut();
    setSession(null);
    router.replace("/connexion");
  };
}

function UserMenu({ role }: { role: Zone }) {
  const user = useCurrentUser();
  const setSession = useStore((s) => s.setSession);
  const resetDemo = useStore((s) => s.resetDemo);
  const router = useRouter();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false));
  if (!user) return null;
  const base = ZONE_BASE[role];

  const switchRole = async (next: DemoProfile) => {
    setOpen(false);
    const s = await auth.signIn({ method: "password", email: "demo@alterinno.fr", password: "demo", remember: true, demoProfile: next });
    setSession(s);
    router.replace(ZONE_BASE[zoneOf(s.role)]);
  };
  const profiles: { id: DemoProfile; label: string }[] = [
    { id: "super_admin", label: "Lucie — administratrice" },
    { id: "consultant", label: "Claire Morel — consultante" },
    { id: "client_admin", label: "Sophie Lemaire — client admin" },
    { id: "client_member", label: "Marc Delorme — client membre" },
  ];

  const links = [
    { href: `${base}/profil`, label: "Mon profil", icon: UserRound },
    ...(role === "admin"
      ? [{ href: "/admin/securite", label: "Rôles et sécurité", icon: ShieldCheck }]
      : role === "client"
      ? [
          { href: `${base}/parametres`, label: "Paramètres", icon: Settings },
          { href: `${base}/securite`, label: "Sécurité", icon: ShieldCheck },
        ]
      : []),
  ];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-mist" aria-label="Menu utilisateur" aria-expanded={open}>
        <Avatar name={`${user.firstName} ${user.lastName}`} color={user.avatarColor} size={32} />
        <ChevronDown className="hidden size-3.5 text-mute sm:block" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="absolute right-0 top-full z-40 mt-2 w-[268px] origin-top-right rounded-xl border border-line bg-white p-1.5 shadow-float"
          >
            <div className="px-3 py-2.5">
              <p className="font-display text-[14px] font-semibold">{user.firstName} {user.lastName}</p>
              <p className="truncate text-[12.5px] text-mute">{user.email}</p>
              <div className="mt-2">
                <Badge tone={role === "admin" ? "ink" : role === "consultant" ? "berry" : "teal"}>{ROLE_LABEL[user.role]}</Badge>
              </div>
            </div>
            <div className="my-1 h-px bg-line" />
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
                <l.icon className="size-4" /> {l.label}
              </Link>
            ))}
            <div className="my-1 h-px bg-line" />
            <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold text-mute">Changer de profil (démo)</p>
            {profiles.filter((p) => p.id !== user.role).map((p) => (
              <button key={p.id} onClick={() => switchRole(p.id)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
                <ArrowLeftRight className="size-3.5" /> {p.label}
              </button>
            ))}
            <button
              onClick={() => {
                resetDemo();
                setOpen(false);
                toast({ tone: "info", title: "Données de démonstration réinitialisées" });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] text-ink-soft hover:bg-mist hover:text-ink"
            >
              <RotateCcw className="size-4" /> Réinitialiser la démo
            </button>
            <div className="my-1 h-px bg-line" />
            <button onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-berry hover:bg-berry-wash">
              <LogOut className="size-4" /> Déconnexion
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------ Status bar --------------------------- */

function StatusBar() {
  const storage = useStorage();
  const { ws } = useWorkspace();
  const [tick, setTick] = useState(() => new Date().toISOString());
  useEffect(() => {
    const t = setInterval(() => setTick(new Date().toISOString()), 45_000);
    return () => clearInterval(t);
  }, []);
  return (
    <footer className="hidden h-9 items-center gap-5 border-t border-line bg-paper px-6 text-[11.5px] text-mute md:flex lg:px-10">
      <span className="inline-flex items-center gap-1.5 font-semibold text-teal-deep">
        <span className="pulse-dot size-1.5 rounded-full bg-teal text-teal" /> Synchronisé {fmtRelative(tick)}
      </span>
      <span className="num">
        Stockage {formatBytes(storage.used)} / {formatBytes(storage.quota, 0)}
      </span>
      {ws && <span className="hidden font-mono lg:inline">espace/{ws.slug}</span>}
      <span className="ml-auto">Démonstration — données simulées et stockées dans ce navigateur</span>
    </footer>
  );
}

/* ------------------------------ Mobile tabs -------------------------- */

function MobileTabs({ role }: { role: Zone }) {
  const pathname = usePathname();
  const base = ZONE_BASE[role];
  const tabs = [
    { href: base, label: "Accueil", icon: role === "client" ? Home : Briefcase },
    { href: `${base}/dossiers`, label: "Dossiers", icon: FolderClosed },
    { href: `${base}/plan-action`, label: "Actions", icon: KanbanSquare },
    { href: `${base}/messagerie`, label: "Messages", icon: MessageSquare },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Navigation rapide">
      {tabs.map((t) => {
        const active = t.href === base ? pathname === base : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={cx("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", active ? "text-teal-deep" : "text-mute")}>
            <t.icon className="size-5" strokeWidth={1.8} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------ Command palette ---------------------- */

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const base = user ? ZONE_BASE[zoneOf(user.role)] : "/espace";

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    if (!ws) return [];
    const term = q.trim().toLowerCase();
    const match = (s: string) => !term || s.toLowerCase().includes(term);
    const out: { key: string; icon: ReactNode; label: string; meta: string; href: string }[] = [];
    ws.folders.filter((f) => match(f.name)).slice(0, term ? 6 : 4).forEach((f) => out.push({ key: f.id, icon: <FolderClosed className="size-4" />, label: f.name, meta: "Dossier", href: `${base}/dossiers?d=${f.id}` }));
    files.filter((f) => match(f.name)).slice(0, term ? 8 : 4).forEach((f) => out.push({ key: f.id, icon: <FileText className="size-4" />, label: f.name, meta: ws.folders.find((d) => d.id === f.folderId)?.name ?? "", href: `${base}/dossiers?d=${f.folderId}&f=${f.id}` }));
    if (term) {
      ws.actions.filter((a) => match(a.title)).slice(0, 4).forEach((a) => out.push({ key: a.id, icon: <KanbanSquare className="size-4" />, label: a.title, meta: "Action", href: `${base}/plan-action` }));
      ws.conversations.filter((c) => match(c.subject) || c.messages.some((m) => match(m.body))).slice(0, 3).forEach((c) => out.push({ key: c.id, icon: <MessageSquare className="size-4" />, label: c.subject, meta: "Conversation", href: `${base}/messagerie?c=${c.id}` }));
    }
    return out;
  }, [ws, files, q, base]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-ink/20 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label="Recherche"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="relative w-full max-w-[600px] overflow-hidden rounded-2xl border border-line bg-white shadow-float"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-mute" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onClose();
                  if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
                  if (e.key === "Enter" && results[idx]) go(results[idx].href);
                }}
                placeholder="Rechercher un dossier, un fichier, une action, un message…"
                className="h-14 flex-1 bg-transparent text-[15px] outline-none"
                aria-label="Rechercher"
              />
              <Kbd>Échap</Kbd>
            </div>
            <ul className="max-h-[50vh] overflow-auto p-2">
              {results.length === 0 && <li className="px-3 py-10 text-center text-[13px] text-mute">Aucun résultat pour « {q} ».</li>}
              {results.map((r, i) => (
                <li key={r.key}>
                  <button onMouseEnter={() => setIdx(i)} onClick={() => go(r.href)} className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", i === idx ? "bg-mist" : "")}>
                    <span className="text-mute">{r.icon}</span>
                    <span className="flex-1 truncate text-[13.5px] font-medium text-ink">{r.label}</span>
                    <span className="max-w-[40%] truncate text-[12px] text-mute">{r.meta}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

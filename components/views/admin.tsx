"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CloudUpload,
  Download,
  FileText,
  Inbox,
  Loader2,
  Mail,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileGlyph } from "@/components/files/file-visuals";
import { folderPath } from "@/components/files/upload";
import { Avatar, Badge, Button, DemoNote, EASE, EmptyState, Field, Input, Modal, PageHeader, Panel, Progress, Select, cx, toast } from "@/components/ui";
import { ACCEPT_ATTR, formatBytes, validateFile } from "@/lib/files";
import { fmtDate, fmtDay, fmtRelative, fmtTime } from "@/lib/format";
import { useCurrentUser } from "@/lib/hooks";
import { CAN, ROLE_LABEL, canAccessWorkspace, isClient } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { AppRole, AuditEntry, FileKind, User, Workspace } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Outils communs                                                     */
/* ------------------------------------------------------------------ */

function useAllWorkspaces(): Workspace[] {
  const user = useCurrentUser();
  const all = useStore((s) => s.workspaces);
  return useMemo(() => Object.values(all).filter((w) => canAccessWorkspace(user, w.id)), [all, user]);
}

function useActor() {
  const user = useCurrentUser();
  return user ? { name: `${user.firstName} ${user.lastName}`.trim(), role: user.role } : { name: "", role: "super_admin" as AppRole };
}

/** Sélecteur d'entreprise (pastilles) pour les écrans qui travaillent sur un espace. */
export function CompanyChips() {
  const list = useAllWorkspaces();
  const active = useStore((s) => s.activeWorkspaceId);
  const setActive = useStore((s) => s.setActiveWorkspace);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Entreprise">
      <span className="mr-1 text-[12px] font-semibold text-mute">Entreprise</span>
      {list.map((w) => (
        <button
          key={w.id}
          role="radio"
          aria-checked={w.id === active}
          onClick={() => setActive(w.id)}
          className={cx("h-8 rounded-full border px-3.5 text-[12.5px] font-semibold transition-colors", w.id === active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-line-strong")}
        >
          {w.company}
        </button>
      ))}
    </div>
  );
}

const roleTone = (r: AppRole) => (r === "super_admin" ? "ink" : r === "consultant" ? "berry" : r === "client_admin" ? "teal" : "neutral") as "ink" | "berry" | "teal" | "neutral";
const fullName = (u: User) => `${u.firstName} ${u.lastName}`.trim();

/* ------------------------------------------------------------------ */
/*  Tableau de bord                                                    */
/* ------------------------------------------------------------------ */

export function AdminDashboard() {
  const user = useCurrentUser();
  const list = useAllWorkspaces();
  const users = useStore((s) => s.users);
  const audit = useStore((s) => s.audit);
  const setActive = useStore((s) => s.setActiveWorkspace);
  const router = useRouter();
  if (!user) return null;
  const now = new Date().toISOString();
  const docs = list.reduce((s, w) => s + w.files.length, 0);
  const internal = list.reduce((s, w) => s + w.files.filter((f) => !f.sharedWithClient).length, 0);
  const storage = list.reduce((s, w) => s + w.archiveBytes + w.files.reduce((a, f) => a + f.size, 0), 0);
  const active = users.filter((u) => u.status !== "invité" && u.status !== "désactivé").length;
  const invited = users.filter((u) => u.status === "invité");
  const requests = list.flatMap((w) => w.contactRequests.filter((r) => r.status === "nouvelle"));
  const upcoming = list.flatMap((w) => w.appointments.filter((a) => a.date >= now && a.status !== "annulé").map((a) => ({ ...a, ws: w }))).sort((a, b) => a.date.localeCompare(b.date));
  const refused = audit.filter((a) => a.outcome === "refusé").length;

  const kpis = [
    { v: list.length, l: "entreprises accompagnées", s: `${users.filter((u) => u.role === "consultant").length} consultants` },
    { v: active, l: "utilisateurs actifs", s: `${invited.length} invitation(s) en attente` },
    { v: docs, l: "documents hébergés", s: `${internal} internes · ${formatBytes(storage)}` },
    { v: requests.length, l: "demandes à traiter", s: `${upcoming.length} rendez-vous à venir`, alert: requests.length > 0 },
  ];

  const open = (id: string, to: string) => {
    setActive(id);
    router.push(to);
  };

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.firstName}.`}
        description="Administration d'Alterinno Client Hub : toutes les entreprises, tous les utilisateurs, tous les documents."
        actions={
          <>
            <Button icon={<UserPlus className="size-4" />} onClick={() => router.push("/admin/utilisateurs?inviter=1")}>Inviter</Button>
            <Button variant="primary" icon={<CloudUpload className="size-4" />} onClick={() => router.push("/admin/depot")}>Déposer un document</Button>
          </>
        }
      />

      <section className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-white lg:grid-cols-4">
        {kpis.map((k, i) => (
          <div key={k.l} className={cx("px-5 py-5", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line lg:border-t-0", i === 2 && "lg:border-l")}>
            <div className="flex items-start justify-between">
              <span className="num text-[36px] font-semibold leading-none tracking-[-0.03em]">{k.v}</span>
              {k.alert && <span className="mt-1 size-2 rounded-full bg-berry" />}
            </div>
            <p className="mt-2 font-display text-[13.5px] font-semibold">{k.l}</p>
            <p className="mt-0.5 text-[12px] text-mute">{k.s}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel title="Entreprises" action={<Link href="/admin/entreprises" className="text-[12.5px] font-semibold text-teal-deep hover:underline">Gérer</Link>} bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {list.map((w, i) => {
                const consultants = users.filter((u) => u.role === "consultant" && u.workspaceIds?.includes(w.id));
                const members = users.filter((u) => u.workspaceId === w.id);
                const step = w.steps.find((s) => s.status === "current");
                return (
                  <motion.li key={w.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3, ease: EASE }} className="grid items-center gap-4 px-5 py-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)_auto_auto]">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink font-display text-[12px] font-semibold text-white">{w.company.slice(0, 2).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14.5px] font-semibold">{w.company}</p>
                        <p className="truncate text-[12.5px] text-mute">{members.length} utilisateur(s) · {w.files.length} documents</p>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 flex justify-between text-[11.5px]">
                        <span className="font-semibold uppercase tracking-[0.06em] text-ink-soft">{step?.label ?? "—"}</span>
                        <span className="num text-mute">{w.missionProgress} %</span>
                      </div>
                      <Progress value={w.missionProgress} />
                    </div>
                    <div className="flex -space-x-1.5" title={consultants.map(fullName).join(", ")}>
                      {consultants.map((c) => <span key={c.id} className="rounded-full ring-2 ring-white"><Avatar name={fullName(c)} color={c.avatarColor} size={26} /></span>)}
                    </div>
                    <Button size="sm" onClick={() => open(w.id, "/admin/documents")}>Ouvrir <ArrowRight className="size-3.5" /></Button>
                  </motion.li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Historique récent" action={<Link href="/admin/historique" className="text-[12.5px] font-semibold text-teal-deep hover:underline">Tout l&apos;historique</Link>} bodyClassName="p-0">
            <AuditList entries={audit.slice(0, 7)} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Sécurité">
            <ul className="space-y-3 text-[13px]">
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-ink-soft"><ShieldCheck className="size-4 text-teal-deep" /> Isolation des entreprises</span><Badge tone="teal">Active</Badge></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-ink-soft"><ShieldAlert className="size-4 text-berry" /> Accès refusés</span><span className="num font-semibold">{refused}</span></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2 text-ink-soft"><Mail className="size-4 text-mute" /> Invitations en attente</span><span className="num font-semibold">{invited.length}</span></li>
            </ul>
            <Link href="/admin/securite" className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-teal-deep hover:underline">Rôles et permissions <ArrowRight className="size-3.5" /></Link>
          </Panel>
          <Panel title="Invitations en attente" bodyClassName="p-0">
            {invited.length === 0 ? <p className="px-5 py-5 text-[13px] text-mute">Aucune invitation en attente.</p> : (
              <ul className="divide-y divide-line">
                {invited.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={fullName(u)} color={u.avatarColor} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{fullName(u)}</p>
                      <p className="truncate text-[12px] text-mute">{u.company} · {ROLE_LABEL[u.role]}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Prochains rendez-vous" bodyClassName="p-0" action={<Link href="/admin/rendez-vous" className="text-[12.5px] font-semibold text-teal-deep hover:underline">Agenda</Link>}>
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 4).map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-[13px] font-semibold">{a.objective}</p>
                  <p className="text-[12px] text-mute first-letter:uppercase">{fmtDay(a.date)} · {fmtTime(a.date)} · {a.ws.company} · {a.consultant}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function AuditList({ entries }: { entries: AuditEntry[] }) {
  const ws = useStore((s) => s.workspaces);
  if (entries.length === 0) return <EmptyState icon={<Search className="size-5" />} title="Aucune opération" text="Aucune opération ne correspond à ces filtres." />;
  return (
    <ul className="divide-y divide-line">
      {entries.map((a) => (
        <li key={a.id} className="flex items-start gap-3 px-5 py-3 text-[13px]">
          <span className={cx("mt-1.5 size-2 shrink-0 rounded-full", a.outcome === "refusé" ? "bg-berry" : "bg-teal")} />
          <div className="min-w-0 flex-1">
            <p className="text-ink-soft">
              <span className="font-semibold text-ink">{a.actor}</span> <span className="text-mute">({ROLE_LABEL[a.actorRole].toLowerCase()})</span> — {a.action} : <span className="font-medium text-ink">{a.target}</span>
            </p>
            <p className="mt-0.5 text-[12px] text-mute">
              {a.workspaceId ? ws[a.workspaceId]?.company ?? "—" : "Plateforme"} · {fmtRelative(a.at)}
              {a.outcome === "refusé" && <span className="ml-2 font-semibold text-berry">Refusé par le serveur</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/*  Entreprises                                                        */
/* ------------------------------------------------------------------ */

export function CompaniesAdmin() {
  const list = useAllWorkspaces();
  const users = useStore((s) => s.users);
  const create = useStore((s) => s.createWorkspace);
  const assign = useStore((s) => s.setAssignment);
  const addAudit = useStore((s) => s.addAudit);
  const setActive = useStore((s) => s.setActiveWorkspace);
  const actor = useActor();
  const router = useRouter();
  const params = useSearchParams();
  const consultants = users.filter((u) => u.role === "consultant");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ company: "", sector: "", contactFirst: "", contactLast: "", contactEmail: "", mission: "", consultantId: "" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.get("nouveau")) {
      setOpen(true);
      router.replace("/admin/entreprises", { scroll: false });
    }
  }, [params, router]);

  const submit = () => {
    if (!form.company.trim() || !form.contactFirst.trim() || !/^\S+@\S+\.\S+$/.test(form.contactEmail)) return setError("Entreprise, prénom du contact et e-mail valide sont requis.");
    const contactName = `${form.contactFirst.trim()} ${form.contactLast.trim()}`.trim();
    const id = create({ company: form.company.trim(), sector: form.sector.trim() || "—", contactName, contactEmail: form.contactEmail.trim(), mission: form.mission.trim() || "Accompagnement Alterinno" });
    if (form.consultantId) assign(form.consultantId, id, true);
    addAudit({ actor: actor.name, actorRole: actor.role, action: "Création d'espace client", target: form.company.trim(), workspaceId: id, category: "entreprise", outcome: "autorisé" });
    addAudit({ actor: actor.name, actorRole: actor.role, action: "Invitation envoyée", target: form.contactEmail.trim(), workspaceId: id, category: "utilisateur", outcome: "autorisé" });
    setOpen(false);
    setForm({ company: "", sector: "", contactFirst: "", contactLast: "", contactEmail: "", mission: "", consultantId: "" });
    setError(null);
    toast({ tone: "success", title: "Espace client créé", text: "7 répertoires initialisés, invitation préparée (aucun e-mail envoyé en démo)." });
  };

  return (
    <>
      <PageHeader
        title="Entreprises"
        description="Chaque entreprise dispose d'un espace isolé : ses données ne sont visibles que par ses membres, ses consultants attribués et l'administration."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Créer un espace client</Button>}
      />
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[900px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.06em] text-mute">
              <th className="py-2.5 pl-5 font-display font-semibold">Entreprise</th>
              <th className="py-2.5 font-display font-semibold">Utilisateurs</th>
              <th className="py-2.5 font-display font-semibold">Consultants</th>
              <th className="py-2.5 font-display font-semibold">Documents</th>
              <th className="py-2.5 font-display font-semibold">Avancement</th>
              <th className="py-2.5 pr-5" />
            </tr>
          </thead>
          <tbody>
            {list.map((w) => {
              const members = users.filter((u) => u.workspaceId === w.id);
              const cons = consultants.filter((c) => c.workspaceIds?.includes(w.id));
              return (
                <tr key={w.id} className="border-b border-line/70 last:border-0 hover:bg-paper">
                  <td className="py-3.5 pl-5">
                    <p className="font-display text-[14px] font-semibold">{w.company}</p>
                    <p className="text-[12px] text-mute">{w.sector}</p>
                  </td>
                  <td className="py-3.5">
                    <p className="font-medium">{members.length}</p>
                    <p className="text-[12px] text-mute">{members.filter((m) => m.role === "client_admin").length} admin · {members.filter((m) => m.status === "invité").length} invité(s)</p>
                  </td>
                  <td className="py-3.5">{cons.length ? cons.map(fullName).join(", ") : <span className="font-semibold text-berry">Aucun</span>}</td>
                  <td className="num py-3.5 text-mute">{w.files.length} · {w.folders.length} dossiers</td>
                  <td className="py-3.5 pr-6"><div className="flex items-center gap-2"><Progress value={w.missionProgress} className="w-24" /><span className="num text-[12px] text-mute">{w.missionProgress} %</span></div></td>
                  <td className="py-3.5 pr-5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => { setActive(w.id); router.push("/admin/documents"); }}>Documents</Button>
                      <Button size="sm" onClick={() => { setActive(w.id); router.push("/admin/parcours"); }}>Suivi</Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Créer un espace client" description="L'espace est créé avec les 7 répertoires standard. Le contact reçoit une invitation et devient administrateur client." width={600} footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button variant="primary" onClick={submit}>Créer et inviter</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Entreprise" htmlFor="ac"><Input id="ac" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
          <Field label="Secteur" htmlFor="as"><Input id="as" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} placeholder="Ex. : industrie — 30 salariés" /></Field>
          <Field label="Prénom du contact" htmlFor="af"><Input id="af" value={form.contactFirst} onChange={(e) => setForm({ ...form, contactFirst: e.target.value })} /></Field>
          <Field label="Nom du contact" htmlFor="al"><Input id="al" value={form.contactLast} onChange={(e) => setForm({ ...form, contactLast: e.target.value })} /></Field>
          <Field label="E-mail du contact" htmlFor="ae"><Input id="ae" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Field>
          <Field label="Consultant attribué" htmlFor="ak">
            <Select id="ak" value={form.consultantId} onChange={(e) => setForm({ ...form, consultantId: e.target.value })}>
              <option value="">— À attribuer plus tard —</option>
              {consultants.map((c) => <option key={c.id} value={c.id}>{fullName(c)}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2"><Field label="Mission" htmlFor="am"><Input id="am" value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} placeholder="Ex. : structuration de l'organisation" /></Field></div>
          {error && <p className="text-[13px] font-medium text-berry sm:col-span-2">{error}</p>}
        </div>
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Utilisateurs                                                       */
/* ------------------------------------------------------------------ */

export function UsersAdmin() {
  const users = useStore((s) => s.users);
  const workspaces = useStore((s) => s.workspaces);
  const invite = useStore((s) => s.inviteUser);
  const setRole = useStore((s) => s.setUserRole);
  const setStatus = useStore((s) => s.setUserStatus);
  const addAudit = useStore((s) => s.addAudit);
  const actor = useActor();
  const me = useCurrentUser();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [fRole, setFRole] = useState<AppRole | "all">("all");
  const [fWs, setFWs] = useState("all");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (params.get("inviter")) {
      setOpen(true);
      router.replace("/admin/utilisateurs", { scroll: false });
    }
  }, [params, router]);

  const list = users
    .filter((u) => (fRole === "all" || u.role === fRole) && (fWs === "all" || u.workspaceId === fWs || u.workspaceIds?.includes(fWs)) && (!q || `${fullName(u)} ${u.email}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => ["super_admin", "consultant", "client_admin", "client_member"].indexOf(a.role) - ["super_admin", "consultant", "client_admin", "client_member"].indexOf(b.role));

  return (
    <>
      <PageHeader
        title="Utilisateurs"
        description="Tous les comptes de la plateforme. Le rôle détermine l'interface et les données accessibles ; il est attribué ici, jamais par l'utilisateur lui-même."
        actions={<Button variant="primary" icon={<UserPlus className="size-4" />} onClick={() => setOpen(true)}>Inviter un utilisateur</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou e-mail" aria-label="Rechercher un utilisateur" className="h-9 w-full rounded-md border border-line bg-white pl-8 text-[13px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        </div>
        <Select aria-label="Filtrer par rôle" value={fRole} onChange={(e) => setFRole(e.target.value as AppRole | "all")} className="!h-9 !w-[200px]">
          <option value="all">Tous les rôles</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select aria-label="Filtrer par entreprise" value={fWs} onChange={(e) => setFWs(e.target.value)} className="!h-9 !w-[200px]">
          <option value="all">Toutes les entreprises</option>
          {Object.values(workspaces).map((w) => <option key={w.id} value={w.id}>{w.company}</option>)}
        </Select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[880px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.06em] text-mute">
              <th className="py-2.5 pl-5 font-display font-semibold">Utilisateur</th>
              <th className="py-2.5 font-display font-semibold">Rôle</th>
              <th className="py-2.5 font-display font-semibold">Périmètre</th>
              <th className="py-2.5 font-display font-semibold">Statut</th>
              <th className="py-2.5 pr-5" />
            </tr>
          </thead>
          <tbody>
            {list.map((u) => {
              const scope = u.role === "super_admin" ? "Toutes les entreprises" : u.role === "consultant" ? (u.workspaceIds ?? []).map((id) => workspaces[id]?.company).filter(Boolean).join(", ") || "Aucune entreprise" : workspaces[u.workspaceId ?? ""]?.company ?? "—";
              const self = u.id === me?.id;
              return (
                <tr key={u.id} className={cx("border-b border-line/70 last:border-0 hover:bg-paper", u.status === "désactivé" && "opacity-55")}>
                  <td className="py-3 pl-5">
                    <span className="flex items-center gap-3">
                      <Avatar name={fullName(u)} color={u.avatarColor} size={30} />
                      <span className="min-w-0">
                        <span className="block font-semibold">{fullName(u)}{self && <span className="ml-1.5 text-[11.5px] font-medium text-mute">(vous)</span>}</span>
                        <span className="block text-[12px] text-mute">{u.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {self ? (
                      <Badge tone={roleTone(u.role)}>{ROLE_LABEL[u.role]}</Badge>
                    ) : (
                      <select
                        value={u.role}
                        aria-label={`Rôle de ${fullName(u)}`}
                        onChange={(e) => {
                          const r = e.target.value as AppRole;
                          if (isClient(r) && !u.workspaceId) return toast({ tone: "error", title: "Rôle impossible", text: "Un rôle client nécessite une entreprise de rattachement." });
                          setRole(u.id, r);
                          addAudit({ actor: actor.name, actorRole: actor.role, action: "Changement de rôle", target: `${fullName(u)} → ${ROLE_LABEL[r]}`, workspaceId: u.workspaceId, category: "utilisateur", outcome: "autorisé" });
                          toast({ tone: "success", title: "Rôle mis à jour", text: `${fullName(u)} : ${ROLE_LABEL[r]}` });
                        }}
                        className="h-8 rounded-md border border-line bg-white px-2 text-[12.5px] font-semibold focus:border-teal focus:outline-none"
                      >
                        {(isClient(u.role) ? (["client_admin", "client_member"] as AppRole[]) : (["consultant", "super_admin"] as AppRole[])).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="max-w-[260px] truncate py-3 pr-4 text-mute">{scope}</td>
                  <td className="py-3 pr-4"><Badge tone={u.status === "invité" ? "sun" : u.status === "désactivé" ? "berry" : "teal"} dot>{u.status === "invité" ? "Invité" : u.status === "désactivé" ? "Désactivé" : "Actif"}</Badge></td>
                  <td className="py-3 pr-5 text-right">
                    {!self && (
                      <div className="flex justify-end gap-1.5">
                        {u.status === "invité" && <Button size="sm" variant="ghost" onClick={() => toast({ tone: "info", title: "Invitation renvoyée (simulation)", text: u.email })}>Renvoyer</Button>}
                        <Button
                          size="sm"
                          variant="ghost"
                          className={u.status === "désactivé" ? "" : "!text-berry"}
                          onClick={() => {
                            const next = u.status === "désactivé" ? "actif" : "désactivé";
                            setStatus(u.id, next);
                            addAudit({ actor: actor.name, actorRole: actor.role, action: next === "désactivé" ? "Désactivation du compte" : "Réactivation du compte", target: fullName(u), workspaceId: u.workspaceId, category: "utilisateur", outcome: "autorisé" });
                            toast({ tone: "success", title: next === "désactivé" ? "Compte désactivé : accès coupé immédiatement" : "Compte réactivé" });
                          }}
                        >
                          {u.status === "désactivé" ? "Réactiver" : "Désactiver"}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <InviteModal
        open={open}
        onClose={() => setOpen(false)}
        roles={["client_admin", "client_member", "consultant"]}
        onInvite={(d) => {
          invite(d);
          addAudit({ actor: actor.name, actorRole: actor.role, action: "Invitation envoyée", target: d.email, workspaceId: d.workspaceId, category: "utilisateur", outcome: "autorisé" });
        }}
      />
    </>
  );
}

export function InviteModal({
  open,
  onClose,
  roles,
  fixedWorkspaceId,
  onInvite,
}: {
  open: boolean;
  onClose: () => void;
  roles: AppRole[];
  fixedWorkspaceId?: string;
  onInvite: (d: { firstName: string; lastName: string; email: string; role: AppRole; workspaceId?: string; title?: string }) => void;
}) {
  const workspaces = useStore((s) => s.workspaces);
  const users = useStore((s) => s.users);
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", title: "", role: roles[0], workspaceId: fixedWorkspaceId ?? "" });
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setF({ firstName: "", lastName: "", email: "", title: "", role: roles[0], workspaceId: fixedWorkspaceId ?? "" });
      setError(null);
    }
  }, [open, roles, fixedWorkspaceId]);

  const submit = () => {
    if (!f.firstName.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) return setError("Prénom et e-mail valide requis.");
    if (users.some((u) => u.email.toLowerCase() === f.email.trim().toLowerCase())) return setError("Un compte existe déjà avec cette adresse.");
    if (isClient(f.role) && !f.workspaceId) return setError("Choisissez l'entreprise de rattachement.");
    onInvite({ firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), role: f.role, workspaceId: isClient(f.role) ? f.workspaceId : undefined, title: f.title.trim() });
    toast({ tone: "success", title: "Invitation préparée", text: `${f.email} — en production, un lien de connexion sécurisé serait envoyé par e-mail.` });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Inviter un utilisateur" description="L'utilisateur reçoit un lien d'activation ; son rôle est fixé ici." width={560} footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button variant="primary" icon={<Mail className="size-4" />} onClick={submit}>Envoyer l&apos;invitation</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom" htmlFor="if"><Input id="if" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} /></Field>
        <Field label="Nom" htmlFor="il"><Input id="il" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} /></Field>
        <Field label="E-mail" htmlFor="ie"><Input id="ie" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Fonction" htmlFor="it"><Input id="it" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Rôle" htmlFor="ir">
          <Select id="ir" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as AppRole })}>
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </Select>
        </Field>
        {isClient(f.role) && !fixedWorkspaceId && (
          <Field label="Entreprise" htmlFor="iw">
            <Select id="iw" value={f.workspaceId} onChange={(e) => setF({ ...f, workspaceId: e.target.value })}>
              <option value="">— Choisir —</option>
              {Object.values(workspaces).map((w) => <option key={w.id} value={w.id}>{w.company}</option>)}
            </Select>
          </Field>
        )}
        {error && <p className="text-[13px] font-medium text-berry sm:col-span-2">{error}</p>}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/*  Consultants et attributions                                        */
/* ------------------------------------------------------------------ */

export function ConsultantsAdmin() {
  const users = useStore((s) => s.users);
  const workspaces = useStore((s) => s.workspaces);
  const assign = useStore((s) => s.setAssignment);
  const invite = useStore((s) => s.inviteUser);
  const addAudit = useStore((s) => s.addAudit);
  const actor = useActor();
  const [open, setOpen] = useState(false);
  const consultants = users.filter((u) => u.role === "consultant");
  const list = Object.values(workspaces);

  const toggle = (c: User, w: Workspace) => {
    const on = !c.workspaceIds?.includes(w.id);
    assign(c.id, w.id, on);
    addAudit({ actor: actor.name, actorRole: actor.role, action: on ? "Attribution consultant" : "Retrait d'attribution", target: `${fullName(c)} → ${w.company}`, workspaceId: w.id, category: "attribution", outcome: "autorisé" });
    toast({ tone: "success", title: on ? "Consultant attribué" : "Attribution retirée", text: `${fullName(c)} ${on ? "accède désormais à" : "n'accède plus à"} ${w.company}.` });
  };

  return (
    <>
      <PageHeader
        title="Consultants"
        description="Un consultant ne voit que les entreprises qui lui sont attribuées. Cochez une case pour ouvrir ou fermer son accès, effet immédiat."
        actions={<Button variant="primary" icon={<UserPlus className="size-4" />} onClick={() => setOpen(true)}>Ajouter un consultant</Button>}
      />
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-line">
              <th className="py-3 pl-5 font-display text-[11.5px] font-semibold uppercase tracking-[0.06em] text-mute">Consultant</th>
              {list.map((w) => (
                <th key={w.id} className="px-3 py-3 text-center font-display text-[12.5px] font-semibold text-ink">{w.company}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {consultants.map((c) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0">
                <td className="py-3.5 pl-5">
                  <span className="flex items-center gap-3">
                    <Avatar name={fullName(c)} color={c.avatarColor} size={32} />
                    <span>
                      <span className="block font-semibold">{fullName(c)}</span>
                      <span className="block text-[12px] text-mute">{c.title || c.email} · {c.workspaceIds?.length ?? 0} entreprise(s)</span>
                    </span>
                  </span>
                </td>
                {list.map((w) => {
                  const on = !!c.workspaceIds?.includes(w.id);
                  return (
                    <td key={w.id} className="px-3 py-3.5 text-center">
                      <button
                        onClick={() => toggle(c, w)}
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`${fullName(c)} — ${w.company}`}
                        className={cx("inline-flex size-7 items-center justify-center rounded-lg border transition-colors", on ? "border-teal bg-teal text-ink" : "border-line-strong bg-white text-transparent hover:border-teal")}
                      >
                        <Check className="size-4" strokeWidth={2.8} />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoNote className="mt-4">En production, chaque case correspond à une ligne de la table consultant_assignments : les politiques RLS de la base et du stockage l&apos;utilisent pour autoriser ou refuser chaque requête.</DemoNote>
      <InviteModal
        open={open}
        onClose={() => setOpen(false)}
        roles={["consultant"]}
        onInvite={(d) => {
          invite(d);
          addAudit({ actor: actor.name, actorRole: actor.role, action: "Invitation consultant", target: d.email, category: "utilisateur", outcome: "autorisé" });
        }}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Dépôt de documents (entreprise destinataire obligatoire)           */
/* ------------------------------------------------------------------ */

type Pending = { key: string; file: File; kind?: FileKind; error?: string };
const CHECKS = ["Vérification de la session", "Contrôle du rôle et de l'autorisation sur l'entreprise", "Analyse du fichier (type réel, taille, quota)", "Enregistrement dans l'espace privé de l'entreprise"];

export function AdminUpload() {
  const user = useCurrentUser();
  const workspaces = useAllWorkspaces();
  const addFiles = useStore((s) => s.addFiles);
  const addAudit = useStore((s) => s.addAudit);
  const patch = useStore((s) => s.patch);
  const actor = useActor();
  const [wsId, setWsId] = useState("");
  const [folderId, setFolderId] = useState("");
  const [visibility, setVisibility] = useState<"shared" | "internal">("shared");
  const [notify, setNotify] = useState(true);
  const [items, setItems] = useState<Pending[]>([]);
  const [over, setOver] = useState(false);
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState<{ company: string; count: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ws = workspaces.find((w) => w.id === wsId);
  const folders = ws ? ws.folders.map((f) => ({ id: f.id, label: folderPath(ws.folders, f.id).map((p) => p.name).join(" / ") })).sort((a, b) => a.label.localeCompare(b.label, "fr")) : [];
  const recent = workspaces
    .flatMap((w) => w.files.filter((f) => f.ownerRole === "consultant").map((f) => ({ ...f, company: w.company })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  if (!user) return null;
  const valid = items.filter((i) => !i.error);

  const accept = (list: FileList | File[]) => {
    setDone(null);
    setItems((prev) => [
      ...prev,
      ...Array.from(list).slice(0, 20).map((file) => {
        const v = validateFile(file, Infinity);
        return { key: `${file.name}-${Math.random()}`, file, kind: v.ok ? v.kind : undefined, error: v.ok ? undefined : v.reason };
      }),
    ]);
  };

  const submit = () => {
    if (!wsId) return toast({ tone: "error", title: "Entreprise destinataire obligatoire", text: "Sélectionnez l'entreprise qui recevra ce document." });
    if (!folderId) return toast({ tone: "error", title: "Choisissez un dossier de classement" });
    if (!valid.length) return;
    setStep(0);
    CHECKS.forEach((_, i) => setTimeout(() => setStep(i + 1), 450 * (i + 1)));
    setTimeout(() => {
      // Contrôle d'autorisation (en production : côté serveur, avant toute écriture).
      if (!canAccessWorkspace(user, wsId)) {
        addAudit({ actor: actor.name, actorRole: actor.role, action: "Dépôt de document", target: valid.map((v) => v.file.name).join(", "), workspaceId: wsId, category: "document", outcome: "refusé" });
        toast({ tone: "error", title: "Dépôt refusé par le serveur" });
        setStep(-1);
        return;
      }
      addFiles(
        wsId,
        valid.map((v) => ({
          folderId,
          name: v.file.name,
          kind: v.kind!,
          size: v.file.size,
          ownerRole: "consultant",
          ownerName: actor.name,
          sharedWithClient: visibility === "shared",
          localPreviewUrl: v.kind === "png" || v.kind === "jpg" ? URL.createObjectURL(v.file) : undefined,
        })),
        actor.name,
      );
      valid.forEach((v) => addAudit({ actor: actor.name, actorRole: actor.role, action: visibility === "shared" ? "Dépôt et partage" : "Dépôt (interne)", target: v.file.name, workspaceId: wsId, category: "document", outcome: "autorisé" }));
      if (notify && visibility === "shared")
        patch(wsId, (w) => ({
          notifications: [
            { id: `n-${Date.now()}`, workspaceId: wsId, kind: "document", title: "Un nouveau document a été ajouté", detail: `${valid[0].file.name}${valid.length > 1 ? ` et ${valid.length - 1} autre(s)` : ""}`, createdAt: new Date().toISOString(), read: false, href: `/espace/dossiers?d=${folderId}` },
            ...w.notifications,
          ],
        }));
      setDone({ company: ws!.company, count: valid.length });
      setItems([]);
      setStep(-1);
    }, 450 * (CHECKS.length + 1));
  };

  return (
    <>
      <PageHeader title="Dépôt de documents" description="Alimentez l'espace de n'importe quelle entreprise. L'entreprise destinataire est obligatoire et l'autorisation est vérifiée avant le traitement du fichier." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel>
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Entreprise destinataire *" htmlFor="dw" hint={!wsId ? "Obligatoire : aucun document ne peut être déposé sans destinataire." : undefined}>
                <Select id="dw" value={wsId} onChange={(e) => { setWsId(e.target.value); setFolderId(""); setDone(null); }} className={cx(!wsId && "border-sun")}>
                  <option value="">— Sélectionner une entreprise —</option>
                  {workspaces.map((w) => <option key={w.id} value={w.id}>{w.company}</option>)}
                </Select>
              </Field>
              <Field label="Classement (dossier) *" htmlFor="df">
                <Select id="df" value={folderId} onChange={(e) => setFolderId(e.target.value)} disabled={!wsId}>
                  <option value="">{wsId ? "— Choisir un dossier —" : "Choisissez d'abord une entreprise"}</option>
                  {folders.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </Select>
              </Field>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files?.length) accept(e.dataTransfer.files); }}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
              className={cx("flex cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed px-6 py-10 text-center transition-colors", over ? "border-teal bg-teal-wash" : "border-line-strong bg-paper hover:border-teal/60 hover:bg-white")}
            >
              <CloudUpload className="mb-3 size-6 text-ink-soft" />
              <p className="font-display text-[15px] font-semibold">Glissez les fichiers ici</p>
              <p className="mt-1 text-[13px] text-mute">ou <span className="font-semibold text-teal-deep">parcourez votre ordinateur</span> — PDF, DOCX, XLSX, PPTX, PNG, JPG</p>
              <input ref={inputRef} type="file" multiple accept={ACCEPT_ATTR} className="sr-only" onChange={(e) => e.target.files && (accept(e.target.files), (e.target.value = ""))} />
            </div>

            {items.length > 0 && (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {items.map((it) => (
                  <li key={it.key} className="flex items-center gap-3 px-3.5 py-2.5">
                    {it.kind ? <FileGlyph kind={it.kind} size={30} /> : <span className="flex size-[30px] items-center justify-center rounded-lg bg-berry-wash text-berry"><X className="size-4" /></span>}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{it.file.name}</p>
                      <p className={cx("text-[12px]", it.error ? "font-medium text-berry" : "text-mute")}>{it.error ?? formatBytes(it.file.size)}</p>
                    </div>
                    {step < 0 && <button onClick={() => setItems((p) => p.filter((x) => x.key !== it.key))} aria-label="Retirer" className="rounded p-1 text-mute hover:text-ink"><X className="size-3.5" /></button>}
                  </li>
                ))}
              </ul>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Visibilité">
                <div className="grid grid-cols-2 gap-2">
                  {([["shared", "Partagé avec le client"], ["internal", "Interne Alterinno"]] as const).map(([v, l]) => (
                    <button key={v} type="button" aria-pressed={visibility === v} onClick={() => setVisibility(v)} className={cx("rounded-lg border px-3 py-2 text-left text-[12.5px] font-semibold transition-colors", visibility === v ? "border-teal bg-teal-wash/60 text-ink" : "border-line text-ink-soft hover:border-line-strong")}>
                      {l}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Notification">
                <label className="flex h-[42px] cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 text-[13px]">
                  <input type="checkbox" checked={notify} disabled={visibility === "internal"} onChange={(e) => setNotify(e.target.checked)} className="size-4 accent-[#40bfc0]" />
                  Prévenir le client du nouveau document
                </label>
              </Field>
            </div>

            <AnimatePresence>
              {step >= 0 && (
                <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden rounded-xl border border-line bg-paper p-4">
                  {CHECKS.map((c, i) => (
                    <li key={c} className="flex items-center gap-2.5 text-[13px]">
                      {step > i ? <CheckCircle2 className="size-4 text-teal-deep" /> : step === i ? <Loader2 className="size-4 animate-spin text-ink-soft" /> : <span className="size-4 rounded-full border border-line-strong" />}
                      <span className={step > i ? "text-ink" : "text-mute"}>{c}</span>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>

            {done && (
              <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 rounded-lg bg-teal-wash px-3.5 py-2.5 text-[13px] font-semibold text-teal-deep">
                <CheckCircle2 className="size-4" /> {done.count} document(s) déposé(s) dans l&apos;espace {done.company}. Opération inscrite à l&apos;historique.
              </motion.p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[12px] text-mute">Démo : le fichier reste dans ce navigateur.</p>
              <Button variant="primary" onClick={submit} disabled={!valid.length || step >= 0} loading={step >= 0}>
                {wsId ? `Déposer chez ${ws?.company}` : "Déposer"}
              </Button>
            </div>
          </div>
        </Panel>

        <Panel title="Derniers dépôts Alterinno" bodyClassName="p-0">
          <ul className="divide-y divide-line">
            {recent.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-5 py-2.5">
                <FileGlyph kind={f.kind} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{f.name}</p>
                  <p className="truncate text-[12px] text-mute">{f.company} · {fmtRelative(f.createdAt)}</p>
                </div>
                {!f.sharedWithClient && <Badge tone="sun">Interne</Badge>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Missions                                                           */
/* ------------------------------------------------------------------ */

export function MissionsAdmin() {
  const list = useAllWorkspaces();
  const users = useStore((s) => s.users);
  const setActive = useStore((s) => s.setActiveWorkspace);
  const router = useRouter();
  const now = new Date().toISOString();
  return (
    <>
      <PageHeader title="Missions" description="Toutes les missions d'accompagnement en cours, leur étape, leur avancement et leurs prochaines échéances." />
      <div className="space-y-3">
        {list.map((w, i) => {
          const step = w.steps.find((s) => s.status === "current");
          const cons = users.filter((u) => u.role === "consultant" && u.workspaceIds?.includes(w.id));
          const open = w.actions.filter((a) => a.status !== "done");
          const late = open.filter((a) => a.dueDate < now).length;
          const next = w.steps.flatMap((s) => s.deadlines).filter((d) => d.date >= now).sort((a, b) => a.date.localeCompare(b.date))[0];
          return (
            <motion.article key={w.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3, ease: EASE }} className="rounded-xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-display text-[16px] font-semibold">{w.company}</p>
                  <p className="mt-0.5 text-[13px] text-mute">{w.mission}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { setActive(w.id); router.push("/admin/plan-action"); }}>Plan d&apos;action</Button>
                  <Button size="sm" onClick={() => { setActive(w.id); router.push("/admin/parcours"); }}>Suivi <ArrowRight className="size-3.5" /></Button>
                </div>
              </div>
              <div className="mt-4 grid gap-4 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-mute">Étape</p>
                  <p className="mt-1 font-display font-semibold uppercase tracking-[0.06em]">{step?.label ?? "—"}</p>
                  <div className="mt-2 flex items-center gap-2"><Progress value={w.missionProgress} /><span className="num text-mute">{w.missionProgress} %</span></div>
                </div>
                <div>
                  <p className="text-mute">Consultant(s)</p>
                  <p className="mt-1 font-semibold">{cons.map(fullName).join(", ") || "À attribuer"}</p>
                </div>
                <div>
                  <p className="text-mute">Actions ouvertes</p>
                  <p className="mt-1 font-semibold"><span className="num">{open.length}</span>{late > 0 && <span className="ml-2 text-berry">{late} en retard</span>}</p>
                </div>
                <div>
                  <p className="text-mute">Prochaine échéance</p>
                  <p className="mt-1 font-semibold">{next ? `${next.label} — ${fmtDate(next.date, { day: "numeric", month: "short" })}` : "—"}</p>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Rendez-vous (toutes entreprises)                                   */
/* ------------------------------------------------------------------ */

export function AllAppointments() {
  const list = useAllWorkspaces();
  const now = new Date().toISOString();
  const all = list.flatMap((w) => w.appointments.map((a) => ({ ...a, ws: w })));
  const upcoming = all.filter((a) => a.date >= now && a.status !== "annulé").sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Panel title={`Agenda Alterinno · ${upcoming.length} rendez-vous à venir`} className="mb-6" bodyClassName="p-0">
      <ul className="divide-y divide-line">
        {upcoming.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <CalendarDays className="size-4 text-mute" />
            <span className="num w-[170px] text-[12.5px] font-semibold first-letter:uppercase">{fmtDate(a.date, { weekday: "short", day: "numeric", month: "short" })} · {fmtTime(a.date)}</span>
            <span className="min-w-0 flex-1 truncate text-[13px]">{a.objective}</span>
            <Badge tone="neutral">{a.ws.company}</Badge>
            <span className="text-[12px] text-mute">{a.consultant}</span>
            {a.status === "demandé" && <Badge tone="sun">À confirmer</Badge>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/*  Notifications administrateur                                       */
/* ------------------------------------------------------------------ */

export function AdminNotifications() {
  const list = useAllWorkspaces();
  const audit = useStore((s) => s.audit);
  const users = useStore((s) => s.users);
  const [read, setRead] = useState<Set<string>>(new Set());
  const items = [
    ...list.flatMap((w) => w.contactRequests.filter((r) => r.status === "nouvelle").map((r) => ({ id: r.id, icon: Inbox, title: "Nouvelle demande de contact", detail: `${w.company} — ${r.subject}`, at: r.createdAt, href: "/admin/demandes" }))),
    ...audit.filter((a) => a.outcome === "refusé").map((a) => ({ id: a.id, icon: ShieldAlert, title: "Accès refusé", detail: `${a.actor} — ${a.target}`, at: a.at, href: "/admin/historique" })),
    ...audit.filter((a) => a.category === "document" && (a.actorRole === "client_admin" || a.actorRole === "client_member") && a.outcome === "autorisé").map((a) => ({ id: a.id, icon: FileText, title: "Document déposé par un client", detail: `${a.actor} — ${a.target}`, at: a.at, href: "/admin/documents" })),
    ...users.filter((u) => u.status === "invité").map((u) => ({ id: u.id, icon: Users, title: "Invitation non acceptée", detail: `${fullName(u)} — ${u.company}`, at: new Date(Date.now() - 2 * 864e5).toISOString(), href: "/admin/utilisateurs" })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageHeader title="Notifications" description="Ce qui demande l'attention de l'administration : demandes, dépôts clients, accès refusés, invitations en attente." actions={<Button onClick={() => setRead(new Set(items.map((i) => i.id)))}>Tout marquer comme lu</Button>} />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <ul className="divide-y divide-line">
          {items.map((n) => (
            <li key={n.id} className={cx("flex items-start gap-4 px-5 py-4", !read.has(n.id) && "bg-paper")}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line text-ink-soft"><n.icon className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <p className={cx("text-[13.5px]", read.has(n.id) ? "text-ink-soft" : "font-semibold")}>{n.title}</p>
                <p className="text-[12.5px] text-mute">{n.detail}</p>
                <div className="mt-1.5 flex gap-3 text-[12px]">
                  <span className="text-mute">{fmtRelative(n.at)}</span>
                  <Link href={n.href} className="font-semibold text-teal-deep hover:underline">Ouvrir</Link>
                  {!read.has(n.id) && <button className="font-semibold text-ink-soft hover:text-ink" onClick={() => setRead((s) => new Set(s).add(n.id))}>Marquer comme lue</button>}
                </div>
              </div>
              {!read.has(n.id) && <span className="mt-2 size-2 rounded-full bg-berry" />}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Historique des opérations                                          */
/* ------------------------------------------------------------------ */

export function AuditView() {
  const audit = useStore((s) => s.audit);
  const workspaces = useStore((s) => s.workspaces);
  const [q, setQ] = useState("");
  const [fWs, setFWs] = useState("all");
  const [fCat, setFCat] = useState("all");
  const [fOut, setFOut] = useState("all");
  const rows = audit.filter(
    (a) =>
      (fWs === "all" || a.workspaceId === fWs) &&
      (fCat === "all" || a.category === fCat) &&
      (fOut === "all" || a.outcome === fOut) &&
      (!q || `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q.toLowerCase())),
  );

  const exportCsv = () => {
    const head = ["date", "acteur", "role", "action", "cible", "entreprise", "resultat"];
    const lines = rows.map((a) => [a.at, a.actor, a.actorRole, a.action, a.target, a.workspaceId ? workspaces[a.workspaceId]?.company ?? "" : "", a.outcome].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"));
    const blob = new Blob(["﻿" + [head.join(";"), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "historique-operations-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        title="Historique des opérations"
        description="Journal des actions sensibles : connexions, dépôts, partages, invitations, changements de rôle et attributions. En production, ce journal est en ajout seul et ne peut pas être modifié."
        actions={<Button icon={<Download className="size-4" />} onClick={exportCsv}>Exporter (CSV)</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-[300px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Acteur, action, fichier…" aria-label="Rechercher dans l'historique" className="h-9 w-full rounded-md border border-line bg-white pl-8 text-[13px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        </div>
        <Select aria-label="Entreprise" value={fWs} onChange={(e) => setFWs(e.target.value)} className="!h-9 !w-[200px]">
          <option value="all">Toutes les entreprises</option>
          {Object.values(workspaces).map((w) => <option key={w.id} value={w.id}>{w.company}</option>)}
        </Select>
        <Select aria-label="Catégorie" value={fCat} onChange={(e) => setFCat(e.target.value)} className="!h-9 !w-[170px]">
          <option value="all">Toutes catégories</option>
          {["document", "partage", "utilisateur", "entreprise", "attribution", "connexion", "rendez-vous", "mission"].map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
        </Select>
        <Select aria-label="Résultat" value={fOut} onChange={(e) => setFOut(e.target.value)} className="!h-9 !w-[150px]">
          <option value="all">Tous résultats</option>
          <option value="autorisé">Autorisé</option>
          <option value="refusé">Refusé</option>
        </Select>
        <span className="num ml-auto text-[12.5px] text-mute">{rows.length} opération(s)</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <AuditList entries={rows} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Rôles et sécurité                                                  */
/* ------------------------------------------------------------------ */

const MATRIX: [string, keyof typeof CAN | null, Record<AppRole, boolean | string>][] = [
  ["Voir toutes les entreprises", null, { super_admin: true, consultant: "Attribuées", client_admin: "La sienne", client_member: "La sienne" }],
  ["Créer un espace client", "manageCompanies", { super_admin: true, consultant: false, client_admin: false, client_member: false }],
  ["Gérer les utilisateurs et les rôles", "manageUsers", { super_admin: true, consultant: false, client_admin: false, client_member: false }],
  ["Attribuer les consultants", "assignConsultants", { super_admin: true, consultant: false, client_admin: false, client_member: false }],
  ["Inviter des collègues", "inviteTeam", { super_admin: true, consultant: false, client_admin: "Son entreprise", client_member: false }],
  ["Déposer des documents", "uploadDocuments", { super_admin: "Toute entreprise", consultant: "Ses entreprises", client_admin: true, client_member: true }],
  ["Voir les documents internes", "manageVisibility", { super_admin: true, consultant: true, client_admin: false, client_member: false }],
  ["Partager / masquer un document", "manageVisibility", { super_admin: true, consultant: true, client_admin: false, client_member: false }],
  ["Modifier le parcours et les objectifs", "editJourney", { super_admin: true, consultant: true, client_admin: false, client_member: false }],
  ["Supprimer ses propres fichiers", "deleteOwnFiles", { super_admin: true, consultant: true, client_admin: true, client_member: false }],
  ["Consulter l'historique des opérations", "viewAudit", { super_admin: true, consultant: false, client_admin: false, client_member: false }],
];

export function SecurityAdmin() {
  const roles: AppRole[] = ["super_admin", "consultant", "client_admin", "client_member"];
  const layers = [
    ["Authentification", "Supabase Auth : lien magique, mot de passe, Google. Sessions en cookies httpOnly signés.", "Compte de démonstration"],
    ["Aiguillage par rôle", "Rôle lu côté serveur (tables profiles et company_members) puis redirection vers /admin, /consultant ou /espace. Chaque zone revérifie le rôle.", "Rôle stocké dans le navigateur"],
    ["Isolation des entreprises", "Row Level Security sur toutes les tables, via can_access_company(company_id). La base refuse elle-même les lignes d'une autre entreprise.", "Filtrage par lib/permissions.ts"],
    ["Fichiers", "Bucket privé documents/companies/{id}/…, politiques Storage indépendantes, liens signés de courte durée générés par le serveur.", "Fichiers en mémoire du navigateur"],
    ["Opérations d'administration", "Actions serveur protégées : vérification super_admin avant toute écriture, clé service_role uniquement côté serveur.", "Simulées"],
    ["Historique", "Table audit_log en ajout seul, alimentée par le serveur et des triggers. Aucune modification ni suppression possible.", "Journal local"],
  ];
  return (
    <>
      <PageHeader title="Rôles et sécurité" description="Une seule application, une seule adresse (espace.alterinno.fr) : chaque utilisateur est aiguillé vers son interface selon son rôle, et ne voit que ce que son rôle autorise." />
      <Panel title="Matrice des permissions" className="mb-6" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line">
                <th className="py-3 pl-5 font-display text-[11.5px] font-semibold uppercase tracking-[0.06em] text-mute">Capacité</th>
                {roles.map((r) => <th key={r} className="px-3 py-3 text-center"><Badge tone={roleTone(r)}>{ROLE_LABEL[r]}</Badge></th>)}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map(([label, , cells]) => (
                <tr key={label} className="border-b border-line/70 last:border-0">
                  <td className="py-2.5 pl-5 font-medium">{label}</td>
                  {roles.map((r) => (
                    <td key={r} className="px-3 py-2.5 text-center">
                      {cells[r] === true ? <Check className="mx-auto size-4 text-teal-deep" strokeWidth={2.6} /> : cells[r] === false ? <span className="text-line-strong">—</span> : <span className="text-[12px] font-semibold text-ink-soft">{cells[r]}</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Architecture de sécurité — démo et production" className="mb-6" bodyClassName="p-0">
        <ul className="divide-y divide-line">
          {layers.map(([t, prod, demo]) => (
            <li key={t} className="grid gap-2 px-5 py-3.5 md:grid-cols-[200px_minmax(0,1fr)_200px]">
              <p className="font-display text-[13.5px] font-semibold">{t}</p>
              <p className="text-[13px] text-ink-soft">{prod}</p>
              <p className="text-[12px] text-mute md:text-right"><Badge tone="sun">Démo</Badge> {demo}</p>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Tests d'isolation automatisés">
          <ul className="space-y-2.5 text-[13px]">
            {[
              "Un client de l'entreprise A n'accède à aucune donnée de l'entreprise B",
              "Un client ne voit jamais un document interne",
              "Un consultant ne voit que ses entreprises attribuées",
              "Un compte désactivé perd immédiatement tout accès",
              "Un membre client ne peut ni supprimer ni gérer l'équipe",
              "Chaque zone (/admin, /consultant, /espace) refuse les autres rôles",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-deep" /> {t}</li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] text-mute">Exécutés sur la couche de permissions de la démo (npm test). En production, les mêmes scénarios seront rejoués contre la base Supabase et ses politiques RLS.</p>
        </Panel>
        <Panel title="Infrastructure">
          <dl className="space-y-2.5 text-[13px]">
            {[
              ["Adresse unique", "espace.alterinno.fr"],
              ["Application", "Un projet Next.js, un déploiement Vercel"],
              ["Données", "Un projet Supabase (Postgres, Auth, Storage)"],
              ["Hébergement", "Région Paris recommandée (RGPD)"],
              ["Secrets", "Uniquement côté serveur, jamais dans le navigateur"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-mute">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}


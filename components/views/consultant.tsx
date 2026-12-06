"use client";

import { motion } from "framer-motion";
import { ArrowRight, Building2, CalendarDays, CheckCircle2, FolderTree, Inbox, MessageSquareReply, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge, Button, DemoNote, EASE, EmptyState, Field, Input, Modal, PageHeader, Panel, Progress, cx, toast } from "@/components/ui";
import { fmtDate, fmtDay, fmtRelative, fmtTime } from "@/lib/format";
import { useCurrentUser } from "@/lib/hooks";
import { canAccessWorkspace } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { Workspace } from "@/lib/types";

/** Espaces autorisés pour le consultant connecté (séparation logique des données). */
function useMyWorkspaces(): Workspace[] {
  const user = useCurrentUser();
  const all = useStore((s) => s.workspaces);
  return useMemo(() => (user ? Object.values(all).filter((w) => canAccessWorkspace(user, w.id)) : []), [all, user]);
}

function useOpenWorkspace() {
  const setActive = useStore((s) => s.setActiveWorkspace);
  const router = useRouter();
  return (id: string, to = "/consultant/dossiers") => {
    setActive(id);
    router.push(to);
  };
}

export function ConsultantOverview() {
  const user = useCurrentUser();
  const list = useMyWorkspaces();
  const openWs = useOpenWorkspace();
  const router = useRouter();
  if (!user) return null;
  const now = new Date().toISOString();
  const requests = list.flatMap((w) => w.contactRequests.filter((r) => r.status === "nouvelle").map((r) => ({ ...r, ws: w })));
  const upcoming = list.flatMap((w) => w.appointments.filter((a) => a.date >= now && a.status !== "annulé").map((a) => ({ ...a, ws: w }))).sort((a, b) => a.date.localeCompare(b.date));
  const activity = list.flatMap((w) => w.activity.map((a) => ({ ...a, ws: w }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const pendingActions = list.reduce((s, w) => s + w.actions.filter((a) => a.status !== "done").length, 0);

  const kpis = [
    { v: list.length, l: "espaces clients", icon: Building2 },
    { v: requests.length, l: "demandes à traiter", icon: Inbox, alert: requests.length > 0 },
    { v: upcoming.length, l: "rendez-vous à venir", icon: CalendarDays },
    { v: pendingActions, l: "actions ouvertes", icon: CheckCircle2 },
  ];

  return (
    <>
      <PageHeader
        title={`Bonjour ${user.firstName}.`}
        description="Pilotage des espaces clients Alterinno. Choisissez un client pour administrer ses dossiers, son parcours et ses rendez-vous."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => router.push("/consultant/clients?nouveau=1")}>Créer un espace client</Button>}
      />
      <section className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-white lg:grid-cols-4">
        {kpis.map((k, i) => (
          <div key={k.l} className={cx("px-5 py-5", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line lg:border-t-0", i === 2 && "lg:border-l")}>
            <div className="flex items-center justify-between">
              <span className="num text-[34px] font-semibold leading-none tracking-[-0.03em]">{k.v}</span>
              <k.icon className={cx("size-4", k.alert ? "text-berry" : "text-line-strong")} />
            </div>
            <p className="mt-2 font-display text-[13px] font-semibold">{k.l}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel title="Missions en cours" bodyClassName="p-0" action={<Link href="/consultant/clients" className="text-[12.5px] font-semibold text-teal-deep hover:underline">Tous les clients</Link>}>
            <ul className="divide-y divide-line">
              {list.map((w, i) => {
                const step = w.steps.find((s) => s.status === "current");
                return (
                  <motion.li key={w.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.3, ease: EASE }} className="grid items-center gap-4 px-5 py-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink font-display text-[12px] font-semibold text-white">{w.company.slice(0, 2).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14.5px] font-semibold">{w.company}</p>
                        <p className="truncate text-[12.5px] text-mute">{w.mission}</p>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 flex justify-between text-[12px]">
                        <span className="font-semibold uppercase tracking-[0.06em] text-ink-soft">{step?.label ?? "—"}</span>
                        <span className="num text-mute">{w.missionProgress} %</span>
                      </div>
                      <Progress value={w.missionProgress} />
                    </div>
                    <Button size="sm" onClick={() => openWs(w.id)}>Ouvrir l&apos;espace <ArrowRight className="size-3.5" /></Button>
                  </motion.li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Activité dans les espaces">
            <ul className="space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="flex items-start gap-3 text-[13px]">
                  <Badge tone="neutral" className="mt-px shrink-0">{a.ws.company}</Badge>
                  <p className="min-w-0 flex-1 text-ink-soft"><span className="font-semibold text-ink">{a.actor}</span> {a.verb} <span className="font-medium text-ink">{a.target}</span></p>
                  <span className="shrink-0 text-[11.5px] text-mute">{fmtRelative(a.at)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Demandes de contact" bodyClassName="p-0" action={<Link href="/consultant/demandes" className="text-[12.5px] font-semibold text-teal-deep hover:underline">Tout voir</Link>}>
            {requests.length === 0 ? <p className="px-5 py-6 text-[13px] text-mute">Aucune nouvelle demande.</p> : (
              <ul className="divide-y divide-line">
                {requests.map((r) => (
                  <li key={r.id} className="px-5 py-3">
                    <p className="text-[13px] font-semibold">{r.subject}</p>
                    <p className="text-[12px] text-mute">{r.ws.company} · {r.category} · {fmtRelative(r.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Prochains rendez-vous" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 5).map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-[13px] font-semibold">{a.objective}</p>
                  <p className="text-[12px] text-mute first-letter:uppercase">{fmtDay(a.date)} · {fmtTime(a.date)} · {a.ws.company}</p>
                  {a.status === "demandé" && <Badge tone="sun" className="mt-1">À confirmer</Badge>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function ClientsView() {
  const list = useMyWorkspaces();
  const users = useStore((s) => s.users);
  const create = useStore((s) => s.createWorkspace);
  const openWs = useOpenWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ company: "", sector: "", contactName: "", contactEmail: "", mission: "" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.get("nouveau")) {
      setOpen(true);
      router.replace("/consultant/clients", { scroll: false });
    }
  }, [params, router]);

  const submit = () => {
    if (!form.company.trim() || !form.contactName.trim() || !/^\S+@\S+\.\S+$/.test(form.contactEmail)) return setError("Entreprise, contact et e-mail valide sont requis.");
    const id = create({ company: form.company.trim(), sector: form.sector.trim() || "—", contactName: form.contactName.trim(), contactEmail: form.contactEmail.trim(), mission: form.mission.trim() || "Accompagnement Alterinno" });
    setOpen(false);
    setForm({ company: "", sector: "", contactName: "", contactEmail: "", mission: "" });
    setError(null);
    toast({ tone: "success", title: "Espace client créé", text: "7 répertoires standard initialisés. Simulation : aucune invitation n'est envoyée." });
    openWs(id, "/consultant/dossiers");
  };

  return (
    <>
      <PageHeader
        title="Clients"
        description="Chaque client dispose d'un espace isolé. Vous n'accédez qu'aux espaces qui vous sont attribués."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Créer un espace client</Button>}
      />
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        {list.length === 0 ? <EmptyState icon={<Users className="size-5" />} title="Aucun client" text="Créez un premier espace client." /> : (
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.06em] text-mute">
                <th className="py-2.5 pl-5 font-display font-semibold">Client</th>
                <th className="py-2.5 font-display font-semibold">Contact</th>
                <th className="py-2.5 font-display font-semibold">Documents</th>
                <th className="py-2.5 font-display font-semibold">Avancement</th>
                <th className="py-2.5 font-display font-semibold">Créé le</th>
                <th className="py-2.5 pr-5" />
              </tr>
            </thead>
            <tbody>
              {list.map((w) => {
                const contact = users.find((u) => u.workspaceId === w.id);
                return (
                  <tr key={w.id} className="border-b border-line/70 last:border-0 hover:bg-paper">
                    <td className="py-3.5 pl-5">
                      <p className="font-display text-[14px] font-semibold">{w.company}</p>
                      <p className="text-[12px] text-mute">{w.sector}</p>
                    </td>
                    <td className="py-3.5">
                      <span className="flex items-center gap-2">
                        <Avatar name={w.contactName} size={26} color={contact?.avatarColor ?? "ink"} />
                        <span>
                          <span className="block font-medium">{w.contactName}</span>
                          <span className="block text-[12px] text-mute">{contact?.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="num py-3.5 text-mute">{w.files.length} · {w.folders.length} dossiers</td>
                    <td className="py-3.5 pr-6"><div className="flex items-center gap-2"><Progress value={w.missionProgress} className="w-24" /> <span className="num text-[12px] text-mute">{w.missionProgress} %</span></div></td>
                    <td className="num py-3.5 text-mute">{fmtDate(w.createdAt)}</td>
                    <td className="py-3.5 pr-5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="ghost" icon={<FolderTree className="size-3.5" />} onClick={() => openWs(w.id, "/consultant/dossiers")}>Dossiers</Button>
                        <Button size="sm" onClick={() => openWs(w.id, "/consultant/parcours")}>Suivi</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <DemoNote className="mt-4">Séparation logique : chaque mutation cible un identifiant d&apos;espace et passe par un contrôle d&apos;accès (lib/permissions.ts). En production, ce contrôle sera fait côté serveur.</DemoNote>

      <Modal open={open} onClose={() => setOpen(false)} title="Créer un espace client" description="Un espace privé avec les 7 répertoires standard sera initialisé." width={560} footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button variant="primary" onClick={submit}>Créer l&apos;espace</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Entreprise" htmlFor="nc"><Input id="nc" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
          <Field label="Secteur" htmlFor="ns"><Input id="ns" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} placeholder="Ex. : industrie — 30 salariés" /></Field>
          <Field label="Nom du contact" htmlFor="nn"><Input id="nn" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></Field>
          <Field label="E-mail du contact" htmlFor="ne"><Input id="ne" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Mission" htmlFor="nm"><Input id="nm" value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} placeholder="Ex. : structuration de l'organisation" /></Field></div>
          {error && <p className="text-[13px] font-medium text-berry sm:col-span-2">{error}</p>}
        </div>
      </Modal>
    </>
  );
}

export function RequestsView() {
  const list = useMyWorkspaces();
  const setStatus = useStore((s) => s.setContactStatus);
  const openWs = useOpenWorkspace();
  const [filter, setFilter] = useState<"nouvelle" | "all">("nouvelle");
  const requests = list
    .flatMap((w) => w.contactRequests.map((r) => ({ ...r, ws: w })))
    .filter((r) => filter === "all" || r.status === "nouvelle")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader
        title="Demandes de contact"
        description="Les demandes envoyées depuis la page « Contacter Alterinno » de vos clients."
        actions={
          <div className="flex rounded-lg border border-line p-0.5">
            {(["nouvelle", "all"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={cx("rounded-md px-3 py-1 text-[12.5px] font-semibold", filter === f ? "bg-ink text-white" : "text-mute")}>{f === "all" ? "Toutes" : "À traiter"}</button>
            ))}
          </div>
        }
      />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {requests.length === 0 ? <EmptyState icon={<Inbox className="size-5" />} title="Rien à traiter" text="Toutes les demandes ont été traitées." /> : (
          <ul className="divide-y divide-line">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-[14.5px] font-semibold">{r.subject}</p>
                    <Badge tone={r.status === "nouvelle" ? "sun" : "teal"}>{r.status === "nouvelle" ? "Nouvelle" : "Traitée"}</Badge>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-mute">{r.ws.company} · {r.ws.contactName} · {r.category} · {fmtRelative(r.createdAt)}</p>
                  <p className="mt-2 max-w-[70ch] text-[13.5px] text-ink-soft">{r.message}</p>
                  {r.attachmentName && <p className="mt-1.5 text-[12px] font-semibold text-ink-soft">Pièce jointe : {r.attachmentName}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" icon={<MessageSquareReply className="size-3.5" />} onClick={() => openWs(r.ws.id, "/consultant/messagerie")}>Répondre</Button>
                  {r.status === "nouvelle" && <Button size="sm" variant="primary" onClick={() => { setStatus(r.ws.id, r.id, "traitée"); toast({ tone: "success", title: "Demande traitée" }); }}>Marquer traitée</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

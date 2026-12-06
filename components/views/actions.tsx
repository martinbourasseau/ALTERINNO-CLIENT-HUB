"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, Check, KanbanSquare, Plus, Rows3, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type DragEvent } from "react";
import { Avatar, Badge, Button, EASE, EmptyState, Field, Input, Modal, PageHeader, Segmented, Select, Textarea, cx, toast } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useWorkspace } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import type { ActionItem, ActionStatus, Priority, StepKey } from "@/lib/types";

export const STATUS: Record<ActionStatus, { label: string; tone: "neutral" | "sun" | "teal" | "ink" }> = {
  todo: { label: "À faire", tone: "neutral" },
  doing: { label: "En cours", tone: "sun" },
  review: { label: "À valider", tone: "ink" },
  done: { label: "Terminé", tone: "teal" },
};
const PRIO: Record<Priority, { label: string; cls: string }> = {
  haute: { label: "Haute", cls: "text-berry" },
  moyenne: { label: "Moyenne", cls: "text-sun-deep" },
  basse: { label: "Basse", cls: "text-mute" },
};
const STEPS: Record<StepKey, string> = { eclairer: "Éclairer", aligner: "Aligner", structurer: "Structurer", transformer: "Transformer", ancrer: "Ancrer" };

type Draft = Partial<ActionItem>;

export function ActionsView() {
  const { ws, user } = useWorkspace();
  const upsert = useStore((s) => s.upsertAction);
  const setStatus = useStore((s) => s.setActionStatus);
  const remove = useStore((s) => s.deleteAction);
  const log = useStore((s) => s.log);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState<ActionStatus | "all">("all");
  const [fPrio, setFPrio] = useState<Priority | "all">("all");
  const [fOwner, setFOwner] = useState("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dragOver, setDragOver] = useState<ActionStatus | null>(null);

  const owners = useMemo(() => [...new Set(ws?.actions.map((a) => a.owner) ?? [])].sort(), [ws]);
  const list = useMemo(() => {
    if (!ws) return [];
    const t = q.trim().toLowerCase();
    return ws.actions
      .filter((a) => (fStatus === "all" || a.status === fStatus) && (fPrio === "all" || a.priority === fPrio) && (fOwner === "all" || a.owner === fOwner) && (!t || a.title.toLowerCase().includes(t) || a.description.toLowerCase().includes(t)))
      .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || a.dueDate.localeCompare(b.dueDate));
  }, [ws, q, fStatus, fPrio, fOwner]);

  if (!ws || !user) return null;
  const actor = `${user.firstName} ${user.lastName}`;
  const now = new Date().toISOString();
  const done = ws.actions.filter((a) => a.status === "done").length;
  const late = ws.actions.filter((a) => a.status !== "done" && a.dueDate < now).length;

  const changeStatus = (a: ActionItem, s: ActionStatus) => {
    if (a.status === s) return;
    setStatus(ws.id, a.id, s);
    if (s === "done") log(ws.id, actor, "a terminé l'action", a.title);
    toast({ tone: "success", title: s === "done" ? "Action terminée" : `Statut : ${STATUS[s].label}`, text: a.title });
  };

  const save = () => {
    if (!draft?.title?.trim()) return;
    upsert(ws.id, {
      id: draft.id,
      title: draft.title.trim(),
      description: draft.description?.trim() ?? "",
      owner: draft.owner?.trim() || actor,
      dueDate: draft.dueDate ?? new Date(Date.now() + 7 * 864e5).toISOString(),
      priority: draft.priority ?? "moyenne",
      status: draft.status ?? "todo",
      stepKey: draft.stepKey,
    });
    toast({ tone: "success", title: draft.id ? "Action modifiée" : "Action créée", text: draft.title });
    setDraft(null);
  };

  const Due = ({ a }: { a: ActionItem }) => {
    const overdue = a.status !== "done" && a.dueDate < now;
    return (
      <span className={cx("num inline-flex items-center gap-1 text-[12px]", overdue ? "font-semibold text-berry" : "text-mute")}>
        <CalendarClock className="size-3.5" /> {fmtDate(a.dueDate, { day: "numeric", month: "short" })}
        {overdue && " · en retard"}
      </span>
    );
  };

  return (
    <>
      <PageHeader
        title="Plan d'action"
        description="Les actions décidées ensemble, qui les porte et pour quand."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setDraft({ status: "todo", priority: "moyenne", owner: actor })}>Nouvelle action</Button>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-mute">
        <span><span className="num font-semibold text-ink">{ws.actions.length}</span> actions</span>
        <span><span className="num font-semibold text-teal-deep">{done}</span> terminées</span>
        <span><span className={cx("num font-semibold", late ? "text-berry" : "text-ink")}>{late}</span> en retard</span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une action" aria-label="Rechercher une action" className="h-9 w-full rounded-md border border-line bg-white pl-8 text-[13px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15" />
        </div>
        <Select aria-label="Filtrer par statut" value={fStatus} onChange={(e) => setFStatus(e.target.value as ActionStatus | "all")} className="!h-9 !w-[150px]">
          <option value="all">Tous statuts</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Select aria-label="Filtrer par priorité" value={fPrio} onChange={(e) => setFPrio(e.target.value as Priority | "all")} className="!h-9 !w-[150px]">
          <option value="all">Toutes priorités</option>
          {Object.entries(PRIO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Select aria-label="Filtrer par responsable" value={fOwner} onChange={(e) => setFOwner(e.target.value)} className="!h-9 !w-[180px]">
          <option value="all">Tous responsables</option>
          {owners.map((o) => <option key={o} value={o}>{o}</option>)}
        </Select>
        <div className="ml-auto">
          <Segmented label="Vue" value={view} onChange={setView} options={[{ value: "table", label: "Tableau", icon: <Rows3 className="size-3.5" /> }, { value: "kanban", label: "Kanban", icon: <KanbanSquare className="size-3.5" /> }]} />
        </div>
      </div>

      {view === "table" ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          {list.length === 0 ? (
            <EmptyState icon={<Search className="size-5" />} title="Aucune action" text="Aucune action ne correspond à ces filtres." />
          ) : (
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[11.5px] uppercase tracking-[0.06em] text-mute">
                  <th className="w-10 py-2.5 pl-5" />
                  <th className="py-2.5 font-display font-semibold">Intitulé</th>
                  <th className="py-2.5 font-display font-semibold">Responsable</th>
                  <th className="py-2.5 font-display font-semibold">Échéance</th>
                  <th className="py-2.5 font-display font-semibold">Priorité</th>
                  <th className="py-2.5 pr-5 font-display font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {list.map((a) => (
                    <motion.tr key={a.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }} className="group border-b border-line/70 last:border-0 hover:bg-paper">
                      <td className="py-3 pl-5 align-top">
                        <button
                          onClick={() => changeStatus(a, a.status === "done" ? "todo" : "done")}
                          aria-label={a.status === "done" ? "Rouvrir l'action" : "Marquer comme terminé"}
                          className={cx("mt-0.5 flex size-[18px] items-center justify-center rounded-[5px] border transition-colors", a.status === "done" ? "border-teal bg-teal text-ink" : "border-line-strong hover:border-teal")}
                        >
                          {a.status === "done" && <Check className="size-3" strokeWidth={3} />}
                        </button>
                      </td>
                      <td className="max-w-[420px] py-3 pr-4">
                        <button onClick={() => setDraft(a)} className="text-left">
                          <span className={cx("block font-semibold", a.status === "done" ? "text-mute line-through" : "text-ink hover:underline")}>{a.title}</span>
                          <span className="line-clamp-1 text-[12.5px] text-mute">{a.description}</span>
                        </button>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="flex items-center gap-2"><Avatar name={a.owner} size={22} color={a.owner === "Claire Morel" ? "berry" : "teal"} /> <span className="truncate">{a.owner}</span></span>
                      </td>
                      <td className="py-3 pr-4"><Due a={a} /></td>
                      <td className={cx("py-3 pr-4 text-[12.5px] font-semibold", PRIO[a.priority].cls)}>{PRIO[a.priority].label}</td>
                      <td className="py-3 pr-5">
                        <select value={a.status} onChange={(e) => changeStatus(a, e.target.value as ActionStatus)} aria-label={`Statut de ${a.title}`} className="h-7 cursor-pointer rounded-md border border-transparent bg-transparent px-1 text-[12.5px] font-semibold text-ink-soft hover:border-line focus:border-teal focus:outline-none">
                          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                        </select>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(STATUS) as ActionStatus[]).map((s) => {
            const col = list.filter((a) => a.status === s);
            return (
              <section
                key={s}
                onDragOver={(e: DragEvent) => { e.preventDefault(); setDragOver(s); }}
                onDragLeave={() => setDragOver((c) => (c === s ? null : c))}
                onDrop={(e: DragEvent) => {
                  setDragOver(null);
                  const a = ws.actions.find((x) => x.id === e.dataTransfer.getData("text/action"));
                  if (a) changeStatus(a, s);
                }}
                className={cx("flex min-h-[320px] flex-col rounded-xl border bg-paper p-2.5 transition-colors", dragOver === s ? "border-teal bg-teal-wash/60" : "border-line")}
              >
                <header className="mb-2 flex items-center justify-between px-1.5 py-1">
                  <Badge tone={STATUS[s].tone} dot>{STATUS[s].label}</Badge>
                  <span className="num text-[12px] font-semibold text-mute">{col.length}</span>
                </header>
                <div className="flex flex-1 flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {col.map((a) => (
                      <motion.div key={a.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.22, ease: EASE }}>
                      <article
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/action", a.id)}
                        onClick={() => setDraft(a)}
                        className="cursor-grab rounded-lg border border-line bg-white p-3 transition-shadow hover:shadow-pop active:cursor-grabbing"
                      >
                        <p className={cx("text-[13px] font-semibold leading-snug", a.status === "done" && "text-mute line-through")}>{a.title}</p>
                        <p className="mt-1 line-clamp-2 text-[12px] text-mute">{a.description}</p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <Due a={a} />
                          <span className="flex items-center gap-1.5">
                            <span className={cx("text-[11px] font-semibold", PRIO[a.priority].cls)}>{PRIO[a.priority].label}</span>
                            <Avatar name={a.owner} size={20} color={a.owner === "Claire Morel" ? "berry" : "teal"} />
                          </span>
                        </div>
                      </article>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {col.length === 0 && <p className="mt-6 text-center text-[12px] text-mute">Glissez une action ici</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Modifier l'action" : "Nouvelle action"}
        width={560}
        footer={
          <>
            {draft?.id && (
              <Button variant="ghost" className="mr-auto !text-berry" icon={<Trash2 className="size-4" />} onClick={() => { remove(ws.id, draft.id!); toast({ tone: "info", title: "Action supprimée" }); setDraft(null); }}>
                Supprimer
              </Button>
            )}
            {draft?.id && draft.status !== "done" && (
              <Button onClick={() => { const a = ws.actions.find((x) => x.id === draft.id)!; changeStatus(a, "done"); setDraft(null); }} icon={<Check className="size-4" />}>
                Marquer comme terminé
              </Button>
            )}
            <Button variant="primary" onClick={save} disabled={!draft?.title?.trim()}>Enregistrer</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Intitulé" htmlFor="at"><Input id="at" value={draft?.title ?? ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></Field>
          <Field label="Description" htmlFor="ad"><Textarea id="ad" value={draft?.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="min-h-20" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Responsable" htmlFor="ao"><Input id="ao" list="owners" value={draft?.owner ?? ""} onChange={(e) => setDraft({ ...draft, owner: e.target.value })} /></Field>
            <datalist id="owners">{owners.map((o) => <option key={o} value={o} />)}</datalist>
            <Field label="Échéance" htmlFor="ae"><Input id="ae" type="date" value={(draft?.dueDate ?? "").slice(0, 10)} onChange={(e) => setDraft({ ...draft, dueDate: new Date(e.target.value + "T12:00:00").toISOString() })} /></Field>
            <Field label="Priorité" htmlFor="ap">
              <Select id="ap" value={draft?.priority ?? "moyenne"} onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })}>
                {Object.entries(PRIO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
            </Field>
            <Field label="Statut" htmlFor="as">
              <Select id="as" value={draft?.status ?? "todo"} onChange={(e) => setDraft({ ...draft, status: e.target.value as ActionStatus })}>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
            </Field>
            <Field label="Étape du parcours" htmlFor="ak">
              <Select id="ak" value={draft?.stepKey ?? ""} onChange={(e) => setDraft({ ...draft, stepKey: (e.target.value || undefined) as StepKey | undefined })}>
                <option value="">—</option>
                {Object.entries(STEPS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Modal>
    </>
  );
}

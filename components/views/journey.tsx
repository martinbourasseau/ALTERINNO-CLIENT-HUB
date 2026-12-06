"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarClock, Check, CheckCircle2, Circle, Pencil, Plus, Target } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FileGlyph } from "@/components/files/file-visuals";
import { Avatar, Badge, Button, EASE, EmptyState, Field, Input, Modal, PageHeader, Panel, Progress, Select, Textarea, cx, toast } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useBase, useVisibleFiles, useWorkspace } from "@/lib/hooks";
import { isStaff } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { Goal, StepKey } from "@/lib/types";

export function JourneyView() {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const base = useBase();
  const updateStep = useStore((s) => s.updateStep);
  const [sel, setSel] = useState<StepKey | null>(null);
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState(0);

  const current = ws?.steps.find((s) => s.status === "current") ?? ws?.steps[0];
  const key = sel ?? current?.key ?? "eclairer";
  const step = ws?.steps.find((s) => s.key === key);

  useEffect(() => {
    if (step) {
      setNote(step.consultantNote);
      setProgress(step.progress);
    }
  }, [step]);

  if (!ws || !user || !step) return null;
  const consultant = isStaff(user.role);
  const overall = Math.round(ws.steps.reduce((s, x) => s + x.progress, 0) / ws.steps.length);
  const stepFiles = step.fileIds.map((id) => files.find((f) => f.id === id)).filter(Boolean) as typeof files;
  const stepActions = ws.actions.filter((a) => a.stepKey === step.key);
  const idx = ws.steps.findIndex((s) => s.key === step.key);

  return (
    <>
      <PageHeader
        title={consultant ? "Suivi de mission" : "Mon parcours"}
        description={consultant ? `${ws.company} — ${ws.mission}` : "Les cinq étapes de votre accompagnement Alterinno, de la compréhension de votre situation à l'autonomie de vos équipes."}
        actions={
          <div className="flex items-center gap-3 rounded-lg border border-line px-3.5 py-2">
            <span className="text-[12px] text-mute">Avancement global</span>
            <span className="num text-[18px] font-semibold">{overall} %</span>
          </div>
        }
      />

      {/* Timeline */}
      <section className="mb-6 overflow-x-auto rounded-xl border border-line bg-white px-4 py-6 sm:px-8">
        <ol className="relative flex min-w-[640px] justify-between">
          <div className="absolute left-[10%] right-[10%] top-[19px] h-[2px] bg-line" aria-hidden />
          <motion.div
            className="absolute left-[10%] top-[19px] h-[2px] bg-teal"
            initial={{ width: 0 }}
            animate={{
              width: `${(() => {
                const ci = ws.steps.findIndex((s) => s.status === "current");
                if (ci < 0) return ws.steps.every((s) => s.status === "done") ? 80 : 0;
                return 80 * Math.min(1, (ci + ws.steps[ci].progress / 100) / 4);
              })()}%`,
            }}
            transition={{ duration: 1, ease: EASE }}
            aria-hidden
          />
          {ws.steps.map((s, i) => {
            const active = s.key === step.key;
            return (
              <li key={s.key} className="relative z-[1] flex w-1/5 flex-col items-center">
                <button
                  onClick={() => setSel(s.key)}
                  aria-current={active ? "step" : undefined}
                  className={cx(
                    "flex size-10 items-center justify-center rounded-full border-2 bg-white transition-[transform,box-shadow,border-color] duration-200 hover:scale-105",
                    s.status === "done" ? "border-teal bg-teal text-ink" : s.status === "current" ? "border-teal text-teal-deep" : "border-line-strong text-mute",
                    active && "shadow-[0_0_0_5px_rgb(64_191_192/0.18)]",
                  )}
                >
                  {s.status === "done" ? <Check className="size-4" strokeWidth={2.6} /> : <span className="num text-[14px] font-semibold">{i + 1}</span>}
                </button>
                <button onClick={() => setSel(s.key)} className="mt-3 text-center">
                  <span className={cx("block font-display text-[13px] font-semibold uppercase tracking-[0.08em]", active ? "text-ink" : "text-ink-soft")}>{s.label}</span>
                  <span className="num mt-0.5 block text-[11.5px] text-mute">{s.status === "done" ? "Terminée" : s.status === "current" ? `En cours · ${s.progress} %` : "À venir"}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <AnimatePresence mode="wait">
        <motion.div key={step.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease: EASE }} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            <Panel>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="num text-[12px] font-semibold text-mute">Étape {idx + 1} sur 5</p>
                  <h2 className="mt-1 font-display text-[28px] font-semibold uppercase tracking-[0.03em]">{step.label}</h2>
                </div>
                <Badge tone={step.status === "done" ? "teal" : step.status === "current" ? "sun" : "neutral"} dot>
                  {step.status === "done" ? "Terminée" : step.status === "current" ? "En cours" : "À venir"}
                </Badge>
              </div>
              <p className="mt-3 max-w-[68ch] text-[14.5px] leading-relaxed text-ink-soft">{step.description}</p>
              <div className="mt-5">
                <div className="mb-2 flex justify-between text-[12.5px]">
                  <span className="font-semibold text-ink-soft">Avancement</span>
                  <span className="num font-semibold">{consultant ? progress : step.progress} %</span>
                </div>
                <Progress value={consultant ? progress : step.progress} />
                {consultant && (
                  <input type="range" min={0} max={100} step={5} value={progress} onChange={(e) => setProgress(+e.target.value)} className="mt-3 w-full accent-[#40bfc0]" aria-label="Modifier l'avancement" />
                )}
              </div>
            </Panel>

            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="Objectifs de l'étape">
                <ul className="space-y-2.5">
                  {step.objectives.map((o, i) => {
                    const done = step.status === "done" || (step.status === "current" && i < Math.round((step.progress / 100) * step.objectives.length));
                    return (
                      <li key={o} className="flex items-start gap-2.5 text-[13.5px]">
                        {done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-teal-deep" /> : <Circle className="mt-0.5 size-4 shrink-0 text-line-strong" />}
                        <span className={done ? "text-ink" : "text-ink-soft"}>{o}</span>
                      </li>
                    );
                  })}
                </ul>
              </Panel>
              <Panel title="Prochaines échéances">
                {step.deadlines.length === 0 ? (
                  <p className="text-[13px] text-mute">Aucune échéance fixée.</p>
                ) : (
                  <ul className="space-y-3">
                    {step.deadlines.map((d) => (
                      <li key={d.label} className="flex items-start gap-3">
                        <CalendarClock className="mt-0.5 size-4 shrink-0 text-mute" />
                        <div>
                          <p className="text-[13.5px] font-semibold">{d.label}</p>
                          <p className="text-[12px] text-mute">{fmtDate(d.date, { weekday: "long", day: "numeric", month: "long" })}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>

            <Panel title="Documents associés" bodyClassName="p-0">
              {stepFiles.length === 0 ? (
                <p className="px-5 py-6 text-[13px] text-mute">Aucun document associé pour le moment.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {stepFiles.map((f) => (
                    <li key={f.id}>
                      <Link href={`${base}/dossiers?d=${f.folderId}&f=${f.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
                        <FileGlyph kind={f.kind} size={30} />
                        <span className="flex-1 truncate text-[13.5px] font-semibold">{f.name}</span>
                        <span className="text-[12px] text-mute">{fmtDate(f.updatedAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <div className="space-y-6">
            <Panel title="Commentaire du consultant">
              {consultant ? (
                <div className="space-y-3">
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} aria-label="Commentaire" />
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => {
                      updateStep(ws.id, step.key, { consultantNote: note, progress });
                      toast({ tone: "success", title: "Étape mise à jour", text: `${step.label} — visible par le client` });
                    }}
                  >
                    Enregistrer et partager
                  </Button>
                </div>
              ) : (
                <figure>
                  <blockquote className="text-[14px] leading-relaxed text-ink">{step.consultantNote}</blockquote>
                  <figcaption className="mt-4 flex items-center gap-2.5">
                    <Avatar name="Claire Morel" color="berry" size={30} />
                    <span className="text-[12.5px]">
                      <span className="block font-semibold">Claire Morel</span>
                      <span className="text-mute">Consultante Alterinno</span>
                    </span>
                  </figcaption>
                </figure>
              )}
            </Panel>
            <Panel title={`Actions liées · ${stepActions.length}`} action={<Link href={`${base}/plan-action`} className="text-[12.5px] font-semibold text-teal-deep hover:underline">Plan d&apos;action</Link>} bodyClassName="p-0">
              {stepActions.length === 0 ? (
                <p className="px-5 py-6 text-[13px] text-mute">Aucune action pour cette étape.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {stepActions.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 px-5 py-2.5">
                      {a.status === "done" ? <CheckCircle2 className="size-4 shrink-0 text-teal-deep" /> : <Circle className="size-4 shrink-0 text-line-strong" />}
                      <span className={cx("flex-1 truncate text-[13px]", a.status === "done" ? "text-mute line-through" : "font-medium")}>{a.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ------------------------------ Objectifs ------------------------------ */

const STEP_LABEL: Record<StepKey, string> = { eclairer: "Éclairer", aligner: "Aligner", structurer: "Structurer", transformer: "Transformer", ancrer: "Ancrer" };

export function GoalsView() {
  const { ws, user } = useWorkspace();
  const upsert = useStore((s) => s.upsertGoal);
  const [edit, setEdit] = useState<Partial<Goal> | null>(null);
  if (!ws || !user) return null;
  const consultant = isStaff(user.role);
  const reached = ws.goals.filter((g) => g.current >= 100).length;

  const save = () => {
    if (!edit?.title?.trim()) return;
    upsert(ws.id, {
      id: edit.id,
      title: edit.title.trim(),
      indicator: edit.indicator ?? "",
      target: edit.target ?? "",
      current: Math.max(0, Math.min(100, Number(edit.current ?? 0))),
      stepKey: (edit.stepKey ?? "structurer") as StepKey,
    });
    toast({ tone: "success", title: edit.id ? "Objectif mis à jour" : "Objectif ajouté" });
    setEdit(null);
  };

  return (
    <>
      <PageHeader
        title={consultant ? "Objectifs" : "Mes objectifs"}
        description="Ce que l'accompagnement doit changer concrètement, et comment on le mesure."
        actions={consultant && <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEdit({ current: 0, stepKey: "structurer" })}>Nouvel objectif</Button>}
      />
      <p className="mb-4 text-[13px] text-mute">
        <span className="num font-semibold text-ink">{reached}</span> objectif(s) atteint(s) sur <span className="num font-semibold text-ink">{ws.goals.length}</span>
      </p>
      {ws.goals.length === 0 ? (
        <Panel>
          <EmptyState icon={<Target className="size-5" />} title="Aucun objectif défini" text="Les objectifs seront fixés avec votre consultant lors de l'étape Aligner." />
        </Panel>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          {ws.goals.map((g, i) => (
            <motion.div key={g.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3, ease: EASE }} className="grid items-center gap-4 border-b border-line px-5 py-4 last:border-b-0 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px_auto]">
              <div className="min-w-0">
                <p className="font-display text-[15px] font-semibold">{g.title}</p>
                <p className="mt-0.5 text-[12.5px] text-mute">{g.indicator} · cible {g.target}</p>
              </div>
              <div className="flex items-center gap-3">
                <Progress value={g.current} tone={g.current >= 100 ? "teal" : "ink"} label={g.title} />
                <span className="num w-11 text-right text-[13px] font-semibold">{g.current} %</span>
              </div>
              <Badge tone="neutral" className="w-fit">{STEP_LABEL[g.stepKey]}</Badge>
              {consultant ? (
                <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => setEdit(g)}>Modifier</Button>
              ) : (
                <span className="hidden md:block" />
              )}
            </motion.div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Modifier l'objectif" : "Nouvel objectif"} footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Annuler</Button><Button variant="primary" onClick={save} disabled={!edit?.title?.trim()}>Enregistrer</Button></>}>
        <div className="space-y-4">
          <Field label="Intitulé" htmlFor="gt"><Input id="gt" value={edit?.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Indicateur" htmlFor="gi"><Input id="gi" value={edit?.indicator ?? ""} onChange={(e) => setEdit({ ...edit, indicator: e.target.value })} /></Field>
            <Field label="Cible" htmlFor="gc"><Input id="gc" value={edit?.target ?? ""} onChange={(e) => setEdit({ ...edit, target: e.target.value })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Atteinte (%)" htmlFor="gp"><Input id="gp" type="number" min={0} max={100} value={edit?.current ?? 0} onChange={(e) => setEdit({ ...edit, current: +e.target.value })} /></Field>
            <Field label="Étape" htmlFor="gs">
              <Select id="gs" value={edit?.stepKey ?? "structurer"} onChange={(e) => setEdit({ ...edit, stepKey: e.target.value as StepKey })}>
                {Object.entries(STEP_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Modal>
    </>
  );
}

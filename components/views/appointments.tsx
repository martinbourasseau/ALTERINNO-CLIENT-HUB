"use client";

import { motion } from "framer-motion";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin, Phone, Video } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, EASE, EmptyState, Field, IconButton, Input, Modal, PageHeader, Panel, Select, Textarea, cx, toast } from "@/components/ui";
import { fmtDate, fmtDay, fmtTime } from "@/lib/format";
import { useWorkspace } from "@/lib/hooks";
import { isStaff } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { Appointment } from "@/lib/types";

const TYPE_ICON = { Visioconférence: Video, "Sur site": MapPin, Téléphone: Phone } as const;
const MOTIFS = ["Point d'étape", "Préparation d'un comité", "Atelier de travail", "Question ponctuelle", "Autre"];

export function AppointmentsView() {
  const { ws, user } = useWorkspace();
  const add = useStore((s) => s.addAppointment);
  const setStatus = useStore((s) => s.setAppointmentStatus);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [open, setOpen] = useState(false);
  const [motif, setMotif] = useState(MOTIFS[0]);
  const [slots, setSlots] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<Appointment["type"]>("Visioconférence");
  const [msg, setMsg] = useState("");
  const [plan, setPlan] = useState({ date: "", time: "10:00", duration: 60 });

  const now = new Date().toISOString();
  const { upcoming, past } = useMemo(() => {
    const all = [...(ws?.appointments ?? [])];
    return {
      upcoming: all.filter((a) => a.date >= now && a.status !== "annulé").sort((a, b) => a.date.localeCompare(b.date)),
      past: all.filter((a) => a.date < now || a.status === "annulé").sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [ws, now]);

  // Créneaux proposés : 10 prochains jours ouvrés, matin / après-midi
  const days = useMemo(() => {
    const out: Date[] = [];
    const d = new Date();
    while (out.length < 10) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d));
    }
    return out;
  }, []);

  if (!ws || !user) return null;
  const consultant = isStaff(user.role);

  const submit = () => {
    if (!consultant && slots.size === 0) return;
    if (consultant && !plan.date) return;
    const first = consultant
      ? new Date(`${plan.date}T${plan.time}:00`)
      : (() => {
          const [iso, half] = [...slots].sort()[0].split("|");
          const d = new Date(iso);
          d.setHours(half === "am" ? 10 : 14, 0, 0, 0);
          return d;
        })();
    add(ws.id, {
      date: first.toISOString(),
      durationMin: consultant ? plan.duration : 60,
      type: mode,
      consultant: "Claire Morel",
      objective: motif,
      status: consultant ? "confirmé" : "demandé",
      notes: consultant ? msg || undefined : `Disponibilités : ${[...slots].sort().map((s) => { const [iso, h] = s.split("|"); return `${fmtDate(iso, { weekday: "short", day: "numeric", month: "short" })} ${h === "am" ? "matin" : "après-midi"}`; }).join(", ")}${msg ? ` — ${msg}` : ""}`,
    });
    setOpen(false);
    setSlots(new Set());
    setMsg("");
    toast({ tone: "success", title: consultant ? "Rendez-vous planifié" : "Demande de rendez-vous enregistrée", text: consultant ? `Visible dans l'espace ${ws.company}.` : "Simulation : Alterinno n'est pas réellement notifié." });
  };

  // Calendrier
  const first = new Date(month);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, i) => i - startOffset + 1);
  const byDay = new Map<number, Appointment[]>();
  ws.appointments.forEach((a) => {
    const d = new Date(a.date);
    if (d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()) byDay.set(d.getDate(), [...(byDay.get(d.getDate()) ?? []), a]);
  });
  const today = new Date();

  const Card = ({ a, compact }: { a: Appointment; compact?: boolean }) => {
    const Icon = TYPE_ICON[a.type];
    const d = new Date(a.date);
    return (
      <li className={cx("flex gap-4", compact ? "py-3" : "py-4")}>
        <div className="flex w-[56px] shrink-0 flex-col items-center rounded-lg border border-line bg-white py-1.5">
          <span className="text-[10.5px] font-semibold uppercase text-berry">{d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span>
          <span className="num text-[22px] font-semibold leading-none">{d.getDate()}</span>
          <span className="text-[10.5px] text-mute">{d.toLocaleDateString("fr-FR", { weekday: "short" })}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-[14.5px] font-semibold">{a.objective}</p>
            <Badge tone={a.status === "confirmé" ? "teal" : a.status === "demandé" ? "sun" : a.status === "annulé" ? "berry" : "neutral"}>{a.status === "passé" ? "Passé" : a.status[0].toUpperCase() + a.status.slice(1)}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-mute">
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {fmtTime(a.date)} · {a.durationMin >= 60 ? `${Math.floor(a.durationMin / 60)} h${a.durationMin % 60 ? ` ${a.durationMin % 60}` : ""}` : `${a.durationMin} min`}</span>
            <span className="inline-flex items-center gap-1"><Icon className="size-3.5" /> {a.type}</span>
            <span>avec {a.consultant}</span>
          </p>
          {a.notes && <p className="mt-1.5 text-[12.5px] text-ink-soft">{a.notes}</p>}
          {consultant && a.status === "demandé" && (
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="primary" onClick={() => { setStatus(ws.id, a.id, "confirmé"); toast({ tone: "success", title: "Rendez-vous confirmé" }); }}>Confirmer</Button>
              <Button size="sm" variant="ghost" onClick={() => setStatus(ws.id, a.id, "annulé")}>Refuser</Button>
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        title={consultant ? "Rendez-vous" : "Mes rendez-vous"}
        description={consultant ? `Planning des rencontres avec ${ws.company}.` : "Vos rencontres avec Alterinno : à venir et historique."}
        actions={<Button variant="primary" icon={<CalendarPlus className="size-4" />} onClick={() => setOpen(true)}>{consultant ? "Planifier un rendez-vous" : "Demander un rendez-vous"}</Button>}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          <Panel title={`À venir · ${upcoming.length}`} bodyClassName="px-5">
            {upcoming.length === 0 ? (
              <EmptyState icon={<CalendarPlus className="size-5" />} title="Aucun rendez-vous à venir" text="Demandez un créneau à votre consultant, il vous proposera une date." />
            ) : (
              <ul className="divide-y divide-line">{upcoming.map((a) => <Card key={a.id} a={a} />)}</ul>
            )}
          </Panel>
          <Panel title="Historique" bodyClassName="px-5">
            <ul className="divide-y divide-line">{past.map((a) => <Card key={a.id} a={a} compact />)}</ul>
          </Panel>
        </div>

        <Panel
          title={<span className="font-display text-[14.5px] font-semibold first-letter:uppercase">{month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>}
          action={
            <div className="flex">
              <IconButton label="Mois précédent" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="size-4" /></IconButton>
              <IconButton label="Mois suivant" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="size-4" /></IconButton>
            </div>
          }
          className="h-fit"
        >
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-mute">
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <span key={i} className="py-1">{d}</span>)}
          </div>
          <motion.div key={month.toISOString()} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25, ease: EASE }} className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              const valid = day >= 1 && day <= daysInMonth;
              const items = valid ? byDay.get(day) ?? [] : [];
              const isToday = valid && today.getDate() === day && today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear();
              return (
                <div key={i} title={items.map((a) => `${fmtTime(a.date)} — ${a.objective}`).join("\n")} className={cx("relative flex aspect-square flex-col items-center justify-center rounded-lg text-[13px]", !valid && "invisible", isToday && "bg-ink font-semibold text-white", items.length && !isToday && "bg-teal-wash font-semibold text-teal-deep")}>
                  <span className="num">{valid ? day : ""}</span>
                  {items.length > 0 && <span className={cx("absolute bottom-1.5 size-1 rounded-full", isToday ? "bg-teal" : "bg-teal-deep")} />}
                </div>
              );
            })}
          </motion.div>
          <p className="mt-4 border-t border-line pt-3 text-[12px] text-mute">Les jours colorés comportent un rendez-vous. Survolez-les pour le détail.</p>
        </Panel>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={consultant ? "Planifier un rendez-vous" : "Demander un rendez-vous"}
        description={consultant ? undefined : "Indiquez vos disponibilités, votre consultant vous confirmera un créneau."}
        width={600}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Annuler</Button><Button variant="primary" onClick={submit} disabled={consultant ? !plan.date : slots.size === 0}>{consultant ? "Planifier" : "Envoyer la demande"}</Button></>}
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Motif" htmlFor="rm">
              <Select id="rm" value={motif} onChange={(e) => setMotif(e.target.value)}>{MOTIFS.map((m) => <option key={m}>{m}</option>)}</Select>
            </Field>
            <Field label="Format" htmlFor="rf">
              <Select id="rf" value={mode} onChange={(e) => setMode(e.target.value as Appointment["type"])}>
                {Object.keys(TYPE_ICON).map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
          </div>
          {consultant ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" htmlFor="pd"><Input id="pd" type="date" value={plan.date} onChange={(e) => setPlan({ ...plan, date: e.target.value })} /></Field>
              <Field label="Heure" htmlFor="pt"><Input id="pt" type="time" value={plan.time} onChange={(e) => setPlan({ ...plan, time: e.target.value })} /></Field>
              <Field label="Durée (min)" htmlFor="pu"><Input id="pu" type="number" min={15} step={15} value={plan.duration} onChange={(e) => setPlan({ ...plan, duration: +e.target.value })} /></Field>
            </div>
          ) : (
            <Field label="Disponibilités souhaitées" hint={`${slots.size} créneau(x) sélectionné(s)`}>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {days.map((d) => (
                  <div key={d.toISOString()} className="rounded-lg border border-line p-1.5">
                    <p className="mb-1 text-center text-[11.5px] font-semibold first-letter:uppercase">{d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}</p>
                    <div className="grid grid-cols-2 gap-1">
                      {(["am", "pm"] as const).map((h) => {
                        const k = `${d.toISOString()}|${h}`;
                        const on = slots.has(k);
                        return (
                          <button
                            key={h}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setSlots((s) => { const n = new Set(s); if (on) n.delete(k); else n.add(k); return n; })}
                            className={cx("rounded-md py-1 text-[11px] font-semibold transition-colors", on ? "bg-teal text-ink" : "bg-mist text-mute hover:text-ink")}
                          >
                            {h === "am" ? "Matin" : "A-midi"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Field>
          )}
          <Field label={consultant ? "Note pour le client (facultative)" : "Message (facultatif)"} htmlFor="rmsg">
            <Textarea id="rmsg" value={msg} onChange={(e) => setMsg(e.target.value)} className="min-h-20" />
          </Field>
          {!consultant && upcoming[0] && <p className="text-[12px] text-mute">Prochain rendez-vous déjà prévu : {fmtDay(upcoming[0].date)} à {fmtTime(upcoming[0].date)}.</p>}
        </div>
      </Modal>
    </>
  );
}

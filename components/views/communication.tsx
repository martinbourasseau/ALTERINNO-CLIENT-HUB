"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell, CalendarDays, CheckCircle2, FileText, KanbanSquare, MessageSquare, Paperclip, Phone, ScrollText, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Badge, Button, DemoNote, EASE, EmptyState, Field, Input, PageHeader, Panel, Segmented, Select, Textarea, cx, toast } from "@/components/ui";
import { ACCEPT_ATTR, validateFile } from "@/lib/files";
import { fmtDate, fmtRelative } from "@/lib/format";
import { useWorkspace } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import type { Notification } from "@/lib/types";

export const CONTACT_CATEGORIES = [
  "Question sur mon accompagnement",
  "Document à transmettre",
  "Demande de rendez-vous",
  "Question administrative",
  "Autre demande",
];

export function ContactView() {
  const { ws, user } = useWorkspace();
  const add = useStore((s) => s.addContactRequest);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState(CONTACT_CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<null | { subject: string; category: string }>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!ws || !user) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (subject.trim().length < 3) err.subject = "Précisez l'objet de votre demande.";
    if (message.trim().length < 10) err.message = "Votre message doit contenir au moins 10 caractères.";
    setErrors(err);
    if (Object.keys(err).length) return;
    setSending(true);
    setTimeout(() => {
      add(ws.id, { subject: subject.trim(), category, message: message.trim(), attachmentName: file ?? undefined });
      setSent({ subject: subject.trim(), category });
      setSending(false);
      setSubject("");
      setMessage("");
      setFile(null);
    }, 900);
  };

  return (
    <>
      <PageHeader title="Besoin d'échanger avec Alterinno ?" description="Une question, un document à transmettre, un rendez-vous à caler : décrivez votre demande, l'équipe vous répond dans votre messagerie." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex flex-col items-center px-4 py-12 text-center">
                <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.05 }} className="mb-4 flex size-14 items-center justify-center rounded-full bg-teal-wash text-teal-deep">
                  <CheckCircle2 className="size-7" />
                </motion.span>
                <h2 className="font-display text-[20px] font-semibold">Demande enregistrée</h2>
                <p className="mt-2 max-w-[46ch] text-[14px] text-mute">
                  « {sent.subject} » ({sent.category.toLowerCase()}) a été ajoutée à vos demandes. Dans cette démonstration, aucun message n&apos;est réellement envoyé à Alterinno.
                </p>
                <Button className="mt-6" onClick={() => setSent(null)}>Nouvelle demande</Button>
              </motion.div>
            ) : (
              <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={submit} className="space-y-5" noValidate>
                <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
                  <Field label="Objet de la demande" htmlFor="cs" error={errors.subject}>
                    <Input id="cs" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ex. : question sur le prochain comité" aria-invalid={!!errors.subject} />
                  </Field>
                  <Field label="Catégorie" htmlFor="cc">
                    <Select id="cc" value={category} onChange={(e) => setCategory(e.target.value)}>
                      {CONTACT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="Message" htmlFor="cm" error={errors.message}>
                  <Textarea id="cm" value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-40" placeholder="Décrivez votre demande…" aria-invalid={!!errors.message} />
                </Field>
                <Field label="Pièce jointe (facultative)" hint="PDF, DOCX, XLSX, PPTX, PNG ou JPG — 50 Mo maximum.">
                  {file ? (
                    <span className="inline-flex items-center gap-2 rounded-md border border-line bg-paper px-3 py-2 text-[13px] font-semibold">
                      <Paperclip className="size-4 text-mute" /> {file}
                      <button type="button" onClick={() => setFile(null)} aria-label="Retirer la pièce jointe" className="text-mute hover:text-ink"><X className="size-3.5" /></button>
                    </span>
                  ) : (
                    <Button type="button" icon={<Paperclip className="size-4" />} onClick={() => fileRef.current?.click()}>Joindre un fichier</Button>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPT_ATTR}
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      const v = validateFile(f, Infinity);
                      if (!v.ok) return toast({ tone: "error", title: "Fichier refusé", text: v.reason });
                      setFile(f.name);
                    }}
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                  <p className="text-[12px] text-mute">Envoi simulé dans ce prototype.</p>
                  <Button type="submit" variant="primary" size="lg" loading={sending}>Envoyer la demande</Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </Panel>

        <div className="space-y-6">
          <Panel title="Vos interlocuteurs">
            <ul className="space-y-4 text-[13px]">
              <li>
                <p className="font-semibold">Claire Morel</p>
                <p className="text-mute">Consultante référente</p>
              </li>
              <li>
                <p className="font-semibold">Thomas Petit</p>
                <p className="text-mute">Formateur — parcours managers</p>
              </li>
              <li className="flex items-center gap-2 border-t border-line pt-4 text-mute">
                <Phone className="size-4" /> Les coordonnées directes seront affichées dans la version de production.
              </li>
            </ul>
          </Panel>
          <Panel title="Mes demandes" bodyClassName="p-0">
            {ws.contactRequests.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-mute">Aucune demande pour le moment.</p>
            ) : (
              <ul className="divide-y divide-line">
                {ws.contactRequests.map((r) => (
                  <li key={r.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-semibold">{r.subject}</p>
                      <Badge tone={r.status === "traitée" ? "teal" : "sun"}>{r.status === "traitée" ? "Traitée" : "Nouvelle"}</Badge>
                    </div>
                    <p className="mt-0.5 text-[12px] text-mute">{r.category} · {fmtDate(r.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

const NOTIF_ICON: Record<Notification["kind"], typeof Bell> = {
  document: FileText,
  "compte-rendu": ScrollText,
  "rendez-vous": CalendarDays,
  action: KanbanSquare,
  message: MessageSquare,
};

export function NotificationsView() {
  const { ws } = useWorkspace();
  const markRead = useStore((s) => s.markNotificationRead);
  const markAll = useStore((s) => s.markAllNotificationsRead);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  if (!ws) return null;
  const list = [...ws.notifications].filter((n) => filter === "all" || !n.read).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = ws.notifications.filter((n) => !n.read).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Tout ce qui s'est passé dans votre espace : nouveaux documents, comptes rendus, rendez-vous, actions et messages."
        actions={
          <>
            <Segmented label="Filtre" value={filter} onChange={setFilter} options={[{ value: "all", label: "Toutes" }, { value: "unread", label: `Non lues · ${unread}` }]} />
            <Button onClick={() => markAll(ws.id)} disabled={!unread}>Tout marquer comme lu</Button>
          </>
        }
      />
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {list.length === 0 ? (
          <EmptyState icon={<Bell className="size-5" />} title="Vous êtes à jour" text="Aucune notification non lue." />
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {list.map((n) => {
                const Icon = NOTIF_ICON[n.kind];
                return (
                  <motion.li key={n.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: EASE }} className={cx("flex items-start gap-4 border-b border-line px-5 py-4 last:border-b-0", !n.read && "bg-paper")}>
                    <span className={cx("flex size-9 shrink-0 items-center justify-center rounded-lg border", n.read ? "border-line text-mute" : "border-teal/30 bg-teal-wash text-teal-deep")}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cx("text-[13.5px]", n.read ? "text-ink-soft" : "font-semibold text-ink")}>{n.title}</p>
                      <p className="text-[12.5px] text-mute">{n.detail}</p>
                      <div className="mt-2 flex items-center gap-3 text-[12px]">
                        <span className="text-mute">{fmtRelative(n.createdAt)}</span>
                        {n.href && <Link href={n.href} onClick={() => markRead(ws.id, n.id)} className="font-semibold text-teal-deep hover:underline">Ouvrir</Link>}
                        <button onClick={() => markRead(ws.id, n.id, !n.read)} className="font-semibold text-ink-soft hover:text-ink">
                          {n.read ? "Marquer comme non lue" : "Marquer comme lue"}
                        </button>
                      </div>
                    </div>
                    {!n.read && <span className="mt-2 size-2 rounded-full bg-berry" aria-label="Non lue" />}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
      <DemoNote className="mt-4">Les notifications par e-mail sont configurables dans Paramètres ; dans la démo, aucun e-mail n&apos;est envoyé.</DemoNote>
    </>
  );
}


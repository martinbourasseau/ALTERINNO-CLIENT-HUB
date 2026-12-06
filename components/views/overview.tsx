"use client";

import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, CalendarDays, FolderOpen, MessageSquare, Upload, Video, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FileGlyph } from "@/components/files/file-visuals";
import { UploadPanel } from "@/components/files/upload";
import { LogoMark } from "@/components/logo";
import { Avatar, EASE, Modal, Panel, Progress, cx } from "@/components/ui";
import { formatBytes } from "@/lib/files";
import { fmtDate, fmtDay, fmtRelative, fmtTime } from "@/lib/format";
import { useBase, useStorage, useVisibleFiles, useWorkspace } from "@/lib/hooks";

const fade = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: EASE, delay: 0.04 * i } });

export function ClientOverview() {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const storage = useStorage();
  const base = useBase();
  const [upload, setUpload] = useState(false);

  const data = useMemo(() => {
    if (!ws) return null;
    const upcoming = ws.appointments.filter((a) => a.status !== "passé" && a.status !== "annulé" && a.date > new Date().toISOString()).sort((a, b) => a.date.localeCompare(b.date));
    const unread = ws.conversations.reduce((s, c) => s + c.unread, 0);
    const recentOpened = files.filter((f) => f.lastOpenedAt).sort((a, b) => b.lastOpenedAt!.localeCompare(a.lastOpenedAt!)).slice(0, 5);
    const latest = [...files].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    const lastMessages = ws.conversations
      .map((c) => ({ c, m: c.messages[c.messages.length - 1] }))
      .sort((a, b) => b.m.sentAt.localeCompare(a.m.sentAt))
      .slice(0, 3);
    const current = ws.steps.find((s) => s.status === "current");
    return { upcoming, unread, recentOpened, latest, lastMessages, current };
  }, [ws, files]);

  if (!ws || !user || !data) return null;
  const pct = (storage.used / storage.quota) * 100;
  const next = data.upcoming[0];

  const indicators = [
    { value: ws.folders.length, label: "dossiers", sub: "7 répertoires principaux", href: `${base}/dossiers` },
    { value: files.length, label: "documents", sub: `${files.filter((f) => f.ownerRole === "client").length} déposés par vous`, href: `${base}/documents` },
    { value: data.unread, label: data.unread > 1 ? "messages non lus" : "message non lu", sub: data.unread ? "Réponse attendue" : "Vous êtes à jour", href: `${base}/messagerie`, alert: data.unread > 0 },
    { value: data.upcoming.length, label: data.upcoming.length > 1 ? "prochains rendez-vous" : "prochain rendez-vous", sub: next ? `${fmtDate(next.date, { weekday: "short", day: "numeric", month: "short" })} à ${fmtTime(next.date)}` : "Aucun prévu", href: `${base}/rendez-vous` },
  ];

  const quick = [
    { label: "Ouvrir mes dossiers", text: "Parcourir l'arborescence", icon: FolderOpen, href: `${base}/dossiers` },
    { label: "Déposer un document", text: "PDF, Office, images", icon: Upload, onClick: () => setUpload(true) },
    { label: "Consulter mes rendez-vous", text: "Agenda et historique", icon: CalendarDays, href: `${base}/rendez-vous` },
    { label: "Contacter mon consultant", text: data.lastMessages[0]?.c.consultant ?? "Claire Morel", icon: MessageSquare, href: `${base}/messagerie` },
  ];

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <motion.section {...fade(0)} className="relative overflow-hidden rounded-2xl border border-line bg-paper px-6 py-7 sm:px-8">
        <LogoMark size={300} className="pointer-events-none absolute -bottom-20 -right-12 opacity-[0.05]" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">Bonjour {user.firstName}.</h1>
            <p className="mt-2.5 text-[15px] text-mute">Bienvenue dans votre espace de travail Alterinno.</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-teal/30 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-teal-deep">
              <span className="pulse-dot size-2 rounded-full bg-teal text-teal" />
              Votre espace est opérationnel.
            </p>
          </div>
          {data.current && (
            <Link href={`${base}/parcours`} className="group w-full max-w-[340px] rounded-xl border border-line bg-white p-4 transition-shadow hover:shadow-pop">
              <div className="flex items-baseline justify-between">
                <p className="text-[12px] font-semibold text-mute">Étape en cours</p>
                <p className="num text-[12px] text-mute">{data.current.progress} %</p>
              </div>
              <p className="mt-1 font-display text-[17px] font-semibold uppercase tracking-[0.04em] text-ink">{data.current.label}</p>
              <Progress value={data.current.progress} className="mt-3" label="Avancement de l'étape" />
              <p className="mt-2.5 flex items-center gap-1 text-[12.5px] font-semibold text-teal-deep">
                Voir mon parcours <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </p>
            </Link>
          )}
        </div>
      </motion.section>

      {/* Indicateurs */}
      <motion.section {...fade(1)} className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-white lg:grid-cols-4" aria-label="Indicateurs">
        {indicators.map((k, i) => (
          <Link key={k.label} href={k.href} className={cx("group relative px-5 py-5 transition-colors hover:bg-paper", i % 2 === 1 && "border-l border-line", i >= 2 && "border-t border-line lg:border-t-0", i === 2 && "lg:border-l")}>
            <div className="flex items-start justify-between">
              <span className="num text-[38px] font-semibold leading-none tracking-[-0.03em] text-ink">{k.value}</span>
              {k.alert && <span className="mt-1 size-2 rounded-full bg-berry" aria-hidden />}
            </div>
            <p className="mt-2 font-display text-[13.5px] font-semibold text-ink">{k.label}</p>
            <p className="mt-0.5 truncate text-[12px] text-mute">{k.sub}</p>
            <ArrowUpRight className="absolute right-4 top-4 size-4 text-line-strong opacity-0 transition group-hover:opacity-100" />
          </Link>
        ))}
      </motion.section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Accès rapides */}
          <motion.div {...fade(2)}>
            <h2 className="mb-3 font-display text-[14.5px] font-semibold">Accès rapides</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {quick.map((q) => {
                const inner = (
                  <>
                    <span className="flex size-10 items-center justify-center rounded-lg border border-line bg-paper text-ink-soft transition-colors group-hover:border-teal/40 group-hover:bg-teal-wash group-hover:text-teal-deep">
                      <q.icon className="size-[18px]" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold text-ink">{q.label}</span>
                      <span className="block truncate text-[12px] text-mute">{q.text}</span>
                    </span>
                    <ArrowRight className="size-4 text-line-strong transition-[transform,color] group-hover:translate-x-0.5 group-hover:text-ink" />
                  </>
                );
                const cls = "group flex items-center gap-3.5 rounded-xl border border-line bg-white p-3 text-left transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop";
                return q.href ? (
                  <Link key={q.label} href={q.href} className={cls}>{inner}</Link>
                ) : (
                  <button key={q.label} onClick={q.onClick} className={cls}>{inner}</button>
                );
              })}
            </div>
          </motion.div>

          {/* Derniers fichiers consultés */}
          <motion.div {...fade(3)}>
            <Panel title="Derniers fichiers consultés" action={<Link href={`${base}/documents`} className="text-[12.5px] font-semibold text-teal-deep hover:underline">Tous les documents</Link>} bodyClassName="p-0">
              <ul className="divide-y divide-line">
                {(data.recentOpened.length ? data.recentOpened : data.latest).map((f) => (
                  <li key={f.id}>
                    <Link href={`${base}/dossiers?d=${f.folderId}&f=${f.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper">
                      <FileGlyph kind={f.kind} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-ink">{f.name}</p>
                        <p className="truncate text-[12px] text-mute">{ws.folders.find((d) => d.id === f.folderId)?.name}</p>
                      </div>
                      <span className="hidden text-[12px] text-mute sm:block">{fmtRelative(f.lastOpenedAt ?? f.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </motion.div>
        </div>

        <div className="space-y-6">
          {/* Stockage */}
          <motion.div {...fade(2)}>
            <Panel title="Mon espace de stockage">
              <div className="flex items-baseline justify-between">
                <span className="num text-[28px] font-semibold tracking-[-0.02em]">{formatBytes(storage.used)}</span>
                <span className="num text-[13px] text-mute">sur {formatBytes(storage.quota, 0)}</span>
              </div>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-mist" role="img" aria-label={`${pct.toFixed(0)} % utilisés`}>
                {[
                  { v: storage.docs, c: "bg-ink" },
                  { v: storage.images, c: "bg-sun" },
                  { v: storage.archive, c: "bg-teal" },
                ].map((s, i) => (
                  <motion.div key={i} className={s.c} initial={{ width: 0 }} animate={{ width: `${(s.v / storage.quota) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.08 }} />
                ))}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-y-2.5 text-[12.5px]">
                <dt className="text-mute">Capacité totale</dt>
                <dd className="num text-right font-semibold">{formatBytes(storage.quota, 0)}</dd>
                <dt className="text-mute">Espace utilisé</dt>
                <dd className="num text-right font-semibold">{formatBytes(storage.used)}</dd>
                <dt className="text-mute">Espace disponible</dt>
                <dd className="num text-right font-semibold text-teal-deep">{formatBytes(storage.quota - storage.used)}</dd>
              </dl>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-[11.5px] text-mute">
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-ink" /> Documents</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sun" /> Images</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-teal" /> Versions et archives</span>
              </div>
            </Panel>
          </motion.div>

          {/* Prochains rendez-vous */}
          <motion.div {...fade(3)}>
            <Panel title="Prochains rendez-vous" action={<Link href={`${base}/rendez-vous`} className="text-[12.5px] font-semibold text-teal-deep hover:underline">Agenda</Link>}>
              {data.upcoming.length === 0 ? (
                <p className="text-[13px] text-mute">Aucun rendez-vous planifié.</p>
              ) : (
                <ul className="space-y-3">
                  {data.upcoming.slice(0, 2).map((a) => {
                    const d = new Date(a.date);
                    const Icon = a.type === "Visioconférence" ? Video : a.type === "Téléphone" ? Phone : MapPin;
                    return (
                      <li key={a.id} className="flex gap-3.5">
                        <div className="flex w-[52px] shrink-0 flex-col items-center rounded-lg border border-line py-1.5">
                          <span className="text-[10.5px] font-semibold uppercase text-berry">{d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span>
                          <span className="num text-[22px] font-semibold leading-none">{d.getDate()}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold leading-snug text-ink">{a.objective}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-mute">
                            <Icon className="size-3.5" /> {fmtDay(a.date)} · {fmtTime(a.date)}
                          </p>
                          <p className="text-[12px] text-mute">avec {a.consultant}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </motion.div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div {...fade(4)}>
          <Panel title="Activité récente" className="h-full">
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
              {ws.activity.slice(0, 6).map((e) => (
                <li key={e.id} className="relative flex gap-3 pl-0">
                  <span className="relative z-[1] mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-white bg-line-strong ring-1 ring-line" />
                  <div className="min-w-0 text-[13px] leading-snug">
                    <p className="text-ink-soft">
                      <span className="font-semibold text-ink">{e.actor}</span> {e.verb} <span className="font-medium text-ink">{e.target}</span>
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-mute">{fmtRelative(e.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </motion.div>
        <motion.div {...fade(5)}>
          <Panel title="Derniers documents déposés" className="h-full" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {data.latest.map((f) => (
                <li key={f.id}>
                  <Link href={`${base}/dossiers?d=${f.folderId}&f=${f.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
                    <FileGlyph kind={f.kind} size={28} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{f.name}</p>
                      <p className="text-[11.5px] text-mute">{f.ownerName} · {fmtRelative(f.createdAt)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </motion.div>
        <motion.div {...fade(6)}>
          <Panel title="Derniers messages" className="h-full" bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {data.lastMessages.map(({ c, m }) => (
                <li key={c.id}>
                  <Link href={`${base}/messagerie?c=${c.id}`} className="flex gap-3 px-5 py-3 hover:bg-paper">
                    <Avatar name={m.authorName} color={m.authorRole === "consultant" ? "berry" : "teal"} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={cx("truncate text-[13px]", c.unread ? "font-semibold text-ink" : "font-medium text-ink-soft")}>{c.subject}</p>
                        {c.unread > 0 && <span className="num rounded-full bg-berry px-1.5 text-[10.5px] font-semibold leading-[17px] text-white">{c.unread}</span>}
                      </div>
                      <p className="line-clamp-2 text-[12.5px] text-mute">{m.body}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </motion.div>
      </div>

      <Modal open={upload} onClose={() => setUpload(false)} title="Déposer un document" description="Choisissez les fichiers et le dossier de destination." width={560}>
        <UploadPanel compact onDone={() => setTimeout(() => setUpload(false), 700)} />
      </Modal>
    </div>
  );
}

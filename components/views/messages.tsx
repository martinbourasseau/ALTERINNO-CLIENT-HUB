"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CheckCheck, MessageSquarePlus, Paperclip, Search, SendHorizontal, X } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Button, EASE, Field, IconButton, Input, Modal, PageHeader, Textarea, cx, toast } from "@/components/ui";
import { ACCEPT_ATTR, validateFile } from "@/lib/files";
import { fmtDate, fmtRelative, fmtTime, uid } from "@/lib/format";
import { useWorkspace } from "@/lib/hooks";
import { isStaff, sideOf } from "@/lib/permissions";
import { useStore } from "@/lib/store";

export function MessagesView() {
  const { ws, user } = useWorkspace();
  const send = useStore((s) => s.sendMessage);
  const markRead = useStore((s) => s.markConversationRead);
  const patch = useStore((s) => s.patch);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [nSubject, setNSubject] = useState("");
  const [nBody, setNBody] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const convs = useMemo(
    () =>
      [...(ws?.conversations ?? [])]
        .filter((c) => !q || c.subject.toLowerCase().includes(q.toLowerCase()) || c.consultant.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => (b.messages.at(-1)?.sentAt ?? "").localeCompare(a.messages.at(-1)?.sentAt ?? "")),
    [ws, q],
  );
  const activeId = params.get("c");
  const active = ws?.conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    if (ws && active && active.unread > 0) markRead(ws.id, active.id);
  }, [ws, active, markRead]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [active?.messages.length, active?.id]);
  // Sur grand écran, ouvrir la conversation la plus récente par défaut.
  useEffect(() => {
    if (!activeId && convs[0] && window.matchMedia("(min-width: 1024px)").matches) router.replace(`${pathname}?c=${convs[0].id}`, { scroll: false });
  }, [activeId, convs, pathname, router]);

  if (!ws || !user) return null;
  const me = `${user.firstName} ${user.lastName}`;
  const open = (id: string | null) => router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });

  const submit = () => {
    if (!active || (!body.trim() && !attachment)) return;
    send(ws.id, active.id, sideOf(user.role), me, body.trim() || "Pièce jointe", attachment ?? undefined);
    setBody("");
    setAttachment(null);
  };

  const createConversation = () => {
    if (!nSubject.trim() || !nBody.trim()) return;
    const id = uid("cv");
    patch(ws.id, (w) => ({
      conversations: [
        { id, workspaceId: ws.id, subject: nSubject.trim(), consultant: isStaff(user.role) ? me : "Claire Morel", unread: 0, messages: [{ id: uid("msg"), authorRole: sideOf(user.role), authorName: me, body: nBody.trim(), sentAt: new Date().toISOString() }] },
        ...w.conversations,
      ],
    }));
    setNewOpen(false);
    setNSubject("");
    setNBody("");
    open(id);
    toast({ tone: "success", title: "Conversation créée", text: "Envoi simulé : le message reste dans ce navigateur." });
  };

  // Regrouper par jour
  const groups: { day: string; items: NonNullable<typeof active>["messages"] }[] = [];
  active?.messages.forEach((m) => {
    const day = fmtDate(m.sentAt, { weekday: "long", day: "numeric", month: "long" });
    const g = groups.at(-1);
    if (g?.day === day) g.items.push(m);
    else groups.push({ day, items: [m] });
  });

  return (
    <>
      <PageHeader
        title="Messagerie"
        description={isStaff(user.role) ? `Échanges avec ${ws.contactName} (${ws.company}).` : "Vos échanges avec l'équipe Alterinno qui vous accompagne."}
        actions={<Button variant="primary" icon={<MessageSquarePlus className="size-4" />} onClick={() => setNewOpen(true)}>Nouvelle conversation</Button>}
      />
      <div className="flex h-[calc(100dvh-260px)] min-h-[520px] overflow-hidden rounded-xl border border-line bg-white">
        {/* Liste */}
        <aside className={cx("w-full shrink-0 flex-col border-r border-line lg:flex lg:w-[320px]", active ? "hidden" : "flex")}>
          <div className="border-b border-line p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher une conversation" className="h-9 w-full rounded-md border border-line bg-paper pl-8 text-[13px] outline-none focus:border-teal focus:bg-white" />
            </div>
          </div>
          <ul className="flex-1 overflow-auto">
            {convs.map((c) => {
              const last = c.messages.at(-1)!;
              return (
                <li key={c.id}>
                  <button onClick={() => open(c.id)} className={cx("relative flex w-full gap-3 border-b border-line/70 px-4 py-3.5 text-left transition-colors", c.id === activeId ? "bg-teal-wash/70" : "hover:bg-paper")}>
                    <Avatar name={c.consultant} color="berry" size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cx("truncate text-[13.5px]", c.unread ? "font-bold text-ink" : "font-semibold text-ink-soft")}>{c.consultant}</span>
                        <span className="shrink-0 text-[11.5px] text-mute">{fmtRelative(last.sentAt)}</span>
                      </span>
                      <span className="block truncate text-[12.5px] font-medium text-ink-soft">{c.subject}</span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className="line-clamp-1 flex-1 text-[12px] text-mute">{last.authorRole === sideOf(user.role) ? "Vous : " : ""}{last.body}</span>
                        {c.unread > 0 && <span className="num rounded-full bg-berry px-1.5 text-[10.5px] font-semibold leading-[17px] text-white">{c.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Fil */}
        <section className={cx("min-w-0 flex-1 flex-col", active ? "flex" : "hidden lg:flex")}>
          {active ? (
            <>
              <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
                <IconButton label="Retour aux conversations" onClick={() => open(null)} className="lg:hidden">
                  <ArrowLeft className="size-4" />
                </IconButton>
                <Avatar name={active.consultant} color="berry" size={34} />
                <div className="min-w-0">
                  <p className="truncate font-display text-[14.5px] font-semibold">{active.subject}</p>
                  <p className="text-[12px] text-mute">{isStaff(user.role) ? `avec ${ws.contactName}` : `${active.consultant} · Alterinno`}</p>
                </div>
              </header>
              <div className="flex-1 space-y-5 overflow-auto bg-paper/50 px-4 py-5 sm:px-6">
                {groups.map((g) => (
                  <div key={g.day} className="space-y-3">
                    <p className="text-center text-[11.5px] font-semibold first-letter:uppercase text-mute">{g.day}</p>
                    <AnimatePresence initial={false}>
                      {g.items.map((m) => {
                        const mine = m.authorRole === sideOf(user.role);
                        return (
                          <motion.div key={m.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.25, ease: EASE }} className={cx("flex gap-2.5", mine && "flex-row-reverse")}>
                            {!mine && <Avatar name={m.authorName} color={m.authorRole === "consultant" ? "berry" : "teal"} size={28} />}
                            <div className={cx("max-w-[78%] sm:max-w-[68%]", mine && "items-end text-right")}>
                              <div className={cx("inline-block rounded-2xl px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed", mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md border border-line bg-white text-ink")}>
                                {m.body}
                                {m.attachmentName && (
                                  <span className={cx("mt-2 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold", mine ? "bg-white/10" : "bg-mist")}>
                                    <Paperclip className="size-3.5" /> {m.attachmentName}
                                  </span>
                                )}
                              </div>
                              <p className={cx("mt-1 flex items-center gap-1 text-[11px] text-mute", mine && "justify-end")}>
                                {!mine && <span className="font-semibold">{m.authorName} · </span>}
                                {fmtTime(m.sentAt)}
                                {mine && <CheckCheck className="size-3.5 text-teal-deep" />}
                              </p>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <form
                className="border-t border-line p-3 sm:p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                {attachment && (
                  <span className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-mist px-2.5 py-1 text-[12px] font-semibold">
                    <Paperclip className="size-3.5" /> {attachment}
                    <button type="button" onClick={() => setAttachment(null)} aria-label="Retirer la pièce jointe" className="text-mute hover:text-ink"><X className="size-3" /></button>
                  </span>
                )}
                <div className="flex items-end gap-2 rounded-xl border border-line bg-white p-1.5 focus-within:border-teal focus-within:ring-4 focus-within:ring-teal/15">
                  <IconButton type="button" label="Joindre un fichier" onClick={() => fileRef.current?.click()}>
                    <Paperclip className="size-4" />
                  </IconButton>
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
                      if (!v.ok) return toast({ tone: "error", title: "Pièce jointe refusée", text: v.reason });
                      setAttachment(f.name);
                    }}
                  />
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        submit();
                      }
                    }}
                    rows={1}
                    placeholder={`Écrire à ${isStaff(user.role) ? ws.contactName : active.consultant}…`}
                    aria-label="Votre message"
                    className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[13.5px] outline-none [field-sizing:content]"
                  />
                  <Button type="submit" variant="primary" size="sm" disabled={!body.trim() && !attachment} aria-label="Envoyer">
                    <SendHorizontal className="size-4" />
                  </Button>
                </div>
                <p className="mt-1.5 px-1 text-[11px] text-mute">Entrée pour envoyer · Maj + Entrée pour un retour à la ligne · Envoi simulé, le message reste dans ce navigateur.</p>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[13px] text-mute">Sélectionnez une conversation.</div>
          )}
        </section>
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Nouvelle conversation" footer={<><Button variant="ghost" onClick={() => setNewOpen(false)}>Annuler</Button><Button variant="primary" onClick={createConversation} disabled={!nSubject.trim() || !nBody.trim()}>Envoyer</Button></>}>
        <div className="space-y-4">
          <Field label="Objet" htmlFor="ns"><Input id="ns" value={nSubject} onChange={(e) => setNSubject(e.target.value)} /></Field>
          <Field label="Message" htmlFor="nb"><Textarea id="nb" value={nBody} onChange={(e) => setNBody(e.target.value)} /></Field>
        </div>
      </Modal>
    </>
  );
}

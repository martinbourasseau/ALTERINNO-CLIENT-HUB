"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, CloudUpload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ACCEPT_ATTR, formatBytes, validateFile } from "@/lib/files";
import { useStorage, useWorkspace } from "@/lib/hooks";
import { canWriteFolder, sideOf } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { FileKind, Folder } from "@/lib/types";
import { Button, EASE, Field, Select, cx, toast } from "../ui";
import { FileGlyph } from "./file-visuals";

type Item = { key: string; file: File; kind?: FileKind; error?: string; progress: number; done: boolean };

export function folderPath(folders: Folder[], id: string | null): Folder[] {
  const out: Folder[] = [];
  let cur = folders.find((f) => f.id === id);
  while (cur) {
    out.unshift(cur);
    cur = folders.find((f) => f.id === cur!.parentId);
  }
  return out;
}

export function useWritableFolders() {
  const { ws, user } = useWorkspace();
  return useMemo(() => {
    if (!ws || !user) return [];
    return ws.folders
      .filter((f) => canWriteFolder(user, f))
      .map((f) => ({ id: f.id, label: folderPath(ws.folders, f.id).map((p) => p.name).join(" / ") }))
      .sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }, [ws, user]);
}

/**
 * Dépôt de documents : glisser-déposer, validation, progression simulée,
 * choix de la destination, confirmation.
 */
export function UploadPanel({ defaultFolderId, onDone, compact, initialFiles }: { defaultFolderId?: string | null; onDone?: () => void; compact?: boolean; initialFiles?: File[] }) {
  const { ws, user } = useWorkspace();
  const storage = useStorage();
  const addFiles = useStore((s) => s.addFiles);
  const writable = useWritableFolders();
  const [dest, setDest] = useState<string>(() => (defaultFolderId && writable.some((w) => w.id === defaultFolderId) ? defaultFolderId : writable[0]?.id ?? ""));
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const [running, setRunning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !initialFiles?.length || !ws || !user) return;
    seeded.current = true;
    accept(initialFiles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFiles]);

  if (!ws || !user) return null;
  const remaining = storage.quota - storage.used;

  const accept = (list: FileList | File[]) => {
    const arr = Array.from(list).slice(0, 20);
    let budget = remaining - items.filter((i) => !i.error).reduce((s, i) => s + i.file.size, 0);
    const next = arr.map<Item>((file) => {
      const v = validateFile(file, budget);
      if (v.ok) budget -= file.size;
      return { key: `${file.name}-${file.size}-${Math.random()}`, file, kind: v.ok ? v.kind : undefined, error: v.ok ? undefined : v.reason, progress: 0, done: false };
    });
    setItems((prev) => [...prev, ...next]);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files?.length) accept(e.dataTransfer.files);
  };

  const valid = items.filter((i) => !i.error && !i.done);

  const start = () => {
    if (!dest || valid.length === 0) return;
    setRunning(true);
    const batch = [...valid];
    const prog: Record<string, number> = Object.fromEntries(batch.map((v) => [v.key, 0]));
    const timer = setInterval(() => {
      for (const k of Object.keys(prog)) prog[k] = Math.min(100, prog[k] + 6 + Math.random() * 18);
      setItems((prev) => prev.map((it) => (it.key in prog ? { ...it, progress: prog[it.key] } : it)));
      if (Object.values(prog).every((p) => p >= 100)) {
        clearInterval(timer);
        setTimeout(() => finish(batch), 250);
      }
    }, 140);
  };

  const finish = (done: Item[]) => {
    const author = `${user.firstName} ${user.lastName}`;
    addFiles(
      ws.id,
      done.map((d) => ({
        folderId: dest,
        name: d.file.name,
        kind: d.kind!,
        size: d.file.size,
        ownerRole: sideOf(user.role),
        ownerName: author,
        sharedWithClient: true,
        localPreviewUrl: d.kind === "png" || d.kind === "jpg" ? URL.createObjectURL(d.file) : undefined,
      })),
      author,
    );
    setItems((prev) => prev.map((p) => (done.some((d) => d.key === p.key) ? { ...p, done: true, progress: 100 } : p)));
    setRunning(false);
    const label = writable.find((w) => w.id === dest)?.label ?? "";
    toast({ tone: "success", title: done.length > 1 ? `${done.length} documents déposés` : "Document déposé", text: `Dans ${label}. Simulation locale : rien n'a été transmis à un serveur.` });
    onDone?.();
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        className={cx(
          "relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed text-center transition-[border-color,background] duration-200",
          compact ? "px-5 py-8" : "px-6 py-12",
          over ? "border-teal bg-teal-wash" : "border-line-strong bg-paper hover:border-teal/60 hover:bg-white",
        )}
      >
        <motion.div animate={{ y: over ? -4 : 0, scale: over ? 1.06 : 1 }} transition={{ duration: 0.25, ease: EASE }} className={cx("mb-3 flex size-12 items-center justify-center rounded-xl border bg-white", over ? "border-teal text-teal-deep" : "border-line text-ink-soft")}>
          <CloudUpload className="size-5" />
        </motion.div>
        <p className="font-display text-[15px] font-semibold text-ink">{over ? "Déposez pour ajouter" : "Glissez vos fichiers ici"}</p>
        <p className="mt-1 text-[13px] text-mute">
          ou <span className="font-semibold text-teal-deep underline-offset-2 hover:underline">sélectionnez-les sur votre ordinateur</span>
        </p>
        <p className="mt-3 text-[11.5px] text-mute">PDF, DOCX, XLSX, PPTX, PNG, JPG — 50 Mo maximum par fichier</p>
        <input ref={inputRef} type="file" multiple accept={ACCEPT_ATTR} className="sr-only" onChange={(e) => e.target.files && (accept(e.target.files), (e.target.value = ""))} />
      </div>

      <Field label="Dossier de destination" htmlFor="dest" hint={writable.length === 0 ? "Aucun dossier ne vous est ouvert en écriture." : undefined}>
        <Select id="dest" value={dest} onChange={(e) => setDest(e.target.value)} disabled={running}>
          {writable.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </Select>
      </Field>

      <AnimatePresence initial={false}>
        {items.length > 0 && (
          <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {items.map((it) => (
              <motion.li key={it.key} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 px-3.5 py-2.5">
                {it.kind ? <FileGlyph kind={it.kind} size={32} /> : <span className="flex size-8 items-center justify-center rounded-lg bg-berry-wash text-berry"><AlertCircle className="size-4" /></span>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[13px] font-semibold text-ink">{it.file.name}</p>
                    <span className="num shrink-0 text-[11.5px] text-mute">{formatBytes(it.file.size)}</span>
                  </div>
                  {it.error ? (
                    <p className="text-[12px] font-medium text-berry">{it.error}</p>
                  ) : it.done ? (
                    <p className="flex items-center gap-1 text-[12px] font-medium text-teal-deep"><CheckCircle2 className="size-3.5" /> Déposé</p>
                  ) : (
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-mist">
                      <div className="h-full rounded-full bg-teal transition-[width] duration-150" style={{ width: `${it.progress}%` }} />
                    </div>
                  )}
                </div>
                {!running && !it.done && (
                  <button onClick={() => setItems((p) => p.filter((x) => x.key !== it.key))} className="rounded p-1 text-mute hover:bg-mist hover:text-ink" aria-label={`Retirer ${it.file.name}`}>
                    <X className="size-3.5" />
                  </button>
                )}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="whitespace-nowrap text-[12px] text-mute">
          Espace disponible : <span className="num font-semibold text-ink-soft">{formatBytes(Math.max(0, remaining))}</span>
        </p>
        <div className="ml-auto flex gap-2">
          {items.some((i) => i.done || i.error) && !running && (
            <Button variant="ghost" size="sm" onClick={() => setItems((p) => p.filter((i) => !i.done && !i.error))}>
              Vider la liste
            </Button>
          )}
          <Button variant="primary" onClick={start} disabled={valid.length === 0 || !dest} loading={running}>
            {running ? "Dépôt en cours…" : valid.length > 1 ? `Déposer ${valid.length} fichiers` : "Déposer le fichier"}
          </Button>
        </div>
      </div>
    </div>
  );
}

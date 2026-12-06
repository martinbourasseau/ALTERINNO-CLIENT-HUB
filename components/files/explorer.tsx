"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FolderInput,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  Lock,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent as RME, type ReactNode } from "react";
import { formatBytes, KIND_STYLE, sanitizeName } from "@/lib/files";
import { fmtDate, fmtRelative } from "@/lib/format";
import { useVisibleFiles, useWorkspace } from "@/lib/hooks";
import { canEditFile, canManageFolder, canWriteFolder } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { FileItem, Folder } from "@/lib/types";
import { Badge, Button, EASE, EmptyState, Field, IconButton, Input, Modal, Segmented, Select, Toggle, cx, toast } from "../ui";
import { FileGlyph, FileThumb, FolderGlyph, KindTag } from "./file-visuals";
import { UploadPanel, folderPath, useWritableFolders } from "./upload";

type SortBy = "name" | "date" | "type";
type Target = { type: "file"; item: FileItem } | { type: "folder"; item: Folder };

export function Explorer() {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const store = useStore();

  const folderId = params.get("d");
  const previewId = params.get("f");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<SortBy>("name");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<{ x: number; y: number; target: Target } | null>(null);
  const [dialog, setDialog] = useState<null | { kind: "newFolder" } | { kind: "rename"; target: Target } | { kind: "move"; file: FileItem } | { kind: "delete"; target: Target } | { kind: "upload"; files?: File[] }>(null);
  const [dropActive, setDropActive] = useState(false);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem("ach:view");
      if (v === "grid" || v === "list") setView(v);
    } catch {}
  }, []);
  const changeView = (v: "grid" | "list") => {
    setView(v);
    try {
      localStorage.setItem("ach:view", v);
    } catch {}
  };

  const nav = useCallback(
    (d: string | null, f?: string | null) => {
      const sp = new URLSearchParams();
      if (d) sp.set("d", d);
      if (f) sp.set("f", f);
      router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false });
    },
    [router, pathname],
  );

  const folder = ws?.folders.find((f) => f.id === folderId) ?? null;
  const crumbs = ws ? folderPath(ws.folders, folderId) : [];
  const preview = previewId ? files.find((f) => f.id === previewId) ?? null : null;

  const countIn = useCallback(
    (id: string): number => {
      if (!ws) return 0;
      const direct = files.filter((f) => f.folderId === id).length;
      return direct + ws.folders.filter((f) => f.parentId === id).reduce((s, c) => s + countIn(c.id), 0);
    },
    [ws, files],
  );

  const { subfolders, items, searching } = useMemo(() => {
    if (!ws) return { subfolders: [], items: [], searching: false };
    const q = query.trim().toLowerCase();
    const dir = asc ? 1 : -1;
    const sortFiles = (a: FileItem, b: FileItem) => {
      if (sortBy === "date") return dir * a.updatedAt.localeCompare(b.updatedAt);
      if (sortBy === "type") return dir * (a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, "fr"));
      return dir * a.name.localeCompare(b.name, "fr", { numeric: true });
    };
    const sortFolders = (a: Folder, b: Folder) =>
      sortBy === "date" ? dir * a.createdAt.localeCompare(b.createdAt) : dir * a.name.localeCompare(b.name, "fr", { numeric: true });
    if (q)
      return {
        searching: true,
        subfolders: ws.folders.filter((f) => f.name.toLowerCase().includes(q)).sort(sortFolders),
        items: files.filter((f) => f.name.toLowerCase().includes(q)).sort(sortFiles),
      };
    return {
      searching: false,
      subfolders: ws.folders.filter((f) => f.parentId === folderId).sort(sortFolders),
      items: files.filter((f) => f.folderId === folderId).sort(sortFiles),
    };
  }, [ws, files, folderId, query, sortBy, asc]);

  if (!ws || !user) return null;
  const actor = `${user.firstName} ${user.lastName}`;
  const writable = canWriteFolder(user, folder);

  const openFile = (f: FileItem) => {
    store.touchFile(ws.id, f.id);
    nav(f.folderId, f.id);
  };
  const openFolder = (id: string | null) => {
    setQuery("");
    nav(id);
  };
  const download = (f: FileItem) =>
    toast({ tone: "success", title: "Téléchargement simulé", text: `${f.name} (${formatBytes(f.size)}) — aucun fichier réel n'est transféré dans la démo.` });

  const onContext = (e: RME, target: Target) => {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.min(e.clientX, window.innerWidth - 240);
    const y = Math.min(e.clientY, window.innerHeight - 300);
    setMenu({ x, y, target });
  };

  const onExternalDrop = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setDropActive(false);
    if (!writable) {
      toast({ tone: "error", title: "Dépôt impossible ici", text: "Ce dossier est en lecture seule. Choisissez un dossier de destination." });
      setDialog({ kind: "upload", files: Array.from(e.dataTransfer.files) });
      return;
    }
    setDialog({ kind: "upload", files: Array.from(e.dataTransfer.files) });
  };

  const dropOnFolder = (e: DragEvent, target: Folder) => {
    const id = e.dataTransfer.getData("application/x-ach-file");
    setDragOverFolder(null);
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    const f = ws.files.find((x) => x.id === id);
    if (!f || f.folderId === target.id) return;
    if (!canWriteFolder(user, target)) return toast({ tone: "error", title: "Déplacement refusé", text: `« ${target.name} » est en lecture seule.` });
    store.moveFile(ws.id, f.id, target.id);
    store.log(ws.id, actor, "a déplacé", f.name);
    toast({ tone: "success", title: "Fichier déplacé", text: `${f.name} → ${target.name}` });
  };

  const folderDnD = (f: Folder) => ({
    onDragOver: (e: DragEvent) => {
      if (e.dataTransfer.types.includes("application/x-ach-file")) {
        e.preventDefault();
        setDragOverFolder(f.id);
      }
    },
    onDragLeave: () => setDragOverFolder((cur) => (cur === f.id ? null : cur)),
    onDrop: (e: DragEvent) => dropOnFolder(e, f),
  });

  const fileDrag = (f: FileItem) => ({
    draggable: canEditFile(user, f, ws.folders.find((d) => d.id === f.folderId)),
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData("application/x-ach-file", f.id);
      e.dataTransfer.effectAllowed = "move";
    },
  });

  const empty = subfolders.length === 0 && items.length === 0;

  return (
    <div className="flex min-h-[calc(100dvh-200px)] overflow-hidden rounded-xl border border-line bg-white">
      {/* Arborescence */}
      <aside className="hidden w-[264px] shrink-0 flex-col border-r border-line bg-paper xl:flex">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <HardDrive className="size-4 text-teal-deep" />
          <span className="font-display text-[13px] font-semibold">Arborescence</span>
        </div>
        <div className="flex-1 overflow-auto p-2">
          <TreeRoot ws={ws} current={folderId} onOpen={openFolder} countIn={countIn} folderDnD={folderDnD} dragOver={dragOverFolder} />
        </div>
        <div className="border-t border-line px-4 py-3 text-[11.5px] text-mute">
          <span className="inline-flex items-center gap-1.5"><Lock className="size-3" /> Lecture seule pour le client</span>
        </div>
      </aside>

      {/* Contenu */}
      <section
        className="relative flex min-w-0 flex-1 flex-col"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDropActive(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropActive(false);
        }}
        onDrop={onExternalDrop}
      >
        {/* Barre d'outils */}
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">

          <div className="relative min-w-[180px] flex-1 sm:max-w-[320px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans l'espace"
              aria-label="Rechercher un fichier"
              className="h-8 w-full rounded-md border border-line bg-paper pl-8 pr-7 text-[13px] outline-none transition focus:border-teal focus:bg-white focus:ring-4 focus:ring-teal/15"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Effacer" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-mute hover:text-ink">
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Select aria-label="Trier par" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)} className="!h-8 !w-[96px] !text-[12.5px]">
              <option value="name">Nom</option>
              <option value="date">Date</option>
              <option value="type">Type</option>
            </Select>
            <IconButton label={asc ? "Ordre croissant" : "Ordre décroissant"} onClick={() => setAsc((v) => !v)}>
              {asc ? <ArrowDownAZ className="size-4" /> : <ArrowUpAZ className="size-4" />}
            </IconButton>
            <Segmented
              label="Affichage"
              value={view}
              onChange={changeView}
              options={[
                { value: "grid", label: "", icon: <LayoutGrid className="size-3.5" aria-label="Grille" /> },
                { value: "list", label: "", icon: <List className="size-3.5" aria-label="Liste" /> },
              ]}
            />
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <Button size="sm" icon={<FolderPlus className="size-4" />} onClick={() => setDialog({ kind: "newFolder" })} disabled={!writable || searching} title={!writable ? "Création non autorisée dans cet emplacement" : undefined}>
              <span className="hidden sm:inline">Nouveau dossier</span>
            </Button>
            <Button size="sm" variant="primary" icon={<Upload className="size-4" />} onClick={() => setDialog({ kind: "upload" })}>
              <span className="hidden sm:inline">Ajouter</span>
            </Button>
          </div>
        </div>

        {/* Bandeau d'état du dossier */}
        <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-paper/60 px-3 py-1.5 text-[12px] text-mute">
          {searching ? (
            <span className="px-1">
              <span className="num font-semibold text-ink-soft">{subfolders.length + items.length}</span> résultat(s) pour « {query} » dans tout l&apos;espace
            </span>
          ) : (
              <nav aria-label="Emplacement" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden text-[13px]">
                <button onClick={() => openFolder(null)} className={cx("shrink-0 rounded-md px-2 py-1 font-display font-semibold hover:bg-mist", !folderId ? "text-ink" : "text-mute")}>
                  Mon espace
                </button>
                {crumbs.map((c, i) => (
                  <span key={c.id} className={cx("flex items-center gap-0.5", i === crumbs.length - 1 ? "min-w-0 shrink-0" : "min-w-0")}>
                    <ChevronRight className="size-3.5 shrink-0 text-line-strong" />
                    <button onClick={() => openFolder(c.id)} className={cx("truncate rounded-md px-2 py-1 font-display font-semibold hover:bg-mist", i === crumbs.length - 1 ? "text-ink" : "text-mute")}>
                      {c.name}
                    </button>
                  </span>
                ))}
              </nav>
          )}
          {!searching && (
            <span className="ml-auto hidden shrink-0 items-center gap-2 sm:flex">
              <span className="num">{subfolders.length} dossier(s) · {items.length} fichier(s){folder ? ` · ${formatBytes(items.reduce((s, f) => s + f.size, 0))}` : ""}</span>
              {folder?.access === "readonly" && (
                <Badge tone="neutral">
                  <Lock className="size-3" /> Lecture seule
                </Badge>
              )}
            </span>
          )}
        </div>

        {/* Liste */}
        <div className="relative flex-1 overflow-auto p-4" onContextMenu={(e) => e.preventDefault()}>
          {empty ? (
            searching ? (
              <EmptyState icon={<Search className="size-5" />} title="Aucun résultat" text="Essayez un autre mot-clé ou vérifiez l'orthographe." />
            ) : (
              <EmptyState
                icon={<FolderPlus className="size-5" />}
                title="Ce dossier est vide"
                text={writable ? "Glissez des fichiers ici ou utilisez le bouton Ajouter pour déposer vos premiers documents." : "Aucun document n'a encore été partagé dans ce dossier."}
                action={writable ? <Button variant="primary" icon={<Upload className="size-4" />} onClick={() => setDialog({ kind: "upload" })}>Ajouter des documents</Button> : undefined}
              />
            )
          ) : view === "grid" ? (
            <motion.div key={`${folderId}-${query}-g`} initial="hide" animate="show" variants={{ show: { transition: { staggerChildren: 0.018 } } }} className="space-y-6">
              {subfolders.length > 0 && (
              <div>
              <p className="mb-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">Dossiers</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {subfolders.map((f) => (
                <motion.div key={f.id} variants={itemV} className="flex">
                <button
                  onClick={() => openFolder(f.id)}
                  onContextMenu={(e) => onContext(e, { type: "folder", item: f })}
                  {...folderDnD(f)}
                  className={cx(
                    "group flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-[border-color,background,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop",
                    dragOverFolder === f.id ? "border-teal bg-teal-wash" : "border-line bg-white",
                  )}
                >
                  <FolderGlyph folder={f} size={38} open={dragOverFolder === f.id} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13.5px] font-semibold leading-snug text-ink">{f.name}</p>
                    <p className="num mt-0.5 text-[11.5px] text-mute">{countIn(f.id)} élément(s){f.access === "readonly" ? " · lecture seule" : ""}</p>
                  </div>
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Actions pour ${f.name}`}
                    onClick={(e) => onContext(e, { type: "folder", item: f })}
                    className="rounded-md p-1 text-mute opacity-0 transition hover:bg-mist hover:text-ink group-hover:opacity-100"
                  >
                    <MoreHorizontal className="size-4" />
                  </span>
                </button>
                </motion.div>
              ))}
              </div>
              </div>
              )}
              {items.length > 0 && (
              <div>
              <p className="mb-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">Fichiers</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {items.map((f) => (
                <motion.div key={f.id} variants={itemV} className="flex">
                <button
                  onClick={() => openFile(f)}
                  onContextMenu={(e) => onContext(e, { type: "file", item: f })}
                  {...fileDrag(f)}
                  className={cx("group flex w-full flex-col overflow-hidden rounded-xl border bg-white text-left transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop", previewId === f.id ? "border-teal ring-2 ring-teal/20" : "border-line")}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line">
                    <div className="size-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
                      <FileThumb file={f} />
                    </div>
                    <span className="absolute left-2 top-2"><KindTag kind={f.kind} /></span>
                    {!f.sharedWithClient && <span className="absolute right-2 top-2"><Badge tone="sun"><EyeOff className="size-3" /> Interne</Badge></span>}
                  </div>
                  <div className="flex w-full items-start gap-2 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink">{f.name}</p>
                      <p className="num mt-1 text-[11.5px] text-mute">{fmtRelative(f.updatedAt)} · {formatBytes(f.size)}</p>
                    </div>
                    <span role="button" tabIndex={-1} aria-label={`Actions pour ${f.name}`} onClick={(e) => onContext(e, { type: "file", item: f })} className="-mr-1 rounded-md p-1 text-mute opacity-0 transition hover:bg-mist hover:text-ink group-hover:opacity-100">
                      <MoreHorizontal className="size-4" />
                    </span>
                  </div>
                </button>
                </motion.div>
              ))}
              </div>
              </div>
              )}
            </motion.div>
          ) : (
            <div className="-mx-4 -mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead className="sticky top-0 z-[1] bg-white">
                  <tr className="border-b border-line text-[11.5px] font-semibold uppercase tracking-[0.06em] text-mute">
                    <th className="py-2.5 pl-4 font-display font-semibold">Nom</th>
                    <th className="hidden py-2.5 font-display font-semibold md:table-cell">Ajouté par</th>
                    <th className="py-2.5 font-display font-semibold">Modifié</th>
                    <th className="py-2.5 text-right font-display font-semibold">Taille</th>
                    <th className="w-12 py-2.5 pr-4" />
                  </tr>
                </thead>
                <tbody key={`${folderId}-${query}-l`} className="animate-[fadein_.3s_ease-out]">
                  {subfolders.map((f) => (
                    <tr key={f.id} onClick={() => openFolder(f.id)} onContextMenu={(e) => onContext(e, { type: "folder", item: f })} {...folderDnD(f)} className={cx("group cursor-pointer border-b border-line/70 hover:bg-paper", dragOverFolder === f.id && "bg-teal-wash")}>
                      <td className="py-2 pl-4">
                        <span className="flex items-center gap-3">
                          <FolderGlyph folder={f} size={30} />
                          <span className="font-semibold text-ink">{f.name}</span>
                        </span>
                      </td>
                      <td className="hidden py-2 text-mute md:table-cell">Alterinno</td>
                      <td className="num py-2 text-mute">{fmtDate(f.createdAt)}</td>
                      <td className="num py-2 text-right text-mute">{countIn(f.id)} él.</td>
                      <td className="py-2 pr-4 text-right">
                        <IconButton label={`Actions pour ${f.name}`} onClick={(e) => onContext(e, { type: "folder", item: f })} className="opacity-0 group-hover:opacity-100 focus:opacity-100">
                          <MoreHorizontal className="size-4" />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                  {items.map((f) => (
                    <tr key={f.id} onClick={() => openFile(f)} onContextMenu={(e) => onContext(e, { type: "file", item: f })} {...fileDrag(f)} className={cx("group cursor-pointer border-b border-line/70 hover:bg-paper", previewId === f.id && "bg-teal-wash/60")}>
                      <td className="py-2 pl-4">
                        <span className="flex items-center gap-3">
                          <FileGlyph kind={f.kind} size={30} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-ink">{f.name}</span>
                            {searching && <span className="block truncate text-[11.5px] text-mute">{folderPath(ws.folders, f.folderId).map((p) => p.name).join(" / ")}</span>}
                          </span>
                          {!f.sharedWithClient && <Badge tone="sun">Interne</Badge>}
                        </span>
                      </td>
                      <td className="hidden py-2 text-mute md:table-cell">{f.ownerName}</td>
                      <td className="num py-2 text-mute">{fmtDate(f.updatedAt)}</td>
                      <td className="num py-2 text-right text-mute">{formatBytes(f.size)}</td>
                      <td className="py-2 pr-4 text-right">
                        <IconButton label={`Actions pour ${f.name}`} onClick={(e) => onContext(e, { type: "file", item: f })} className="opacity-0 group-hover:opacity-100 focus:opacity-100">
                          <MoreHorizontal className="size-4" />
                        </IconButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <AnimatePresence>
            {dropActive && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-teal bg-teal-wash/85">
                <div className="text-center">
                  <Upload className="mx-auto mb-2 size-6 text-teal-deep" />
                  <p className="font-display text-[15px] font-semibold text-ink">Déposer dans {folder?.name ?? "votre espace"}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Prévisualisation */}
      <AnimatePresence>
        {preview && (
          <PreviewPanel
            key={preview.id}
            file={preview}
            onClose={() => nav(folderId)}
            onDownload={() => download(preview)}
            onAction={(kind) => {
              if (kind === "rename") setDialog({ kind: "rename", target: { type: "file", item: preview } });
              if (kind === "move") setDialog({ kind: "move", file: preview });
              if (kind === "delete") setDialog({ kind: "delete", target: { type: "file", item: preview } });
            }}
          />
        )}
      </AnimatePresence>

      {/* Menu contextuel */}
      <ContextMenu
        menu={menu}
        onClose={() => setMenu(null)}
        onOpen={(t) => (t.type === "file" ? openFile(t.item) : openFolder(t.item.id))}
        onDownload={(f) => download(f)}
        onRename={(t) => setDialog({ kind: "rename", target: t })}
        onMove={(f) => setDialog({ kind: "move", file: f })}
        onDelete={(t) => setDialog({ kind: "delete", target: t })}
      />

      <Dialogs dialog={dialog} close={() => setDialog(null)} folderId={folderId} onCreatedFolder={(id) => openFolder(id)} />
    </div>
  );
}

const itemV = { hide: { opacity: 0, y: 6 }, show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } } };

/* ------------------------------ Tree --------------------------------- */

function TreeRoot({
  ws,
  current,
  onOpen,
  countIn,
  folderDnD,
  dragOver,
}: {
  ws: { folders: Folder[] };
  current: string | null;
  onOpen: (id: string | null) => void;
  countIn: (id: string) => number;
  folderDnD: (f: Folder) => object;
  dragOver: string | null;
}) {
  const path = folderPath(ws.folders, current).map((f) => f.id);
  const [open, setOpen] = useState<Set<string>>(() => new Set(path));
  useEffect(() => {
    setOpen((prev) => new Set([...prev, ...folderPath(ws.folders, current).map((f) => f.id)]));
  }, [current, ws.folders]);

  const render = (parent: string | null, depth: number): ReactNode => {
    const kids = ws.folders.filter((f) => f.parentId === parent).sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));
    if (!kids.length) return null;
    return (
      <ul className={cx(depth > 0 && "ml-3 border-l border-line pl-1.5")}>
        {kids.map((f) => {
          const hasKids = ws.folders.some((c) => c.parentId === f.id);
          const isOpen = open.has(f.id);
          return (
            <li key={f.id}>
              <div
                {...folderDnD(f)}
                className={cx(
                  "group flex items-center gap-1 rounded-md pr-2 transition-colors",
                  current === f.id ? "bg-white shadow-[0_1px_2px_rgb(32_33_36/0.06)] ring-1 ring-line" : "hover:bg-white/70",
                  dragOver === f.id && "bg-teal-wash ring-1 ring-teal",
                )}
              >
                <button
                  aria-label={isOpen ? "Replier" : "Déplier"}
                  onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(f.id)) n.delete(f.id); else n.add(f.id); return n; })}
                  className={cx("flex size-6 shrink-0 items-center justify-center rounded text-mute hover:text-ink", !hasKids && "invisible")}
                >
                  <motion.span animate={{ rotate: isOpen ? 90 : 0 }} transition={{ duration: 0.18 }}>
                    <ChevronRight className="size-3.5" />
                  </motion.span>
                </button>
                <button onClick={() => onOpen(f.id)} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left">
                  <FolderGlyph folder={f} size={18} open={current === f.id} />
                  <span className={cx("truncate text-[12.5px]", current === f.id ? "font-semibold text-ink" : "text-ink-soft")}>{f.name}</span>
                  <span className="num ml-auto pl-1 text-[11px] text-mute">{countIn(f.id)}</span>
                </button>
              </div>
              <AnimatePresence initial={false}>
                {hasKids && isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: EASE }} className="overflow-hidden">
                    {render(f.id, depth + 1)}
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div>
      <button onClick={() => onOpen(null)} className={cx("mb-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px]", current === null ? "bg-white font-semibold text-ink ring-1 ring-line" : "text-ink-soft hover:bg-white/70")}>
        <HardDrive className="size-4 text-mute" /> Mon espace
      </button>
      {render(null, 0)}
    </div>
  );
}

/* ------------------------------ Context menu ------------------------- */

function ContextMenu({
  menu,
  onClose,
  onOpen,
  onDownload,
  onRename,
  onMove,
  onDelete,
}: {
  menu: { x: number; y: number; target: Target } | null;
  onClose: () => void;
  onOpen: (t: Target) => void;
  onDownload: (f: FileItem) => void;
  onRename: (t: Target) => void;
  onMove: (f: FileItem) => void;
  onDelete: (t: Target) => void;
}) {
  const { ws, user } = useWorkspace();
  const setShared = useStore((s) => s.setFileShared);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && ref.current?.contains(e.target as Node)) return;
      onClose();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", onClose, true);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus());
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [menu, onClose]);

  if (!ws || !user) return null;
  const t = menu?.target;
  const folderOf = (f: FileItem) => ws.folders.find((d) => d.id === f.folderId);
  const canEdit = t ? (t.type === "file" ? canEditFile(user, t.item, folderOf(t.item)) : canManageFolder(user, t.item)) : false;
  const denied = "Réservé à Alterinno ou en lecture seule";

  const Item = ({ icon, label, onClick, disabled, danger }: { icon: ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) => (
    <button
      role="menuitem"
      disabled={disabled}
      title={disabled ? denied : undefined}
      onClick={() => {
        onClose();
        onClick();
      }}
      className={cx("flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] outline-none disabled:opacity-40", danger ? "text-berry hover:bg-berry-wash focus:bg-berry-wash" : "text-ink-soft hover:bg-mist hover:text-ink focus:bg-mist")}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <AnimatePresence>
      {menu && t && (
        <motion.div
          ref={ref}
          role="menu"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.08 } }}
          transition={{ duration: 0.14, ease: EASE }}
          style={{ left: menu.x, top: menu.y }}
          className="fixed z-[70] w-[224px] origin-top-left rounded-xl border border-line bg-white p-1.5 shadow-float"
        >
          <p className="truncate px-2.5 pb-1.5 pt-1 text-[11.5px] font-semibold text-mute">{t.item.name}</p>
          <Item icon={<Eye className="size-4" />} label={t.type === "file" ? "Prévisualiser" : "Ouvrir"} onClick={() => onOpen(t)} />
          {t.type === "file" && <Item icon={<Download className="size-4" />} label="Télécharger" onClick={() => onDownload(t.item)} />}
          <div className="my-1 h-px bg-line" />
          <Item icon={<Pencil className="size-4" />} label="Renommer" disabled={!canEdit} onClick={() => onRename(t)} />
          {t.type === "file" && <Item icon={<FolderInput className="size-4" />} label="Déplacer vers…" disabled={!canEdit} onClick={() => onMove(t.item)} />}
          {t.type === "file" && user.role === "consultant" && (
            <Item
              icon={t.item.sharedWithClient ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              label={t.item.sharedWithClient ? "Masquer au client" : "Partager avec le client"}
              onClick={() => {
                setShared(ws.id, t.item.id, !t.item.sharedWithClient);
                toast({ tone: "success", title: t.item.sharedWithClient ? "Fichier masqué au client" : "Fichier partagé avec le client" });
              }}
            />
          )}
          <div className="my-1 h-px bg-line" />
          <Item icon={<Trash2 className="size-4" />} label="Supprimer" danger disabled={!canEdit} onClick={() => onDelete(t)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------ Preview ------------------------------ */

function PreviewPanel({ file, onClose, onDownload, onAction }: { file: FileItem; onClose: () => void; onDownload: () => void; onAction: (k: "rename" | "move" | "delete") => void }) {
  const { ws, user } = useWorkspace();
  const setShared = useStore((s) => s.setFileShared);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  if (!ws || !user) return null;
  const folder = ws.folders.find((d) => d.id === file.folderId);
  const editable = canEditFile(user, file, folder);
  const rows: [string, ReactNode][] = [
    ["Type", { pdf: "Document PDF", docx: "Document Word", xlsx: "Classeur Excel", pptx: "Présentation PowerPoint", png: "Image PNG", jpg: "Image JPEG" }[file.kind]],
    ["Taille", formatBytes(file.size)],
    ["Ajouté par", file.ownerName],
    ["Créé le", fmtDate(file.createdAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })],
    ["Modifié", fmtRelative(file.updatedAt)],
    ["Emplacement", folderPath(ws.folders, file.folderId).map((p) => p.name).join(" / ")],
  ];

  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-ink/15 2xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 40, opacity: 0 }}
        transition={{ duration: 0.28, ease: EASE }}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-line bg-white shadow-float 2xl:static 2xl:z-auto 2xl:shadow-none"
        aria-label={`Aperçu de ${file.name}`}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <FileGlyph kind={file.kind} size={30} />
          <p className="min-w-0 flex-1 truncate font-display text-[14px] font-semibold">{file.name}</p>
          <IconButton label="Fermer l'aperçu" onClick={onClose}>
            <X className="size-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-auto">
          <motion.div initial={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ duration: 0.4, ease: EASE, delay: 0.05 }} className="aspect-[4/3.4] border-b border-line">
            <FileThumb file={file} large />
          </motion.div>
          <div className="space-y-5 p-5">
            {file.summary && <p className="text-[13.5px] leading-relaxed text-ink-soft">{file.summary}</p>}
            <dl className="divide-y divide-line rounded-lg border border-line">
              {rows.map(([k, v]) => (
                <div key={k} className="flex gap-4 px-3.5 py-2.5 text-[12.5px]">
                  <dt className="w-[92px] shrink-0 text-mute">{k}</dt>
                  <dd className="min-w-0 flex-1 font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {user.role === "consultant" && (
              <div className="flex items-center justify-between rounded-lg border border-line px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-semibold">Visible par le client</p>
                  <p className="text-[12px] text-mute">Sinon, document interne à Alterinno.</p>
                </div>
                <Toggle label="Visible par le client" checked={file.sharedWithClient} onChange={(v) => setShared(ws.id, file.id, v)} />
              </div>
            )}
            {!editable && (
              <p className="flex items-start gap-2 text-[12px] text-mute">
                <Lock className="mt-0.5 size-3.5 shrink-0" /> Document partagé par Alterinno : consultation et téléchargement uniquement.
              </p>
            )}
            <p className="text-[11.5px] text-mute">Aperçu simulé : le contenu réel du document n&apos;est pas stocké dans la démo.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-line bg-paper px-5 py-3">
          <Button variant="primary" icon={<Download className="size-4" />} onClick={onDownload} className="flex-1">
            Télécharger
          </Button>
          <IconButton label="Renommer" onClick={() => onAction("rename")} disabled={!editable} className="disabled:opacity-40">
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label="Déplacer" onClick={() => onAction("move")} disabled={!editable} className="disabled:opacity-40">
            <FolderInput className="size-4" />
          </IconButton>
          <IconButton label="Supprimer" onClick={() => onAction("delete")} disabled={!editable} className="hover:!bg-berry-wash hover:!text-berry disabled:opacity-40">
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      </motion.aside>
    </>
  );
}

/* ------------------------------ Dialogs ------------------------------ */

function Dialogs({
  dialog,
  close,
  folderId,
  onCreatedFolder,
}: {
  dialog: null | { kind: "newFolder" } | { kind: "rename"; target: Target } | { kind: "move"; file: FileItem } | { kind: "delete"; target: Target } | { kind: "upload"; files?: File[] };
  close: () => void;
  folderId: string | null;
  onCreatedFolder: (id: string) => void;
}) {
  const { ws, user } = useWorkspace();
  const store = useStore();
  const writable = useWritableFolders();
  const [name, setName] = useState("");
  const [dest, setDest] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (dialog?.kind === "rename") {
      const n = dialog.target.item.name;
      setName(dialog.target.type === "file" ? n.replace(/\.[^.]+$/, "") : n);
    } else setName(dialog?.kind === "newFolder" ? "Nouveau dossier" : "");
    if (dialog?.kind === "move") setDest(writable.find((w) => w.id !== dialog.file.folderId)?.id ?? "");
  }, [dialog, writable]);

  if (!ws || !user) return null;
  const actor = `${user.firstName} ${user.lastName}`;

  const submitFolder = () => {
    const n = sanitizeName(name);
    if (!n) return setError("Donnez un nom au dossier.");
    if (ws.folders.some((f) => f.parentId === folderId && f.name.toLowerCase() === n.toLowerCase())) return setError("Un dossier porte déjà ce nom ici.");
    const id = store.createFolder(ws.id, folderId, n, actor);
    close();
    toast({ tone: "success", title: "Dossier créé", text: n });
    onCreatedFolder(id);
  };

  const submitRename = () => {
    if (dialog?.kind !== "rename") return;
    const n = sanitizeName(name);
    if (!n) return setError("Le nom ne peut pas être vide.");
    if (dialog.target.type === "file") {
      const ext = dialog.target.item.name.split(".").pop();
      store.renameFile(ws.id, dialog.target.item.id, `${n}.${ext}`);
    } else store.renameFolder(ws.id, dialog.target.item.id, n);
    store.log(ws.id, actor, "a renommé", n);
    close();
    toast({ tone: "success", title: "Renommé", text: n });
  };

  const submitMove = () => {
    if (dialog?.kind !== "move" || !dest) return;
    store.moveFile(ws.id, dialog.file.id, dest);
    store.log(ws.id, actor, "a déplacé", dialog.file.name);
    close();
    toast({ tone: "success", title: "Fichier déplacé", text: writable.find((w) => w.id === dest)?.label });
  };

  const submitDelete = () => {
    if (dialog?.kind !== "delete") return;
    const t = dialog.target;
    if (t.type === "file") store.deleteFile(ws.id, t.item.id);
    else store.deleteFolder(ws.id, t.item.id);
    store.log(ws.id, actor, "a supprimé", t.item.name);
    close();
    toast({ tone: "info", title: "Élément supprimé", text: `${t.item.name} — suppression simulée dans la démo.` });
  };

  return (
    <>
      <Modal open={dialog?.kind === "newFolder"} onClose={close} title="Nouveau dossier" description="Le dossier sera créé à l'emplacement actuel." footer={<><Button variant="ghost" onClick={close}>Annuler</Button><Button variant="primary" onClick={submitFolder}>Créer le dossier</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); submitFolder(); }}>
          <Field label="Nom du dossier" htmlFor="fname" error={error ?? undefined}>
            <Input id="fname" value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} maxLength={80} />
          </Field>
        </form>
      </Modal>

      <Modal open={dialog?.kind === "rename"} onClose={close} title="Renommer" footer={<><Button variant="ghost" onClick={close}>Annuler</Button><Button variant="primary" onClick={submitRename}>Enregistrer</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); submitRename(); }}>
          <Field label="Nouveau nom" htmlFor="rname" error={error ?? undefined} hint={dialog?.kind === "rename" && dialog.target.type === "file" ? `L'extension .${dialog.target.item.name.split(".").pop()} est conservée.` : undefined}>
            <Input id="rname" value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} maxLength={120} />
          </Field>
        </form>
      </Modal>

      <Modal open={dialog?.kind === "move"} onClose={close} title="Déplacer le fichier" description={dialog?.kind === "move" ? dialog.file.name : undefined} footer={<><Button variant="ghost" onClick={close}>Annuler</Button><Button variant="primary" onClick={submitMove} disabled={!dest}>Déplacer ici</Button></>}>
        <Field label="Destination" htmlFor="mdest">
          <Select id="mdest" value={dest} onChange={(e) => setDest(e.target.value)}>
            {writable.filter((w) => dialog?.kind !== "move" || w.id !== dialog.file.folderId).map((w) => (
              <option key={w.id} value={w.id}>{w.label}</option>
            ))}
          </Select>
        </Field>
        <p className="mt-3 text-[12px] text-mute">Astuce : vous pouvez aussi glisser un fichier sur un dossier.</p>
      </Modal>

      <Modal
        open={dialog?.kind === "delete"}
        onClose={close}
        title={dialog?.kind === "delete" && dialog.target.type === "folder" ? "Supprimer ce dossier ?" : "Supprimer ce fichier ?"}
        footer={<><Button variant="ghost" onClick={close}>Annuler</Button><Button variant="danger" onClick={submitDelete} data-autofocus>Supprimer</Button></>}
      >
        <p className="text-[13.5px] text-ink-soft">
          <strong className="text-ink">{dialog?.kind === "delete" ? dialog.target.item.name : ""}</strong>
          {dialog?.kind === "delete" && dialog.target.type === "folder" ? " et tout son contenu seront retirés de l'espace." : " sera retiré de l'espace."}
        </p>
        <p className="mt-2 text-[12.5px] text-mute">Dans la démo, la suppression est locale : « Réinitialiser la démo » restaure les données.</p>
      </Modal>

      <Modal open={dialog?.kind === "upload"} onClose={close} title="Ajouter des documents" description="Les fichiers restent dans votre navigateur pendant la démonstration." width={560}>
        {dialog?.kind === "upload" && <UploadPanel defaultFolderId={folderId} initialFiles={dialog.files} onDone={() => setTimeout(close, 700)} compact />}
      </Modal>
    </>
  );
}

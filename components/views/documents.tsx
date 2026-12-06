"use client";

import { Download, EyeOff, Search, Share2, Upload } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FileGlyph, KindTag } from "@/components/files/file-visuals";
import { UploadPanel, folderPath } from "@/components/files/upload";
import { Badge, EmptyState, IconButton, PageHeader, Panel, Toggle, cx, toast } from "@/components/ui";
import { formatBytes, KIND_STYLE } from "@/lib/files";
import { fmtDate, fmtRelative } from "@/lib/format";
import { useBase, useVisibleFiles, useWorkspace } from "@/lib/hooks";
import { isStaff, isClient, sideOf } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import type { FileKind } from "@/lib/types";

const KINDS: FileKind[] = ["pdf", "docx", "xlsx", "pptx", "png", "jpg"];

export function DocumentsView() {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const base = useBase();
  const [kind, setKind] = useState<FileKind | "all">("all");
  const [origin, setOrigin] = useState<"all" | "alterinno" | "client">("all");
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return files
      .filter((f) => (kind === "all" || f.kind === kind) && (origin === "all" || (origin === "client" ? f.ownerRole === "client" : f.ownerRole === "consultant")) && (!t || f.name.toLowerCase().includes(t)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [files, kind, origin, q]);

  if (!ws || !user) return null;
  const myUploads = files.filter((f) => f.ownerRole === sideOf(user.role)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);

  return (
    <>
      <PageHeader
        title={isStaff(user.role) ? "Documents et dépôt" : "Mes documents"}
        description={isStaff(user.role) ? `Tous les documents de l'espace ${ws.company}, y compris les documents internes.` : "Tous les documents de votre espace, quel que soit leur dossier. Déposez ici les pièces à transmettre à Alterinno."}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Panel
          bodyClassName="p-0"
          title={
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", ...KINDS] as const).map((k) => (
                <button key={k} onClick={() => setKind(k)} className={cx("h-7 rounded-full px-3 text-[12px] font-semibold transition-colors", kind === k ? "bg-ink text-white" : "text-ink-soft hover:bg-mist")}>
                  {k === "all" ? `Tous · ${files.length}` : KIND_STYLE[k].label}
                </button>
              ))}
            </div>
          }
          action={
            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer" aria-label="Filtrer les documents" className="h-8 w-[180px] rounded-md border border-line bg-paper pl-8 text-[13px] outline-none focus:border-teal focus:bg-white" />
            </div>
          }
        >
          <div className="flex gap-1 border-b border-line px-5 py-2 text-[12.5px]">
            {[
              ["all", "Toutes origines"],
              ["alterinno", "Partagés par Alterinno"],
              ["client", isClient(user.role) ? "Déposés par moi" : "Déposés par le client"],
            ].map(([v, l]) => (
              <button key={v} onClick={() => setOrigin(v as typeof origin)} className={cx("rounded-md px-2.5 py-1 font-medium", origin === v ? "bg-teal-wash text-teal-deep" : "text-mute hover:text-ink")}>
                {l}
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <EmptyState icon={<Search className="size-5" />} title="Aucun document" text="Aucun document ne correspond à ces filtres." />
          ) : (
            <ul className="divide-y divide-line">
              {list.map((f) => (
                <li key={f.id} className="group flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
                  <FileGlyph kind={f.kind} size={34} />
                  <Link href={`${base}/dossiers?d=${f.folderId}&f=${f.id}`} className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 truncate text-[13.5px] font-semibold text-ink">
                      <span className="truncate">{f.name}</span>
                      {!f.sharedWithClient && <Badge tone="sun"><EyeOff className="size-3" /> Interne</Badge>}
                    </p>
                    <p className="truncate text-[12px] text-mute">{folderPath(ws.folders, f.folderId).map((p) => p.name).join(" / ")}</p>
                  </Link>
                  <span className="hidden w-[130px] truncate text-[12px] text-mute md:block">{f.ownerName}</span>
                  <span className="num hidden w-[92px] text-right text-[12px] text-mute sm:block">{fmtDate(f.updatedAt)}</span>
                  <span className="num hidden w-[64px] text-right text-[12px] text-mute lg:block">{formatBytes(f.size)}</span>
                  <IconButton label={`Télécharger ${f.name}`} onClick={() => toast({ tone: "success", title: "Téléchargement simulé", text: f.name })}>
                    <Download className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title={<span className="flex items-center gap-2 font-display text-[14.5px] font-semibold"><Upload className="size-4 text-teal-deep" /> Déposer des documents</span>}>
            <UploadPanel compact />
          </Panel>
          <Panel title={isClient(user.role) ? "Mes derniers dépôts" : "Derniers dépôts Alterinno"} bodyClassName="p-0">
            {myUploads.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-mute">Aucun dépôt pour le moment.</p>
            ) : (
              <ul className="divide-y divide-line">
                {myUploads.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 px-5 py-2.5">
                    <KindTag kind={f.kind} />
                    <p className="min-w-0 flex-1 truncate text-[13px] font-medium">{f.name}</p>
                    <span className="shrink-0 text-[11.5px] text-mute">{fmtRelative(f.createdAt)}</span>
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

export function SharesView() {
  const { ws, user } = useWorkspace();
  const files = useVisibleFiles();
  const base = useBase();
  const setShared = useStore((s) => s.setFileShared);
  if (!ws || !user) return null;
  const consultant = isStaff(user.role);

  const fromAlterinno = files.filter((f) => f.ownerRole === "consultant" && f.sharedWithClient).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const fromClient = files.filter((f) => f.ownerRole === "client").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const internal = files.filter((f) => !f.sharedWithClient);

  const Row = ({ f, toggle }: { f: (typeof files)[number]; toggle?: boolean }) => (
    <li className="flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
      <FileGlyph kind={f.kind} size={32} />
      <Link href={`${base}/dossiers?d=${f.folderId}&f=${f.id}`} className="min-w-0 flex-1">
        <p className="truncate text-[13.5px] font-semibold">{f.name}</p>
        <p className="truncate text-[12px] text-mute">
          {f.ownerName} · {fmtRelative(f.createdAt)}
        </p>
      </Link>
      {toggle ? (
        <span className="flex items-center gap-2 text-[12px] text-mute">
          <span className="hidden sm:inline">{f.sharedWithClient ? "Visible" : "Interne"}</span>
          <Toggle label={`Partager ${f.name}`} checked={f.sharedWithClient} onChange={(v) => { setShared(ws.id, f.id, v); toast({ tone: "success", title: v ? "Partagé avec le client" : "Retiré du partage" }); }} />
        </span>
      ) : (
        <Badge tone={f.ownerRole === "client" ? "teal" : "neutral"}>{f.ownerRole === "client" ? "Transmis" : "Reçu"}</Badge>
      )}
    </li>
  );

  return (
    <>
      <PageHeader
        title={consultant ? "Partages" : "Mes partages"}
        description={consultant ? "Contrôlez précisément ce que le client voit. Les documents internes restent invisibles dans son espace." : "Les documents qu'Alterinno a partagés avec vous et ceux que vous avez transmis."}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {consultant && (
          <Panel title={`Documents internes · ${internal.length}`} className="lg:col-span-2" bodyClassName="p-0">
            {internal.length === 0 ? <p className="px-5 py-6 text-[13px] text-mute">Tous les documents sont visibles par le client.</p> : <ul className="divide-y divide-line">{internal.map((f) => <Row key={f.id} f={f} toggle />)}</ul>}
          </Panel>
        )}
        <Panel title={<span className="flex items-center gap-2 font-display text-[14.5px] font-semibold"><Share2 className="size-4 text-teal-deep" /> {consultant ? "Partagés avec le client" : "Partagés avec moi"} · {fromAlterinno.length}</span>} bodyClassName="p-0">
          <ul className="max-h-[560px] divide-y divide-line overflow-auto">{fromAlterinno.map((f) => <Row key={f.id} f={f} toggle={consultant} />)}</ul>
        </Panel>
        <Panel title={`${consultant ? "Transmis par le client" : "Transmis à Alterinno"} · ${fromClient.length}`} bodyClassName="p-0">
          {fromClient.length === 0 ? (
            <EmptyState icon={<Upload className="size-5" />} title="Rien de transmis" text="Les documents déposés apparaîtront ici." />
          ) : (
            <ul className="divide-y divide-line">{fromClient.map((f) => <Row key={f.id} f={f} />)}</ul>
          )}
        </Panel>
      </div>
    </>
  );
}

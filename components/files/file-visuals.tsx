/* eslint-disable @next/next/no-img-element */
"use client";

import { FileSpreadsheet, FileText, FileImage, Presentation, Folder as FolderIcon } from "lucide-react";
import { KIND_STYLE } from "@/lib/files";
import type { FileItem, FileKind, Folder } from "@/lib/types";
import { cx } from "../ui";

export function FileGlyph({ kind, size = 36 }: { kind: FileKind; size?: number }) {
  const s = KIND_STYLE[kind];
  const Icon = kind === "xlsx" ? FileSpreadsheet : kind === "pptx" ? Presentation : kind === "png" || kind === "jpg" ? FileImage : FileText;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center rounded-lg" style={{ width: size, height: size, background: s.bg, color: s.fg }}>
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={1.7} />
    </span>
  );
}

export function KindTag({ kind }: { kind: FileKind }) {
  const s = KIND_STYLE[kind];
  return (
    <span className="inline-flex h-[18px] items-center rounded px-1.5 font-display text-[10px] font-semibold tracking-[0.04em]" style={{ background: s.bg, color: s.fg }}>
      {s.label}
    </span>
  );
}

const folderTint = {
  teal: "text-teal",
  sun: "text-[#e9b800]",
  berry: "text-berry",
  none: "text-[#b9bdbf]",
};

export function FolderGlyph({ folder, size = 40, open }: { folder?: Pick<Folder, "color" | "access">; size?: number; open?: boolean }) {
  const tint = folderTint[folder?.color ?? "none"];
  return (
    <span className={cx("relative inline-flex shrink-0", tint)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
        <path d="M4 11.5A3.5 3.5 0 0 1 7.5 8h8.2c1 0 1.9.4 2.6 1.1l2 2.1c.6.6 1.4.9 2.2.9h10A3.5 3.5 0 0 1 36 15.6V29a3.5 3.5 0 0 1-3.5 3.5h-25A3.5 3.5 0 0 1 4 29V11.5Z" fill="currentColor" opacity={0.28} />
        <path
          d={open ? "M4 17a3 3 0 0 1 3-3h27.3a2 2 0 0 1 1.9 2.6l-3.6 13.6a3.5 3.5 0 0 1-3.4 2.6H7.5A3.5 3.5 0 0 1 4 29.3V17Z" : "M4 16a3 3 0 0 1 3-3h26a3 3 0 0 1 3 3v13a3.5 3.5 0 0 1-3.5 3.5h-25A3.5 3.5 0 0 1 4 29V16Z"}
          fill="currentColor"
          opacity={0.9}
        />
      </svg>
      {folder?.access === "readonly" && (
        <span className="absolute -bottom-0.5 -right-0.5 flex size-[15px] items-center justify-center rounded-full bg-white ring-1 ring-line">
          <svg viewBox="0 0 24 24" className="size-2.5 text-mute" fill="none" stroke="currentColor" strokeWidth={2.4}>
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Aperçu simulé du contenu, dessiné en HTML (aucun fichier réel). */
export function FileThumb({ file, large }: { file: FileItem; large?: boolean }) {
  const s = KIND_STYLE[file.kind];
  if ((file.kind === "png" || file.kind === "jpg") && file.localPreviewUrl)
    return <img src={file.localPreviewUrl} alt={file.name} className="size-full object-cover" />;

  const seed = [...file.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const line = (w: number, i: number, cls = "bg-line") => <div key={i} className={cx("h-[5px] rounded-full", cls)} style={{ width: `${w}%` }} />;

  if (file.kind === "png" || file.kind === "jpg") {
    const hues = ["#40bfc0", "#ffd333", "#c5234e", "#202124"];
    return (
      <div className="relative size-full overflow-hidden" style={{ background: file.kind === "jpg" ? "#e9e4da" : "#f4f5f4" }}>
        {file.kind === "jpg" ? (
          <>
            <div className="absolute inset-x-0 bottom-0 h-[45%]" style={{ background: "linear-gradient(180deg,#c9bba3,#a8977b)" }} />
            <div className="absolute left-[12%] top-[22%] h-[40%] w-[30%] rounded-sm bg-[#d9cfbf]" />
            <div className="absolute left-[50%] top-[30%] h-[32%] w-[38%] rounded-sm bg-[#cdbfa8]" />
            <div className="absolute right-[10%] top-[10%] size-[14%] rounded-full bg-[#f2ead8]" />
          </>
        ) : (
          <div className="absolute inset-[14%] flex flex-col items-center justify-center gap-[8%]">
            <div className="h-[18%] w-[30%] rounded" style={{ background: hues[0] }} />
            <div className="flex w-full justify-between">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[0.6rem] w-[26%] rounded" style={{ background: hues[(seed + i) % 4], opacity: 0.85 }} />
              ))}
            </div>
            <div className="flex w-full justify-around">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[0.45rem] w-[16%] rounded bg-line-strong" />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (file.kind === "xlsx")
    return (
      <div className="size-full bg-white p-[8%]">
        <div className="grid h-full grid-cols-4 grid-rows-6 gap-px overflow-hidden rounded-sm bg-line">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className={cx("bg-white", i < 4 && "bg-[#e8f4ec]", i % 4 === 0 && i >= 4 && "bg-paper")}>
              {i >= 4 && i % 4 !== 0 && <div className="mx-[15%] mt-[35%] h-[3px] rounded-full bg-line-strong" style={{ width: `${30 + ((seed * i) % 50)}%` }} />}
            </div>
          ))}
        </div>
      </div>
    );

  if (file.kind === "pptx")
    return (
      <div className="flex size-full items-center justify-center bg-mist p-[8%]">
        <div className="relative aspect-[16/10] w-full rounded-sm bg-white p-[7%] shadow-sm">
          <div className="h-[10%] w-[55%] rounded-sm bg-ink/80" />
          <div className="mt-[6%] space-y-[4%]">
            {line(70, 1)}
            {line(52, 2)}
          </div>
          <div className="absolute bottom-[10%] right-[7%] flex h-[38%] w-[34%] items-end gap-[8%]">
            {[45, 70, 55, 90].map((h, i) => (
              <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%`, background: i === 3 ? "#40bfc0" : "#e8e9e8" }} />
            ))}
          </div>
        </div>
      </div>
    );

  // PDF / DOCX : page de document
  return (
    <div className={cx("flex size-full justify-center bg-mist", large ? "p-8" : "px-[14%] pt-[10%]")}>
      <div className={cx("w-full bg-white shadow-sm", large ? "max-w-[460px] rounded-sm p-10" : "rounded-t-sm p-[12%]")}>
        <div className="mb-[8%] h-[7px] w-[60%] rounded-full" style={{ background: s.fg, opacity: 0.8 }} />
        <div className="space-y-[6px]">{[92, 88, 95, 70, 0, 90, 84, 93, 60, 0, 88, 76].map((w, i) => (w ? line(w - ((seed + i) % 9), i) : <div key={i} className="h-2" />))}</div>
      </div>
    </div>
  );
}

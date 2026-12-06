import type { FileKind } from "./types";

export const ACCEPTED: Record<FileKind, { mimes: string[]; label: string }> = {
  pdf: { mimes: ["application/pdf"], label: "PDF" },
  docx: { mimes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"], label: "Word" },
  xlsx: { mimes: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], label: "Excel" },
  pptx: { mimes: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"], label: "PowerPoint" },
  png: { mimes: ["image/png"], label: "Image PNG" },
  jpg: { mimes: ["image/jpeg"], label: "Image JPG" },
};

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const ACCEPT_ATTR = ".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg";

export function kindFromName(name: string): FileKind | null {
  const ext = name.split(".").pop()?.toLowerCase();
  if (!ext) return null;
  if (ext === "jpeg") return "jpg";
  return ext in ACCEPTED ? (ext as FileKind) : null;
}

export type Validation = { ok: true; kind: FileKind } | { ok: false; reason: string };

/**
 * Validation côté navigateur (confort utilisateur uniquement).
 * En production, la même validation DOIT être refaite côté serveur
 * (type réel par signature binaire, antivirus, quota).
 */
export function validateFile(file: { name: string; size: number; type: string }, remainingBytes: number): Validation {
  const kind = kindFromName(file.name);
  if (!kind) return { ok: false, reason: "Format non accepté. Formats possibles : PDF, DOCX, XLSX, PPTX, PNG, JPG." };
  if (file.type && !ACCEPTED[kind].mimes.includes(file.type))
    return { ok: false, reason: "Le contenu du fichier ne correspond pas à son extension." };
  if (file.size === 0) return { ok: false, reason: "Le fichier est vide." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "Fichier trop volumineux (50 Mo maximum)." };
  if (file.size > remainingBytes) return { ok: false, reason: "Espace de stockage insuffisant." };
  if (/[<>:"/\\|?*\u0000-\u001f]/.test(file.name)) return { ok: false, reason: "Le nom du fichier contient des caractères non autorisés." };
  return { ok: true, kind };
}

export function sanitizeName(name: string) {
  return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").trim().slice(0, 140);
}

export function formatBytes(bytes: number, digits = 1) {
  if (bytes < 1024) return `${bytes} o`;
  const units = ["Ko", "Mo", "Go", "To"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString("fr-FR", { maximumFractionDigits: v < 10 ? digits : 0 })} ${units[i]}`;
}

export const KIND_STYLE: Record<FileKind, { label: string; fg: string; bg: string }> = {
  pdf: { label: "PDF", fg: "#b3203f", bg: "#fbebef" },
  docx: { label: "DOC", fg: "#2b5797", bg: "#eaf0f9" },
  xlsx: { label: "XLS", fg: "#1d6f42", bg: "#e8f4ec" },
  pptx: { label: "PPT", fg: "#b7472a", bg: "#fbeee9" },
  png: { label: "PNG", fg: "#177b7c", bg: "#eaf7f7" },
  jpg: { label: "JPG", fg: "#8a6a00", bg: "#fff8dc" },
};

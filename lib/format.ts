const fr = "fr-FR";

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(iso).toLocaleDateString(fr, opts);

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString(fr, { hour: "2-digit", minute: "2-digit" });

export const fmtDay = (iso: string) => new Date(iso).toLocaleDateString(fr, { weekday: "long", day: "numeric", month: "long" });

export function fmtRelative(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(fr, { numeric: "auto" });
  const m = 60_000, h = 60 * m, d = 24 * h;
  if (abs < m) return "à l'instant";
  if (abs < h) return rtf.format(Math.round(diff / m), "minute");
  if (abs < d) return rtf.format(Math.round(diff / h), "hour");
  if (abs < 30 * d) return rtf.format(Math.round(diff / d), "day");
  return fmtDate(iso);
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const uid = (p = "id") => `${p}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

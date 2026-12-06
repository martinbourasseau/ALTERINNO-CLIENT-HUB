"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { initials } from "@/lib/format";

export const cx = clsx;
export const EASE = [0.16, 1, 0.3, 1] as const;

/* ----------------------------- Buttons ----------------------------- */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type BtnSize = "sm" | "md" | "lg";

const btnBase =
  "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap select-none transition-[background,color,border-color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none";
const btnVariant: Record<BtnVariant, string> = {
  primary: "bg-ink text-white hover:bg-ink-soft shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_1px_2px_rgb(32_33_36/0.2)]",
  accent: "bg-teal text-ink hover:bg-[#36b0b1]",
  secondary: "bg-white text-ink border border-line hover:border-line-strong hover:bg-paper",
  ghost: "text-ink-soft hover:bg-mist hover:text-ink",
  danger: "bg-berry text-white hover:bg-[#ad1d44]",
};
const btnSize: Record<BtnSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-md",
  md: "h-9 px-3.5 text-[13.5px] rounded-md",
  lg: "h-11 px-5 text-[14.5px] rounded-lg",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; loading?: boolean; icon?: ReactNode }
>(function Button({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...rest }, ref) {
  return (
    <button ref={ref} className={cx(btnBase, btnVariant[variant], btnSize[size], className)} disabled={disabled || loading} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }>(
  function IconButton({ label, active, className, children, ...rest }, ref) {
    return (
      <button
        ref={ref}
        aria-label={label}
        title={label}
        className={cx(
          "inline-flex size-8 items-center justify-center rounded-md text-mute transition-colors duration-150 hover:bg-mist hover:text-ink active:scale-95",
          active && "bg-mist text-ink",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    );
  },
);

/* ----------------------------- Badges ------------------------------ */

type Tone = "neutral" | "teal" | "sun" | "berry" | "ink";
const toneCls: Record<Tone, string> = {
  neutral: "bg-mist text-ink-soft",
  teal: "bg-teal-wash text-teal-deep",
  sun: "bg-sun-wash text-sun-deep",
  berry: "bg-berry-wash text-berry",
  ink: "bg-ink text-white",
};
export function Badge({ tone = "neutral", children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cx("inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-[11.5px] font-semibold", toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function Avatar({ name, color = "teal", size = 32 }: { name: string; color?: "teal" | "sun" | "berry" | "ink"; size?: number }) {
  const c = {
    teal: "bg-teal-wash text-teal-deep ring-teal/25",
    sun: "bg-sun-wash text-sun-deep ring-sun/40",
    berry: "bg-berry-wash text-berry ring-berry/20",
    ink: "bg-ink text-white ring-ink/10",
  }[color];
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold ring-1", c)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function Progress({ value, tone = "teal", className, label }: { value: number; tone?: "teal" | "ink" | "sun" | "berry"; className?: string; label?: string }) {
  const bar = { teal: "bg-teal", ink: "bg-ink", sun: "bg-sun", berry: "bg-berry" }[tone];
  return (
    <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-mist", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className={cx("h-full rounded-full", bar)} initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value))}%` }} transition={{ duration: 0.8, ease: EASE }} />
    </div>
  );
}

/* ----------------------------- Forms ------------------------------- */

const fieldCls =
  "w-full rounded-md border border-line bg-white px-3 text-[13.5px] text-ink transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-teal focus:outline-none focus:ring-4 focus:ring-teal/15 disabled:bg-mist";

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[12.5px] font-semibold text-ink-soft">
        {label}
      </label>
      {children}
      {error ? <p className="text-[12px] font-medium text-berry">{error}</p> : hint ? <p className="text-[12px] text-mute">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(fieldCls, "h-10", className)} {...rest} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx(fieldCls, "h-10 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2373777C%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_10px_center] bg-no-repeat pr-8", className)} {...rest}>
      {children}
    </select>
  );
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cx(fieldCls, "min-h-28 py-2.5 leading-relaxed", className)} {...rest} />;
});

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200", checked ? "bg-teal" : "bg-line-strong")}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 35 }} className={cx("size-4 rounded-full bg-white shadow-sm", checked ? "ml-[18px]" : "ml-0.5")} />
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: ReactNode }[]; label: string }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-paper p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx("relative inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium transition-colors", value === o.value ? "text-ink" : "text-mute hover:text-ink")}
        >
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-md bg-white shadow-[0_1px_2px_rgb(32_33_36/0.08)] ring-1 ring-line" transition={{ duration: 0.2, ease: EASE }} />}
          <span className="relative inline-flex items-center gap-1.5">
            {o.icon}
            {o.label}
          </span>
        </button>
      ))}
    </div>
  );
}

/* ----------------------------- Layout ------------------------------ */

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {description && <p className="mt-1.5 max-w-[68ch] text-[14px] text-mute">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClassName, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; id?: string }) {
  return (
    <section id={id} className={cx("rounded-xl border border-line bg-white", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {typeof title === "string" ? <h2 className="font-display text-[14.5px] font-semibold text-ink">{title}</h2> : title}
          {action}
        </header>
      )}
      <div className={cx(bodyClassName ?? "p-5")}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-line bg-paper text-mute">{icon}</div>
      <p className="font-display text-[15px] font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-[42ch] text-[13px] text-mute">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line bg-white px-1.5 py-px font-sans text-[11px] font-semibold text-mute">{children}</kbd>;
}

/* ----------------------------- Modal ------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 480,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => {
      const first = ref.current?.querySelector<HTMLElement>("input,textarea,select,button[data-autofocus]");
      (first ?? ref.current)?.focus();
    });
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className="relative max-h-[90vh] w-full overflow-auto rounded-t-2xl border border-line bg-white shadow-float outline-none sm:rounded-2xl"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-5">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">{title}</h2>
                {description && <p className="mt-1 text-[13px] text-mute">{description}</p>}
              </div>
              <IconButton label="Fermer" onClick={onClose} className="-mr-2 -mt-1">
                <X className="size-4" />
              </IconButton>
            </div>
            <div className="px-6 py-5">{children}</div>
            {footer && <div className="flex items-center justify-end gap-2 border-t border-line bg-paper px-6 py-3.5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ----------------------------- Toasts ------------------------------ */

type Toast = { id: number; tone: "success" | "info" | "error"; title: string; text?: string };
export const useToasts = create<{ items: Toast[]; push: (t: Omit<Toast, "id">) => void; dismiss: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items, { ...t, id }].slice(-4) }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 4200);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));
export const toast = (t: Omit<Toast, "id">) => useToasts.getState().push(t);

export function Toaster() {
  const { items, dismiss } = useToasts();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2" aria-live="polite">
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
            transition={{ duration: 0.28, ease: EASE }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-white p-3.5 shadow-pop"
          >
            {t.tone === "success" ? (
              <CheckCircle2 className="mt-px size-[18px] shrink-0 text-teal-deep" />
            ) : t.tone === "error" ? (
              <XCircle className="mt-px size-[18px] shrink-0 text-berry" />
            ) : (
              <Info className="mt-px size-[18px] shrink-0 text-ink-soft" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-ink">{t.title}</p>
              {t.text && <p className="mt-0.5 text-[12.5px] text-mute">{t.text}</p>}
            </div>
            <button aria-label="Fermer la notification" onClick={() => dismiss(t.id)} className="text-mute hover:text-ink">
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ----------------------------- Misc -------------------------------- */

export function DemoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("flex items-start gap-2 rounded-lg border border-dashed border-line-strong bg-paper px-3 py-2.5 text-[12.5px] text-mute", className)}>
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

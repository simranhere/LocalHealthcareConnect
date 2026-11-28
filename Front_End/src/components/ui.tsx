import { useState, useEffect } from "react";
import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ButtonHTMLAttributes, KeyboardEvent } from "react";
import { Star, X, Loader2, CheckCircle2, AlertCircle, BadgeCheck } from "lucide-react";
import { imgUrl } from "../lib/api";

// ── Button ─────────────────────────────────────────────
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark shadow-sm",
  secondary: "bg-ink text-white hover:bg-[#163a5c]",
  outline: "border border-line bg-white text-ink hover:border-brand hover:text-brand",
  ghost: "text-muted hover:bg-brand-soft hover:text-brand-dark",
  danger: "bg-white border border-[#f1c9c5] text-danger hover:bg-[#fdf0ef]",
};

export function Button({
  variant = "primary", loading, className = "", children, size = "md", ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean; size?: "sm" | "md" }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
        size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-[15px]"
      } ${btnStyles[variant]} ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

// ── Form fields ───────────────────────────────────────
const fieldCls =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-[#9aa7b5] focus:border-brand focus:ring-2 focus:ring-brand-soft outline-none transition";

export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {required && <span className="text-danger">*</span>}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldCls} ${props.className || ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${fieldCls} ${props.className || ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={4} {...props} className={`${fieldCls} resize-y ${props.className || ""}`} />;
}

// Multivalued attribute editor (chips)
export function TagInput({ value, onChange, placeholder, suggestions = [] }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; suggestions?: string[] }) {
  const [text, setText] = useState("");
  const add = (t: string) => {
    const v = t.trim();
    if (v && !value.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...value, v]);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(text);
    } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
  };
  const unused = suggestions.filter((s) => !value.includes(s)).slice(0, 8);
  return (
    <div>
      <div className={`${fieldCls} flex flex-wrap items-center gap-1.5 !py-2`}>
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-0.5 text-sm text-brand-dark">
            {t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="cursor-pointer hover:text-danger" aria-label={`Remove ${t}`}>
              <X size={13} />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => text && add(text)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[8rem] flex-1 border-0 bg-transparent p-0.5 outline-none"
        />
      </div>
      {unused.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {unused.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="cursor-pointer rounded-lg border border-dashed border-line px-2 py-0.5 text-xs text-muted hover:border-brand hover:text-brand">
              + {s}
            </button>
          ))}
        </div>
      )}
      <span className="mt-1 block text-xs text-muted">Press Enter to add each value</span>
    </div>
  );
}

// ── Layout bits ───────────────────────────────────────
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,42,68,0.04)] ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "brand" | "warn" | "danger" | "blue" }) {
  const t = {
    neutral: "bg-[#eef2f6] text-[#41526a]",
    brand: "bg-brand-soft text-brand-dark",
    warn: "bg-[#fff4e0] text-warn",
    danger: "bg-[#fdecea] text-danger",
    blue: "bg-[#e8f0fd] text-accent",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge tone="brand"><BadgeCheck size={13} /> Verified</Badge>
  ) : (
    <Badge tone="warn">Pending verification</Badge>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? "fill-[#f5a524] text-[#f5a524]" : "text-[#d5dce4]"} />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onMouseEnter={() => setHover(i)} onClick={() => onChange(i)} className="cursor-pointer" aria-label={`${i} star`}>
            <Star size={28} className={i <= (hover || value) ? "fill-[#f5a524] text-[#f5a524]" : "text-[#cfd7e0]"} />
          </button>
        ))}
      </div>
      <span className="text-sm font-medium text-muted">{labels[hover || value]}</span>
    </div>
  );
}

export function Avatar({ src, name, size = 48 }: { src?: string; name?: string; size?: number }) {
  const initials = (name || "?").replace("Dr. ", "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  if (src) return <img src={imgUrl(src)} alt={name} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover ring-2 ring-white" />;
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.36 }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-[#2f6fde] font-bold text-white ring-2 ring-white">
      {initials}
    </span>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-muted">
      <Loader2 className="animate-spin" size={20} /> {label}
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
      {icon && <div className="mb-3 text-brand">{icon}</div>}
      <p className="font-bold text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Alert({ type, children }: { type: "success" | "error"; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${type === "success" ? "bg-brand-soft text-brand-dark" : "bg-[#fdecea] text-danger"}`}>
      {type === "success" ? <CheckCircle2 size={18} className="mt-px shrink-0" /> : <AlertCircle size={18} className="mt-px shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

export function StatCard({ label, value, icon, tone = "brand" }: { label: string; value: ReactNode; icon: ReactNode; tone?: "brand" | "blue" | "warn" | "ink" }) {
  const bg = { brand: "bg-brand-soft text-brand-dark", blue: "bg-[#e8f0fd] text-accent", warn: "bg-[#fff4e0] text-warn", ink: "bg-[#e8edf3] text-ink" }[tone];
  return (
    <Card className="flex items-center gap-4">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${bg}`}>{icon}</span>
      <div>
        <div className="text-2xl font-extrabold text-ink">{value}</div>
        <div className="text-sm text-muted">{label}</div>
      </div>
    </Card>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const f = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-[rgba(15,42,68,0.45)] p-4 sm:items-center" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className={`w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl bg-white p-6 shadow-xl`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="cursor-pointer rounded-lg p-1 text-muted hover:bg-paper" aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

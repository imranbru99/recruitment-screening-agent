import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { FLASH } from "@/lib/constants";

export function Field({ label, hint, id, name, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const fieldId = id || (typeof name === "string" ? name : undefined) || label.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      <input id={fieldId} name={name} className="field" aria-describedby={hint ? `${fieldId}-hint` : undefined} {...props} />
      {hint ? (
        <p id={`${fieldId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  id,
  name,
  rows = 5,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const fieldId = id || (typeof name === "string" ? name : undefined) || "notes";
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      <textarea id={fieldId} name={name} rows={rows} className="field" aria-describedby={hint ? `${fieldId}-hint` : undefined} {...props} />
      {hint ? (
        <p id={`${fieldId}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  id,
  name,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; children: ReactNode }) {
  const fieldId = id || (typeof name === "string" ? name : undefined) || "choice";
  return (
    <div className="grid gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      <select id={fieldId} name={name} className="field" {...props}>
        {children}
      </select>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function CheckField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1" {...props} />
      <span>{label}</span>
    </label>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{eyebrow}</p> : null}
        <h1 className="mt-1 font-serif text-3xl md:text-4xl">{title}</h1>
        {description ? <p className="mt-2 text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, href, label }: { title: string; body: string; href?: string; label?: string }) {
  return (
    <div className="card px-6 py-10 text-center">
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">{body}</p>
      {href && label ? (
        <a className="btn btn-primary mt-5" href={href}>
          {label}
        </a>
      ) : null}
    </div>
  );
}

export function Flash({ ok, error }: { ok?: string; error?: string }) {
  const text = (error && FLASH[error]) || (ok && FLASH[ok]) || "";
  if (!text) return null;
  return (
    <p role={error ? "alert" : "status"} className={error ? "banner-error" : "banner-ok"}>
      {text}
    </p>
  );
}

export function ScoreBadge({ score, scored }: { score: number; scored: boolean }) {
  if (!scored) return <span className="score score-low">Not scored</span>;
  const tone = score >= 75 ? "high" : score >= 50 ? "mid" : "low";
  return <span className={`score score-${tone}`}>{score}</span>;
}

export function Pager({
  page,
  pages,
  path,
  query,
}: {
  page: number;
  pages: number;
  path: string;
  query: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const href = (next: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }
    params.set("page", String(next));
    return `${path}?${params.toString()}`;
  };
  return (
    <nav className="mt-4 flex flex-wrap items-center gap-3" aria-label="Pagination">
      {page > 1 ? (
        <a className="btn btn-secondary" href={href(page - 1)}>
          Previous
        </a>
      ) : null}
      <span className="text-sm text-muted">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <a className="btn btn-secondary" href={href(page + 1)}>
          Next
        </a>
      ) : null}
    </nav>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a href="/" className="inline-flex items-center gap-2 font-semibold no-underline">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" className="fill-brand" />
        <rect x="7" y="18" width="12" height="4" rx="2" fill="#f4fbff" />
        <rect x="13" y="10" width="12" height="4" rx="2" fill="#e3a06a" />
      </svg>
      {compact ? null : <span>Screenline</span>}
    </a>
  );
}

export function Honeypot() {
  return (
    <div hidden>
      <label>
        Company website
        <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

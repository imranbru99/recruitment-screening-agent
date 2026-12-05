"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/types";

export function ActionForm({
  action,
  children,
  className,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {} as ActionState);
  return (
    <form action={formAction} className={className ?? "grid gap-4"}>
      {state.error ? (
        <p role="alert" className="banner-error">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="banner-ok">
          {state.ok}
        </p>
      ) : null}
      {children}
      {submitLabel ? (
        <button type="submit" className="btn btn-primary w-fit" disabled={pending}>
          {pending ? "Working…" : submitLabel}
        </button>
      ) : null}
    </form>
  );
}

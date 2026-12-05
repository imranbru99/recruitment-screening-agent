import type { Metadata } from "next";
import { login } from "@/server/actions/auth";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Log in", description: "Sign in to Screenline." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const query = await searchParams;
  const next = query.next ?? "";
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Account</p>
      <h1 className="mt-3 font-serif text-4xl">Log in</h1>
      <p className="mt-2 text-sm text-muted">Candidates land on their applications. Hiring staff land on the desk.</p>
      <section className="card mt-6 p-5">
        <ActionForm action={login} submitLabel="Log in">
          <input type="hidden" name="next" value={next} />
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        </ActionForm>
      </section>
      <p className="mt-4 text-sm text-muted">
        New here? <a className="font-semibold" href="/register">Create an account</a>
      </p>
    </div>
  );
}

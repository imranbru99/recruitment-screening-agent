import type { Metadata } from "next";
import { register } from "@/server/actions/auth";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";

export const metadata: Metadata = {
  title: "Create account",
  description: "Register a candidate account on Screenline.",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Account</p>
      <h1 className="mt-3 font-serif text-4xl">Create a candidate account</h1>
      <p className="mt-2 text-sm text-muted">
        Registration always creates a candidate. Hiring access is assigned by an admin. Use the same email you put on applications so the desk can match them.
      </p>
      <section className="card mt-6 p-5">
        <ActionForm action={register} submitLabel="Create account">
          <Field label="Name" name="name" required maxLength={80} autoComplete="name" />
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
        </ActionForm>
      </section>
      <p className="mt-4 text-sm text-muted">
        Already registered? <a className="font-semibold" href="/login">Log in</a>
      </p>
    </div>
  );
}

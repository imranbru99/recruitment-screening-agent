import type { Metadata } from "next";
import { sendContact } from "@/server/actions/contact";
import { ActionForm } from "@/components/action-form";
import { Field, Honeypot, SelectField, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { getFlags } from "@/lib/flags";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the Screenline desk. Messages are stored in the local contact inbox.",
};

export default async function ContactPage() {
  const [plans, flags] = await Promise.all([
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    getFlags(),
  ]);
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Contact</p>
        <h1 className="mt-3 font-serif text-5xl">Write to the desk.</h1>
        <p className="mt-4 text-muted">
          The form stores your note in SQLite. It does not send mail through a third party. You can also email {flags.supportEmail} if you already have a mailbox set up outside this app.
        </p>
      </div>
      <section className="card p-5">
        <ActionForm action={sendContact} submitLabel="Send message">
          <Honeypot />
          <Field label="Name" name="name" required maxLength={80} />
          <Field label="Email" name="email" type="email" required />
          <Field label="Company" name="company" maxLength={120} />
          <SelectField label="Plan" name="plan" defaultValue="">
            <option value="">Not sure yet</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.name}>{plan.name}</option>
            ))}
          </SelectField>
          <TextArea label="Message" name="message" required minLength={10} rows={6} />
        </ActionForm>
      </section>
    </div>
  );
}

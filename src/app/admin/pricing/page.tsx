import type { Metadata } from "next";
import { deletePricing, savePricing } from "@/server/actions/content";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { ConfirmForm } from "@/components/confirm-form";
import { parseFeatures } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requirePermission("pricing.write");
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Pricing" description="One feature per line. The public page reads these plans from the database." />
      <Flash ok={query.ok} />
      {plans.map((plan) => (
        <section key={plan.id} className="card grid gap-3 p-5">
          <ActionForm action={savePricing} submitLabel="Save plan">
            <input type="hidden" name="id" value={plan.id} />
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Name" name="name" required defaultValue={plan.name} />
              <Field label="Price per month" name="priceMonthly" type="number" required min={0} defaultValue={plan.priceMonthly} />
              <Field label="Sort order" name="sortOrder" type="number" required min={0} defaultValue={plan.sortOrder} />
            </div>
            <TextArea label="Description" name="description" required rows={2} defaultValue={plan.description} />
            <TextArea label="Features" name="features" required rows={5} defaultValue={parseFeatures(plan.features).join("\n")} />
            <CheckField label="Highlight on the pricing page" name="highlighted" value="true" defaultChecked={plan.highlighted} />
          </ActionForm>
          <ConfirmForm action={deletePricing} label="Delete plan" message={`Delete ${plan.name}?`} hidden={{ id: plan.id }} />
        </section>
      ))}
      <section className="card p-5">
        <h2 className="mb-4 font-serif text-2xl">New plan</h2>
        <ActionForm action={savePricing} submitLabel="Add plan">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Name" name="name" required />
            <Field label="Price per month" name="priceMonthly" type="number" required min={0} defaultValue={0} />
            <Field label="Sort order" name="sortOrder" type="number" required min={0} defaultValue={plans.length} />
          </div>
          <TextArea label="Description" name="description" required rows={2} />
          <TextArea label="Features" name="features" required rows={5} hint="One feature per line." />
          <CheckField label="Highlight on the pricing page" name="highlighted" value="true" />
        </ActionForm>
      </section>
    </div>
  );
}

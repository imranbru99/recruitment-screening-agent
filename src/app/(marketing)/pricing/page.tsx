import type { Metadata } from "next";
import { parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Screenline plans for a self-hosted hiring desk. Scoring stays on your SQLite file.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Pricing</p>
      <h1 className="mt-3 font-serif text-5xl">A desk you run yourself.</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Prices below are the published plans for this workspace. Nothing in the product calls a paid API. The seed data is a local SQLite file.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={plan.highlighted ? "card border-brand p-6" : "card p-6"}>
            <h2 className="font-serif text-3xl">{plan.name}</h2>
            <p className="mt-2 font-serif text-4xl">${plan.priceMonthly}<span className="text-base text-muted"> / month</span></p>
            <p className="mt-3 text-muted">{plan.description}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      {plans.length === 0 ? <p className="mt-6 text-muted">Plans will appear here after the database is seeded.</p> : null}
      <p className="mt-8 text-sm text-muted">
        Questions about a plan go to the <a className="font-semibold" href="/contact">contact form</a>. Messages stay in the admin inbox on this server.
      </p>
    </div>
  );
}

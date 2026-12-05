import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { prisma } from "@/lib/prisma";
import { parseFeatures } from "@/lib/format";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Hiring desk for skill overlap and interviews",
  description: "Post a role, collect applications, score required-skill overlap, and propose interview slots. Screenline never scores age, gender, race, or photos.",
};

export default async function HomePage() {
  const [roles, quotes, plans] = await Promise.all([
    prisma.jobPost.findMany({
      where: { status: "open" },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { skills: { include: { skill: true } } },
    }),
    prisma.testimonial.findMany({ where: { featured: true }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);

  return (
    <div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: site.product,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          description: site.description,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.2fr_0.8fr] md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Recruitment screening</p>
          <h1 className="mt-3 font-serif text-5xl leading-tight md:text-6xl">Post the role. Read the skills. Book the conversation.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Screenline is a hiring desk for teams that want a score they can explain. Overlap is the share of required skills named in the application. Age, gender, race, and photos are not collected and are not scored.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-primary" href="/roles">See open roles</a>
            <a className="btn btn-secondary" href="/features">How scoring works</a>
          </div>
        </div>
        <div className="card p-6">
          <p className="text-sm font-semibold">Worked example</p>
          <p className="mt-2 text-sm text-muted">Required skills: TypeScript, React, PostgreSQL, Node.js.</p>
          <p className="mt-2 text-sm">The application names TypeScript, React, and Node.js.</p>
          <p className="mt-4 font-serif text-4xl">75</p>
          <p className="text-sm text-muted">3 of 4 required skills, times 100, rounded to a whole number. PostgreSQL is missing. GraphQL, if it were optional, would not change the score.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8">
        <h2 className="font-serif text-3xl">Open roles</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {roles.map((role) => (
            <a key={role.id} href={`/roles/${role.id}`} className="card block p-5 no-underline">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">{role.team}</p>
              <h3 className="mt-2 font-serif text-2xl">{role.title}</h3>
              <p className="mt-2 text-sm text-muted">{role.location}</p>
              <p className="mt-3 text-sm">
                Required: {role.skills.filter((row) => row.required).map((row) => row.skill.name).join(", ") || "None yet"}
              </p>
            </a>
          ))}
        </div>
        {roles.length === 0 ? <p className="mt-4 text-muted">No roles are open right now. Check back after the hiring team publishes one.</p> : null}
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-3">
        {quotes.map((quote) => (
          <blockquote key={quote.id} className="card p-5">
            <p className="font-serif text-xl leading-snug">{quote.quote}</p>
            <footer className="mt-4 text-sm text-muted">
              {quote.author}, {quote.title}, {quote.company}
            </footer>
          </blockquote>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl">Plans for a local desk</h2>
          <a className="text-sm font-semibold" href="/pricing">Compare plans</a>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className="card p-5">
              <h3 className="font-serif text-2xl">{plan.name}</h3>
              <p className="mt-2 font-serif text-3xl">${plan.priceMonthly}<span className="text-base text-muted"> / month</span></p>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>
              <ul className="mt-3 grid gap-1 text-sm">
                {parseFeatures(plan.features).slice(0, 3).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

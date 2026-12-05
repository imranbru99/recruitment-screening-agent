import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { submitApplication } from "@/server/actions/hiring";
import { ActionForm } from "@/components/action-form";
import { JsonLd } from "@/components/json-ld";
import { ArticleBody } from "@/components/article";
import { Field, Honeypot, TextArea } from "@/components/ui";
import { getAuthContext } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const role = await prisma.jobPost.findUnique({ where: { id } });
  if (!role) return { title: "Role" };
  return {
    title: role.title,
    description: `${role.title} on the ${role.team} team in ${role.location}.`,
  };
}

export default async function RoleDetailPage({ params }: Params) {
  const { id } = await params;
  const [role, ctx] = await Promise.all([
    prisma.jobPost.findUnique({
      where: { id },
      include: { skills: { include: { skill: true }, orderBy: { skill: { name: "asc" } } } },
    }),
    getAuthContext(),
  ]);
  if (!role) notFound();
  const required = role.skills.filter((row) => row.required);
  const optional = role.skills.filter((row) => !row.required);

  return (
    <article className="mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-[1.2fr_0.8fr]">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "JobPosting",
          title: role.title,
          description: role.description,
          datePosted: role.createdAt.toISOString(),
          hiringOrganization: { "@type": "Organization", name: site.name },
          jobLocation: { "@type": "Place", name: role.location },
          employmentType: "OTHER",
        }}
      />
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{role.team}</p>
        <h1 className="mt-2 font-serif text-5xl">{role.title}</h1>
        <p className="mt-2 text-muted">{role.location} · {role.status === "open" ? "Open" : "Closed"}</p>
        <div className="mt-6">
          <ArticleBody content={role.description} />
        </div>
        <h2 className="mt-8 font-serif text-2xl">Required skills</h2>
        <ul className="mt-2 grid gap-1">
          {required.map((row) => (
            <li key={row.id}>{row.skill.name}</li>
          ))}
        </ul>
        {required.length === 0 ? <p className="mt-2 text-sm text-muted">This role has no required skills yet, so overlap would be 0.</p> : null}
        <h2 className="mt-6 font-serif text-2xl">Optional skills</h2>
        <ul className="mt-2 grid gap-1">
          {optional.map((row) => (
            <li key={row.id}>{row.skill.name}</li>
          ))}
        </ul>
        {optional.length === 0 ? <p className="mt-2 text-sm text-muted">None listed.</p> : null}
        <p className="mt-6 text-sm text-muted">
          Optional skills do not change the overlap score. The form does not ask for age, gender, race, or a photo.
        </p>
      </div>
      <aside className="card h-fit p-5">
        {role.status === "open" ? (
          <>
            <h2 className="font-serif text-2xl">Apply</h2>
            <p className="mt-2 text-sm text-muted">Name the skills you can use on this role. Write them in plain text.</p>
            <ActionForm action={submitApplication} submitLabel="Submit application" className="mt-4 grid gap-4">
              <input type="hidden" name="jobId" value={role.id} />
              <Honeypot />
              <Field label="Your name" name="candidateName" required maxLength={120} defaultValue={ctx?.user.name ?? ""} />
              <Field label="Email" name="email" type="email" required defaultValue={ctx?.user.email ?? ""} />
              <TextArea
                label="Skills"
                name="skillsText"
                required
                hint="Example: TypeScript, React, PostgreSQL, Node.js"
                rows={6}
              />
            </ActionForm>
          </>
        ) : (
          <>
            <h2 className="font-serif text-2xl">Applications are closed</h2>
            <p className="mt-2 text-sm text-muted">This role is no longer accepting applications. Browse the open list for a current role.</p>
            <a className="btn btn-secondary mt-4" href="/roles">Open roles</a>
          </>
        )}
      </aside>
    </article>
  );
}

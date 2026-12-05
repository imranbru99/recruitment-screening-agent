import type { Metadata } from "next";
import { createSkill, deleteSkill, renameSkill } from "@/server/actions/hiring";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("skills.read");
  const query = await searchParams;
  const skills = await prisma.skill.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { jobs: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Catalog" title="Skills" description="Skill names are matched as whole phrases. Java does not match JavaScript. A skill that is still attached to a role cannot be deleted." />
      <Flash ok={query.ok} error={query.error} />
      <div className="grid gap-3">
        {skills.map((skill) => (
          <article key={skill.id} className="card flex flex-wrap items-end justify-between gap-3 p-4">
            {ctx.permissions.has("skills.write") ? (
              <ActionForm action={renameSkill} submitLabel="Rename" className="grid min-w-[240px] flex-1 gap-3 md:grid-cols-[1fr_auto] md:items-end">
                <input type="hidden" name="id" value={skill.id} />
                <Field label={skill.name} name="name" required defaultValue={skill.name} />
              </ActionForm>
            ) : (
              <p className="font-semibold">{skill.name}</p>
            )}
            <p className="text-sm text-muted">On {skill._count.jobs} role{skill._count.jobs === 1 ? "" : "s"}</p>
            {ctx.permissions.has("skills.delete") ? (
              <ConfirmForm action={deleteSkill} label="Delete" message={`Delete ${skill.name}?`} hidden={{ id: skill.id }} />
            ) : null}
          </article>
        ))}
      </div>
      {ctx.permissions.has("skills.write") ? (
        <section className="card max-w-xl p-5">
          <h2 className="mb-4 font-serif text-2xl">New skill</h2>
          <ActionForm action={createSkill} submitLabel="Add skill">
            <Field label="Name" name="name" required maxLength={80} hint="Examples: Node.js, C#, Boolean search" />
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}

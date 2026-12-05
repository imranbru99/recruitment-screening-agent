import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { attachSkill, deleteOpening, detachSkill, queueRoleRescore, updateOpening } from "@/server/actions/hiring";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Opening" };

export default async function OpeningEditPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("openings.read");
  const { id } = await params;
  const query = await searchParams;
  const [opening, skills] = await Promise.all([
    prisma.jobPost.findUnique({
      where: { id },
      include: { skills: { include: { skill: true }, orderBy: { skill: { name: "asc" } } } },
    }),
    prisma.skill.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!opening) notFound();
  const attached = new Set(opening.skills.map((row) => row.skillId));
  const available = skills.filter((skill) => !attached.has(skill.id));
  const canWrite = ctx.permissions.has("openings.write");

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Role" title={opening.title} description="Required skills are the denominator of the overlap score. Optional skills are shown to candidates and ignored by the formula." />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <ActionForm action={updateOpening} submitLabel={canWrite ? "Save opening" : undefined}>
          <input type="hidden" name="id" value={opening.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Title" name="title" required defaultValue={opening.title} disabled={!canWrite} />
            <Field label="Team" name="team" required defaultValue={opening.team} disabled={!canWrite} />
            <Field label="Location" name="location" required defaultValue={opening.location} disabled={!canWrite} />
            <SelectField label="Status" name="status" defaultValue={opening.status} disabled={!canWrite}>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
            </SelectField>
          </div>
          <TextArea label="Description" name="description" required rows={8} defaultValue={opening.description} disabled={!canWrite} />
        </ActionForm>
      </section>
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Skills on this role</h2>
        <ul className="mt-4 grid gap-3">
          {opening.skills.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
              <p>
                <span className="font-semibold">{row.skill.name}</span>
                <span className="ml-2 text-sm text-muted">{row.required ? "Required" : "Optional"}</span>
              </p>
              {canWrite ? (
                <ConfirmForm action={detachSkill} danger={false} label="Remove" message={`Remove ${row.skill.name} from this role?`} hidden={{ jobId: opening.id, skillId: row.skillId }} />
              ) : null}
            </li>
          ))}
        </ul>
        {opening.skills.length === 0 ? <p className="mt-3 text-sm text-muted">No skills attached yet.</p> : null}
        {canWrite && available.length > 0 ? (
          <form action={attachSkill} className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
            <input type="hidden" name="jobId" value={opening.id} />
            <SelectField label="Add a skill" name="skillId" required>
              {available.map((skill) => (
                <option key={skill.id} value={skill.id}>{skill.name}</option>
              ))}
            </SelectField>
            <CheckField label="Required" name="required" value="true" defaultChecked />
            <button className="btn btn-secondary w-fit" type="submit">Attach skill</button>
          </form>
        ) : null}
        {ctx.permissions.has("applications.score") ? (
          <form action={queueRoleRescore} className="mt-4">
            <input type="hidden" name="jobId" value={opening.id} />
            <button className="btn btn-secondary" type="submit">Queue rescore for every application</button>
          </form>
        ) : null}
      </section>
      {ctx.permissions.has("openings.delete") ? (
        <ConfirmForm action={deleteOpening} label="Delete opening" message="Delete this opening? It stays if applications still point at it." hidden={{ id: opening.id }} />
      ) : null}
    </div>
  );
}

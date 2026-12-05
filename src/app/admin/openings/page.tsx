import type { Metadata } from "next";
import { createOpening } from "@/server/actions/hiring";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Openings" };

export default async function OpeningsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("openings.read");
  const query = await searchParams;
  const openings = await prisma.jobPost.findMany({
    orderBy: { title: "asc" },
    include: { _count: { select: { applications: true, skills: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Roles" title="Openings" description="A role is open or closed. Required skills are attached on the role page and drive the overlap score." />
      <Flash ok={query.ok} error={query.error} />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr>
              {["Title", "Team", "Location", "Status", "Skills", "Applications", ""].map((column) => (
                <th key={column || "edit"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {openings.map((opening) => (
              <tr key={opening.id}>
                <td className="td">{opening.title}</td>
                <td className="td">{opening.team}</td>
                <td className="td">{opening.location}</td>
                <td className="td">{labelOf(opening.status)}</td>
                <td className="td">{opening._count.skills}</td>
                <td className="td">{opening._count.applications}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/openings/${opening.id}`}>Edit</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ctx.permissions.has("openings.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">New opening</h2>
          <ActionForm action={createOpening} submitLabel="Create opening">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Title" name="title" required maxLength={140} />
              <Field label="Team" name="team" required maxLength={80} />
              <Field label="Location" name="location" required maxLength={80} />
              <SelectField label="Status" name="status" defaultValue="open">
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </SelectField>
            </div>
            <TextArea label="Description" name="description" required rows={8} hint="Write the work, not a stock paragraph. Separate paragraphs with a blank line." />
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}

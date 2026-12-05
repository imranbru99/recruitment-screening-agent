import type { Metadata } from "next";
import { createApplication } from "@/server/actions/hiring";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, Pager, ScoreBadge, SelectField, TextArea } from "@/components/ui";
import { APPLICATION_STATUSES, labelOf } from "@/lib/constants";
import { formatDate, pageWindow } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; page?: string; status?: string; q?: string }>;
}) {
  const ctx = await requirePermission("applications.read");
  const query = await searchParams;
  const { page, size, skip } = pageWindow(query.page);
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { candidateName: { contains: query.q } },
            { email: { contains: query.q } },
          ],
        }
      : {}),
  };
  const [rows, total, openings, flags] = await Promise.all([
    prisma.application.findMany({
      where,
      include: { job: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: size,
    }),
    prisma.application.count({ where }),
    prisma.jobPost.findMany({ orderBy: { title: "asc" } }),
    getFlags(),
  ]);
  const pages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Records"
        title="Applications"
        description="Creating an application queues APPLICATION_SCORE. The worker writes the score only when scoringEnabled is on."
        action={<a className="btn btn-secondary" href="/api/export/applications">Export CSV</a>}
      />
      <Flash ok={query.ok} error={query.error} />
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="grid gap-1 text-sm font-semibold">
          Search
          <input className="field" name="q" defaultValue={query.q ?? ""} placeholder="Name or email" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Status
          <select className="field" name="status" defaultValue={query.status ?? ""}>
            <option value="">Any</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>{labelOf(status)}</option>
            ))}
          </select>
        </label>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr>
              {["Candidate", "Role", "Status", "Score", "Applied", ""].map((column) => (
                <th key={column || "open"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="td">
                  {row.candidateName}
                  <span className="block text-muted">{row.email}</span>
                </td>
                <td className="td">{row.job.title}</td>
                <td className="td">{labelOf(row.status)}</td>
                <td className="td">{flags.scoringEnabled ? <ScoreBadge score={row.score} scored={Boolean(row.scoredAt)} /> : "Hidden"}</td>
                <td className="td">{formatDate(row.createdAt)}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/applications/${row.id}`}>Open</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? <p className="text-sm text-muted">No applications match this filter.</p> : null}
      <Pager page={page} pages={pages} path="/admin/applications" query={{ q: query.q, status: query.status }} />
      {ctx.permissions.has("applications.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">Add an application</h2>
          <ActionForm action={createApplication} submitLabel="Save and queue score">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Candidate name" name="candidateName" required maxLength={120} />
              <Field label="Email" name="email" type="email" required />
              <SelectField label="Role" name="jobId" required>
                {openings.map((opening) => (
                  <option key={opening.id} value={opening.id}>{opening.title}</option>
                ))}
              </SelectField>
              <SelectField label="Status" name="status" defaultValue="new">
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>{labelOf(status)}</option>
                ))}
              </SelectField>
            </div>
            <TextArea label="Skills text" name="skillsText" required rows={5} hint="Plain text only. Do not paste age, gender, race, or a photo description." />
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}

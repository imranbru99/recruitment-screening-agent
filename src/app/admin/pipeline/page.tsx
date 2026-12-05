import type { Metadata } from "next";
import { PageHeader, ScoreBadge } from "@/components/ui";
import { APPLICATION_STATUSES, labelOf } from "@/lib/constants";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  await requirePermission("applications.read");
  const query = await searchParams;
  const [applications, openings, flags] = await Promise.all([
    prisma.application.findMany({
      where: query.job ? { jobId: query.job } : undefined,
      include: { job: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    prisma.jobPost.findMany({ orderBy: { title: "asc" } }),
    getFlags(),
  ]);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Desk"
        title="Pipeline"
        description="Move from the card into the application to score overlap, change status, or propose a slot. Rejected and hired stay human decisions."
        action={
          <a className="btn btn-secondary" href="/api/export/applications">
            Export CSV
          </a>
        }
      />
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="grid gap-1 text-sm font-semibold">
          Opening
          <select className="field" name="job" defaultValue={query.job ?? ""}>
            <option value="">All openings</option>
            {openings.map((opening) => (
              <option key={opening.id} value={opening.id}>{opening.title}</option>
            ))}
          </select>
        </label>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      <div className="grid gap-3 xl:grid-cols-5">
        {APPLICATION_STATUSES.map((status) => {
          const rows = applications.filter((row) => row.status === status);
          return (
            <section key={status} className="grid content-start gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{labelOf(status)} · {rows.length}</h2>
              {rows.map((row) => (
                <a key={row.id} href={`/admin/applications/${row.id}`} className="card block p-3 no-underline">
                  <p className="font-semibold">{row.candidateName}</p>
                  <p className="text-sm text-muted">{row.job.title}</p>
                  {flags.scoringEnabled ? (
                    <span className="mt-2 inline-block">
                      <ScoreBadge score={row.score} scored={Boolean(row.scoredAt)} />
                    </span>
                  ) : null}
                </a>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

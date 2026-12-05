import type { Metadata } from "next";
import { HorizontalBars } from "@/components/charts";
import { PageHeader, ScoreBadge } from "@/components/ui";
import { APPLICATION_STATUSES, SCORE_BANDS, labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminHomePage() {
  const ctx = await requirePermission("admin.access");
  const [applications, openings, interviews, flags] = await Promise.all([
    prisma.application.findMany({ select: { status: true, score: true, scoredAt: true } }),
    prisma.jobPost.count({ where: { status: "open" } }),
    prisma.interview.findMany({
      where: { status: { in: ["proposed", "confirmed"] }, start: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      include: { application: { include: { job: true } } },
      orderBy: { start: "asc" },
      take: 6,
    }),
    getFlags(),
  ]);

  const statusItems = APPLICATION_STATUSES.map((status) => ({
    label: labelOf(status),
    value: applications.filter((row) => row.status === status).length,
  }));
  const scored = applications.filter((row) => row.scoredAt);
  const bandItems = SCORE_BANDS.map((band) => ({
    label: band.label,
    value: scored.filter((row) => row.score >= band.min && row.score <= band.max).length,
  }));
  const showCharts = ctx.permissions.has("analytics.read");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={flags.workspaceName}
        title="Hiring overview"
        description={
          showCharts
            ? "Applications by status, and score bands for applications that have been scored. Rejection is never automatic."
            : "Pipeline counts for the desk. Score charts are reserved for admins."
        }
        action={
          <a className="btn btn-primary" href="/admin/pipeline">
            Open pipeline
          </a>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <article className="card p-5">
          <p className="text-sm text-muted">Open roles</p>
          <p className="font-serif text-4xl">{openings}</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Applications</p>
          <p className="font-serif text-4xl">{applications.length}</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Scored</p>
          <p className="font-serif text-4xl">{scored.length}</p>
        </article>
      </div>
      {showCharts ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="font-serif text-2xl">Applications by status</h2>
            <div className="mt-4">
              <HorizontalBars label="Applications by status" items={statusItems} />
            </div>
          </section>
          <section className="card p-5">
            <h2 className="font-serif text-2xl">Score bands</h2>
            <p className="mt-1 text-sm text-muted">
              {flags.scoringEnabled ? "Counted only after a scoring job has written a score." : "Scoring is off. These bands use scores already stored."}
            </p>
            <div className="mt-4">
              <HorizontalBars label="Applications by score band" items={bandItems} />
            </div>
          </section>
        </div>
      ) : (
        <section className="card p-5">
          <h2 className="font-serif text-2xl">By status</h2>
          <ul className="mt-3 grid gap-1 text-sm">
            {statusItems.map((item) => (
              <li key={item.label}>{item.label}: {item.value}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Upcoming slots</h2>
        {interviews.length === 0 ? <p className="text-muted">No proposed or confirmed slots are on the calendar.</p> : null}
        {interviews.map((interview) => (
          <a key={interview.id} href={`/admin/interviews/${interview.id}`} className="card block p-4 no-underline">
            <p className="font-semibold">{interview.application.candidateName} · {interview.application.job.title}</p>
            <p className="text-sm text-muted">
              {labelOf(interview.status)} with {interview.interviewerName} · {formatWhen(interview.start)}
            </p>
            {flags.scoringEnabled ? (
              <span className="mt-2 inline-block">
                <ScoreBadge score={interview.application.score} scored={Boolean(interview.application.scoredAt)} />
              </span>
            ) : null}
          </a>
        ))}
      </section>
    </div>
  );
}

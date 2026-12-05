import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { confirmInterview } from "@/server/actions/interviews";
import { OverlapPanel } from "@/components/overlap";
import { PageHeader, ScoreBadge } from "@/components/ui";
import { Flash } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { skillOverlapScore } from "@/lib/scoring";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Application" };

export default async function CandidateApplicationPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("applications.read");
  const { id } = await params;
  const query = await searchParams;
  const [application, flags] = await Promise.all([
    prisma.application.findUnique({
      where: { id },
      include: {
        job: { include: { skills: { include: { skill: true } } } },
        interviews: { orderBy: { start: "asc" } },
      },
    }),
    getFlags(),
  ]);
  if (!application || application.email !== ctx.user.email) notFound();
  const required = application.job.skills.filter((row) => row.required).map((row) => row.skill.name);
  const overlap = skillOverlapScore(required, application.skillsText);
  const canConfirm = ctx.permissions.has("interviews.confirm");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={application.job.team}
        title={application.job.title}
        description={`${labelOf(application.status)} · ${application.job.location}`}
        action={flags.scoringEnabled ? <ScoreBadge score={application.score} scored={Boolean(application.scoredAt)} /> : undefined}
      />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Overlap</h2>
        <div className="mt-3">
          <OverlapPanel enabled={flags.scoringEnabled} scored={Boolean(application.scoredAt)} storedScore={application.score} result={overlap} />
        </div>
      </section>
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Skills you sent</h2>
        <p className="mt-3 whitespace-pre-wrap text-sm">{application.skillsText}</p>
      </section>
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Interviews</h2>
        {application.interviews.length === 0 ? <p className="text-muted">No slot has been proposed yet.</p> : null}
        {application.interviews.map((interview) => (
          <article key={interview.id} className="card p-5">
            <p className="font-semibold">{labelOf(interview.status)} with {interview.interviewerName}</p>
            <p className="mt-1 text-sm text-muted">{formatWhen(interview.start)} to {formatWhen(interview.end)}</p>
            {interview.meetingNote ? <p className="mt-3 whitespace-pre-wrap text-sm">{interview.meetingNote}</p> : null}
            {canConfirm && interview.status === "proposed" ? (
              <form action={confirmInterview} className="mt-4">
                <input type="hidden" name="id" value={interview.id} />
                <button className="btn btn-primary" type="submit">Confirm this slot</button>
              </form>
            ) : null}
          </article>
        ))}
      </section>
    </div>
  );
}

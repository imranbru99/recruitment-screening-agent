import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteApplication, queueApplicationScoreAction, updateApplication } from "@/server/actions/hiring";
import { proposeInterview } from "@/server/actions/interviews";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { OverlapPanel } from "@/components/overlap";
import { Field, Flash, PageHeader, ScoreBadge, SelectField, TextArea } from "@/components/ui";
import { APPLICATION_STATUSES, labelOf } from "@/lib/constants";
import { defaultSlot, formatWhen } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { skillOverlapScore } from "@/lib/scoring";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Application" };

export default async function ApplicationAdminPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("applications.read");
  const { id } = await params;
  const query = await searchParams;
  const [application, openings, flags] = await Promise.all([
    prisma.application.findUnique({
      where: { id },
      include: {
        job: { include: { skills: { include: { skill: true } } } },
        interviews: { orderBy: { start: "asc" } },
      },
    }),
    prisma.jobPost.findMany({ orderBy: { title: "asc" } }),
    getFlags(),
  ]);
  if (!application) notFound();
  const required = application.job.skills.filter((row) => row.required).map((row) => row.skill.name);
  const optional = application.job.skills.filter((row) => !row.required).map((row) => row.skill.name);
  const overlap = skillOverlapScore(required, application.skillsText);
  const slot = defaultSlot();
  const canWrite = ctx.permissions.has("applications.write");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={application.job.title}
        title={application.candidateName}
        description={application.email}
        action={flags.scoringEnabled ? <ScoreBadge score={application.score} scored={Boolean(application.scoredAt)} /> : undefined}
      />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Overlap</h2>
        <p className="mt-2 text-sm text-muted">Optional, not scored: {optional.join(", ") || "none"}.</p>
        <div className="mt-3">
          <OverlapPanel enabled={flags.scoringEnabled} scored={Boolean(application.scoredAt)} storedScore={application.score} result={overlap} />
        </div>
        {ctx.permissions.has("applications.score") ? (
          <form action={queueApplicationScoreAction} className="mt-4">
            <input type="hidden" name="id" value={application.id} />
            <button className="btn btn-primary" type="submit">Queue overlap score</button>
          </form>
        ) : null}
        <p className="mt-3 text-sm text-muted">Run pending jobs from the job queue. The score never sets rejected or hired.</p>
      </section>
      {canWrite ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">Record</h2>
          <ActionForm action={updateApplication} submitLabel="Save application">
            <input type="hidden" name="id" value={application.id} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Candidate name" name="candidateName" required defaultValue={application.candidateName} />
              <Field label="Email" name="email" type="email" required defaultValue={application.email} />
              <SelectField label="Role" name="jobId" defaultValue={application.jobId}>
                {openings.map((opening) => (
                  <option key={opening.id} value={opening.id}>{opening.title}</option>
                ))}
              </SelectField>
              <SelectField label="Status" name="status" defaultValue={application.status} hint="Rejected and hired are human choices.">
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>{labelOf(status)}</option>
                ))}
              </SelectField>
            </div>
            <TextArea label="Skills text" name="skillsText" required rows={6} defaultValue={application.skillsText} />
          </ActionForm>
        </section>
      ) : null}
      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Interviews</h2>
        {application.interviews.map((interview) => (
          <a key={interview.id} href={`/admin/interviews/${interview.id}`} className="card block p-4 no-underline">
            <p className="font-semibold">{labelOf(interview.status)} · {interview.interviewerName}</p>
            <p className="text-sm text-muted">{formatWhen(interview.start)} to {formatWhen(interview.end)}</p>
          </a>
        ))}
        {application.interviews.length === 0 ? <p className="text-sm text-muted">No slots yet.</p> : null}
      </section>
      {ctx.permissions.has("interviews.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">Propose a slot</h2>
          <ActionForm action={proposeInterview} submitLabel="Propose interview">
            <input type="hidden" name="applicationId" value={application.id} />
            <Field label="Interviewer" name="interviewerName" required defaultValue={ctx.user.name} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Start" name="start" type="datetime-local" required defaultValue={slot.start} />
              <Field label="End" name="end" type="datetime-local" required defaultValue={slot.end} />
            </div>
            <TextArea label="Note" name="meetingNote" rows={4} hint="A short brief for the conversation. Leave it blank if you have nothing to add yet." />
          </ActionForm>
        </section>
      ) : null}
      {ctx.permissions.has("applications.delete") ? (
        <ConfirmForm action={deleteApplication} label="Delete application" message="Delete this application and its interviews?" hidden={{ id: application.id }} />
      ) : null}
    </div>
  );
}

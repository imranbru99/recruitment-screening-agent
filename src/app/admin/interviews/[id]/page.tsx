import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteInterview, updateInterview } from "@/server/actions/interviews";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { INTERVIEW_STATUSES, labelOf } from "@/lib/constants";
import { toDatetimeLocal } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Interview" };

export default async function InterviewEditPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("interviews.read");
  const { id } = await params;
  const query = await searchParams;
  const interview = await prisma.interview.findUnique({
    where: { id },
    include: { application: { include: { job: true } } },
  });
  if (!interview) notFound();
  const canWrite = ctx.permissions.has("interviews.write");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={interview.application.job.title}
        title={`${interview.application.candidateName}`}
        description={`${labelOf(interview.status)} slot. Times are stored from the datetime you enter on this server.`}
      />
      <Flash ok={query.ok} error={query.error} />
      <p className="text-sm">
        Application: <a className="font-semibold" href={`/admin/applications/${interview.applicationId}`}>{interview.application.candidateName}</a>
      </p>
      {canWrite ? (
        <section className="card p-5">
          <ActionForm action={updateInterview} submitLabel="Save interview">
            <input type="hidden" name="id" value={interview.id} />
            <Field label="Interviewer" name="interviewerName" required defaultValue={interview.interviewerName} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Start" name="start" type="datetime-local" required defaultValue={toDatetimeLocal(interview.start)} />
              <Field label="End" name="end" type="datetime-local" required defaultValue={toDatetimeLocal(interview.end)} />
            </div>
            <SelectField label="Status" name="status" defaultValue={interview.status}>
              {INTERVIEW_STATUSES.map((status) => (
                <option key={status} value={status}>{labelOf(status)}</option>
              ))}
            </SelectField>
            <TextArea label="Meeting note" name="meetingNote" rows={5} defaultValue={interview.meetingNote} />
          </ActionForm>
        </section>
      ) : (
        <p className="text-sm text-muted">{interview.meetingNote || "No note yet."}</p>
      )}
      {ctx.permissions.has("interviews.delete") ? (
        <ConfirmForm action={deleteInterview} label="Delete interview" message="Delete this interview slot?" hidden={{ id: interview.id }} />
      ) : null}
    </div>
  );
}

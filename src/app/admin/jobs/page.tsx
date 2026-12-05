import type { Metadata } from "next";
import { queueScoreFromMonitor, retryJob, runQueue } from "@/server/actions/jobs";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader, SelectField } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Job queue" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; processed?: string; retried?: string }>;
}) {
  await requirePermission("jobs.manage");
  const query = await searchParams;
  const [jobs, applications] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { createdBy: true } }),
    prisma.application.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { job: { select: { title: true } } },
    }),
  ]);
  const processed = Number.parseInt(query.processed || "", 10);
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Queue"
        title="Job monitor"
        description="APPLICATION_SCORE writes the overlap score when scoringEnabled is on. RESUME_PARSE is reserved for a future parser and fails if you enqueue it. This worker does not read resume files."
        action={
          <form action={runQueue}>
            <button className="btn btn-primary" type="submit">Run pending jobs</button>
          </form>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      {Number.isInteger(processed) ? <p role="status" className="banner-ok">Processed {processed} pending job{processed === 1 ? "" : "s"}.</p> : null}
      {query.retried ? <p role="status" className="banner-ok">Retry finished with status {query.retried}.</p> : null}
      <form action={queueScoreFromMonitor} className="card flex flex-wrap items-end gap-3 p-4">
        <SelectField label="Queue an APPLICATION_SCORE job" name="applicationId" required>
          {applications.map((row) => (
            <option key={row.id} value={row.id}>{row.candidateName} · {row.job.title}</option>
          ))}
        </SelectField>
        <button className="btn btn-secondary" type="submit">Queue score</button>
      </form>
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr>
              {["Type", "Status", "Attempts", "Note", "Created", ""].map((column) => (
                <th key={column || "retry"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className="td">{job.type}</td>
                <td className="td">{labelOf(job.status)}</td>
                <td className="td">{job.attempts}</td>
                <td className="td">{job.lastError || "—"}</td>
                <td className="td">{formatWhen(job.createdAt)}{job.createdBy ? ` · ${job.createdBy.name}` : ""}</td>
                <td className="td">
                  {job.status === "failed" || job.status === "completed" ? (
                    <ConfirmForm action={retryJob} danger={false} message="Run this job again?" label="Retry" hidden={{ id: job.id }} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

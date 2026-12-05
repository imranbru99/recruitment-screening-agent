import type { Metadata } from "next";
import { Flash, PageHeader } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Interviews" };

export default async function InterviewsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("interviews.read");
  const query = await searchParams;
  const interviews = await prisma.interview.findMany({
    include: { application: { include: { job: true } } },
    orderBy: { start: "desc" },
    take: 100,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Calendar" title="Interviews" description="Propose a slot from an application. Candidates confirm proposed slots from their own account." />
      <Flash ok={query.ok} error={query.error} />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr>
              {["When", "Candidate", "Role", "Interviewer", "Status", ""].map((column) => (
                <th key={column || "open"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {interviews.map((interview) => (
              <tr key={interview.id}>
                <td className="td">{formatWhen(interview.start)}</td>
                <td className="td">{interview.application.candidateName}</td>
                <td className="td">{interview.application.job.title}</td>
                <td className="td">{interview.interviewerName}</td>
                <td className="td">{labelOf(interview.status)}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/interviews/${interview.id}`}>Edit</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {interviews.length === 0 ? <p className="text-sm text-muted">No interviews yet.</p> : null}
    </div>
  );
}

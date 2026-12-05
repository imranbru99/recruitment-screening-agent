import type { Metadata } from "next";
import { EmptyState, Flash, PageHeader, ScoreBadge } from "@/components/ui";
import { labelOf } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "My applications" };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("applications.read");
  const query = await searchParams;
  const [applications, flags] = await Promise.all([
    prisma.application.findMany({
      where: { email: ctx.user.email },
      include: { job: true, interviews: { orderBy: { start: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    getFlags(),
  ]);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Candidate"
        title="My applications"
        description="These are the applications filed with your account email. Status changes when the hiring team screens or books a conversation."
        action={
          <a className="btn btn-primary" href="/roles">
            Browse open roles
          </a>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      {ctx.permissions.has("admin.access") ? (
        <p className="text-sm text-muted">This list is only applications under your email. The hiring pipeline is on the desk.</p>
      ) : null}
      {applications.length === 0 ? (
        <EmptyState title="No applications yet" body="Apply to an open role with this email and it will show up here." href="/roles" label="See open roles" />
      ) : (
        <div className="card overflow-x-auto" tabIndex={0}>
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">Your applications</caption>
            <thead>
              <tr>
                {["Role", "Status", "Score", "Interviews", "Applied", ""].map((column) => (
                  <th key={column || "open"} className="th">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {applications.map((row) => (
                <tr key={row.id}>
                  <td className="td">
                    <a className="font-semibold" href={`/applications/${row.id}`}>{row.job.title}</a>
                    <span className="block text-muted">{row.job.team}</span>
                  </td>
                  <td className="td">{labelOf(row.status)}</td>
                  <td className="td">{flags.scoringEnabled ? <ScoreBadge score={row.score} scored={Boolean(row.scoredAt)} /> : "Hidden"}</td>
                  <td className="td">{row.interviews.map((item) => labelOf(item.status)).join(", ") || "None"}</td>
                  <td className="td">{formatDate(row.createdAt)}</td>
                  <td className="td">
                    <a className="btn btn-secondary btn-small" href={`/applications/${row.id}`}>Open</a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

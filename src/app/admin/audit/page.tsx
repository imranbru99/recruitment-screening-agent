import type { Metadata } from "next";
import { PageHeader, Pager } from "@/components/ui";
import { formatWhen, pageWindow } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePermission("audit.read");
  const query = await searchParams;
  const { page, size, skip } = pageWindow(query.page, 20);
  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: size,
    }),
    prisma.auditLog.count(),
  ]);
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="History" title="Audit log" description="Sign-ins, application changes, interview updates, role edits, and queue runs are written here." />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr>
              {["When", "Actor", "Action", "Entity", "Meta"].map((column) => (
                <th key={column} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="td">{formatWhen(row.createdAt)}</td>
                <td className="td">{row.user?.name ?? "System"}</td>
                <td className="td">{row.action}</td>
                <td className="td">{row.entity}{row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}</td>
                <td className="td">{row.meta || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} path="/admin/audit" query={{}} />
    </div>
  );
}

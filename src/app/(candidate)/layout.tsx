import { CandidateShell } from "@/components/shells";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireUser();
  const unread = await prisma.notification.count({ where: { userId: ctx.user.id, read: false } });
  return (
    <CandidateShell name={ctx.user.name} role={ctx.role} unread={unread} admin={ctx.permissions.has("admin.access")}>
      {children}
    </CandidateShell>
  );
}

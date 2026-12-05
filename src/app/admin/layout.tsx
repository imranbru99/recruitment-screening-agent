import { forbidden } from "next/navigation";
import { AdminShell } from "@/components/shells";
import { requireUser } from "@/lib/guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireUser();
  if (!ctx.permissions.has("admin.access")) forbidden();
  return (
    <AdminShell name={ctx.user.name} role={ctx.role}>
      {children}
    </AdminShell>
  );
}

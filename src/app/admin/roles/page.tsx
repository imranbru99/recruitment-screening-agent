import type { Metadata } from "next";
import { createRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { PERMISSIONS } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Access roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("roles.read");
  const query = await searchParams;
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true, permissions: true } } },
  });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Access"
        title="Access roles"
        description="Permissions live in the database. The seeded staff role cannot edit roles or delete users. Those checks run again on every action."
      />
      <Flash ok={query.ok} error={query.error} />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr>
              {["Role", "People", "Permissions", ""].map((column) => (
                <th key={column || "open"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td className="td">
                  {role.name}
                  <span className="block text-muted">{role.description}</span>
                </td>
                <td className="td">{role._count.users}</td>
                <td className="td">{role._count.permissions}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/roles/${role.id}`}>Open</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ctx.permissions.has("roles.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">New role</h2>
          <ActionForm action={createRole} submitLabel="Create role">
            <Field label="Name" name="name" required hint="Uppercase, such as HIRING_LEAD" />
            <TextArea label="Description" name="description" required rows={3} />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Permissions</legend>
              {PERMISSIONS.map((permission) => (
                <CheckField key={permission.key} label={`${permission.key} — ${permission.description}`} name="permission" value={permission.key} />
              ))}
            </fieldset>
          </ActionForm>
        </section>
      ) : (
        <p className="text-sm text-muted">You can read roles. Editing them requires roles.write, which the staff role does not have.</p>
      )}
    </div>
  );
}

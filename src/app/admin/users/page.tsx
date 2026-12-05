import type { Metadata } from "next";
import { createUser } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("users.read");
  const query = await searchParams;
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ include: { role: true }, orderBy: { name: "asc" } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const assignable = ctx.role === "ADMIN" ? roles : roles.filter((role) => role.name !== "ADMIN");
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Access"
        title="Users"
        description="Staff can create candidate and staff accounts. Only an admin can assign the admin role or delete a user."
      />
      <Flash ok={query.ok} error={query.error} />
      <div className="card overflow-x-auto" tabIndex={0}>
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr>
              {["Name", "Email", "Role", "Joined", ""].map((column) => (
                <th key={column || "edit"} className="th">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className="td">{user.name}</td>
                <td className="td">{user.email}</td>
                <td className="td">{user.role.name}</td>
                <td className="td">{formatDate(user.createdAt)}</td>
                <td className="td"><a className="btn btn-secondary btn-small" href={`/admin/users/${user.id}`}>Edit</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ctx.permissions.has("users.write") ? (
        <section className="card p-5">
          <h2 className="mb-4 font-serif text-2xl">Create user</h2>
          <ActionForm action={createUser} submitLabel="Create user">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" name="name" required maxLength={80} />
              <Field label="Email" name="email" type="email" required />
              <Field label="Password" name="password" type="password" required minLength={8} autoComplete="new-password" />
              <Field label="Headline" name="title" maxLength={120} />
              <Field label="Phone" name="phone" maxLength={40} />
              <SelectField label="Role" name="roleId" required defaultValue={assignable.find((role) => role.name === "USER")?.id}>
                {assignable.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </SelectField>
              <SelectField label="Timezone" name="timezone" defaultValue="America/New_York">
                {TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </SelectField>
            </div>
          </ActionForm>
        </section>
      ) : null}
    </div>
  );
}

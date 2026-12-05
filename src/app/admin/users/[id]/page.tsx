import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteUser, updateUser } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader, SelectField } from "@/components/ui";
import { TIMEZONES } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "User" };

export default async function UserEditPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("users.read");
  const { id } = await params;
  const query = await searchParams;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  const assignable = ctx.role === "ADMIN" ? roles : roles.filter((role) => role.name !== "ADMIN");
  const locked = ctx.role !== "ADMIN" && user.role.name === "ADMIN";
  const canWrite = ctx.permissions.has("users.write") && !locked;

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow={user.role.name} title={user.name} description={user.email} />
      <Flash ok={query.ok} error={query.error} />
      {locked ? <p className="banner-ok">Only an admin can change an admin account.</p> : null}
      {canWrite ? (
        <section className="card p-5">
          <ActionForm action={updateUser} submitLabel="Save user">
            <input type="hidden" name="id" value={user.id} />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" name="name" required defaultValue={user.name} />
              <Field label="Email" name="email" type="email" required defaultValue={user.email} />
              <Field label="New password" name="password" type="password" autoComplete="new-password" hint="Leave blank to keep the current password." />
              <Field label="Headline" name="title" defaultValue={user.title} />
              <Field label="Phone" name="phone" defaultValue={user.phone} />
              <SelectField label="Role" name="roleId" defaultValue={user.roleId}>
                {assignable.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </SelectField>
              <SelectField label="Timezone" name="timezone" defaultValue={user.timezone}>
                {TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>{zone}</option>
                ))}
              </SelectField>
            </div>
          </ActionForm>
        </section>
      ) : null}
      {ctx.permissions.has("users.delete") && user.id !== ctx.user.id ? (
        <ConfirmForm action={deleteUser} label="Delete user" message={`Delete ${user.name}?`} hidden={{ id: user.id }} />
      ) : null}
    </div>
  );
}

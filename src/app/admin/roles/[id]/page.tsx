import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteRole, updateRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { PERMISSIONS, SYSTEM_ROLES } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> };

export const metadata: Metadata = { title: "Access role" };

export default async function RoleEditPage({ params, searchParams }: Params) {
  const ctx = await requirePermission("roles.read");
  const { id } = await params;
  const query = await searchParams;
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: { include: { permission: true } } },
  });
  if (!role) notFound();
  const selected = new Set(role.permissions.map((row) => row.permission.key));
  const system = (SYSTEM_ROLES as readonly string[]).includes(role.name);
  const canWrite = ctx.permissions.has("roles.write");

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Access" title={role.name} description={role.description} />
      <Flash ok={query.ok} error={query.error} />
      {canWrite ? (
        <section className="card p-5">
          <ActionForm action={updateRole} submitLabel="Save role">
            <input type="hidden" name="id" value={role.id} />
            <Field label="Name" name="name" required defaultValue={role.name} disabled={system} hint={system ? "System role names stay fixed." : "Uppercase name"} />
            <TextArea label="Description" name="description" required rows={3} defaultValue={role.description} />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold">Permissions</legend>
              {PERMISSIONS.map((permission) => (
                <CheckField
                  key={permission.key}
                  label={`${permission.key} — ${permission.description}`}
                  name="permission"
                  value={permission.key}
                  defaultChecked={selected.has(permission.key)}
                />
              ))}
            </fieldset>
          </ActionForm>
        </section>
      ) : (
        <ul className="grid gap-1 text-sm">
          {PERMISSIONS.filter((permission) => selected.has(permission.key)).map((permission) => (
            <li key={permission.key}>{permission.key} — {permission.description}</li>
          ))}
        </ul>
      )}
      {canWrite && !system ? (
        <ConfirmForm action={deleteRole} label="Delete role" message="Delete this role? It must have no users." hidden={{ id: role.id }} />
      ) : null}
    </div>
  );
}

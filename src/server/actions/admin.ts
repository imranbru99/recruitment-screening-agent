"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";
import { SYSTEM_ROLES } from "@/lib/constants";
import { formString } from "@/lib/format";
import { getFlags, upsertSetting } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import type { ActionState } from "@/lib/types";
import { issue, passwordSchema, roleSchema, settingsSchema, userCreateSchema, userUpdateSchema } from "@/lib/validators";
import { touch } from "../revalidate";

async function assertCanAssign(actorRole: string, actorId: string, roleId: string, targetUserId?: string) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) return "Choose a role that still exists.";
  if (targetUserId && targetUserId === actorId && role.name !== actorRole) {
    return "You cannot change your own access role.";
  }
  if (actorRole !== "ADMIN" && role.name === "ADMIN") {
    return "Only an admin can assign the admin role.";
  }
  if (targetUserId && actorRole !== "ADMIN") {
    const target = await prisma.user.findUnique({ where: { id: targetUserId }, include: { role: true } });
    if (target?.role.name === "ADMIN") return "Only an admin can change an admin account.";
  }
  return null;
}

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const parsed = userCreateSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    password: formString(formData, "password"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
    roleId: formString(formData, "roleId"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const blocked = await assertCanAssign(ctx.role, ctx.user.id, parsed.data.roleId);
  if (blocked) return { error: blocked };

  const { password, ...profile } = parsed.data;
  try {
    const user = await prisma.user.create({
      data: {
        ...profile,
        passwordHash: await hashPassword(password),
      },
    });
    await writeAudit({ userId: ctx.user.id, action: "user.create", entity: "User", entityId: user.id });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }
  touch(["/admin/users"]);
  redirect("/admin/users?ok=saved");
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const id = formString(formData, "id");
  const parsed = userUpdateSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    password: formString(formData, "password"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
    roleId: formString(formData, "roleId"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  if (parsed.data.password && !passwordSchema.safeParse(parsed.data.password).success) {
    return { error: issue(passwordSchema.safeParse(parsed.data.password).error!) };
  }
  const blocked = await assertCanAssign(ctx.role, ctx.user.id, parsed.data.roleId, id);
  if (blocked) return { error: blocked };

  try {
    await prisma.user.update({
      where: { id },
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        title: parsed.data.title,
        phone: parsed.data.phone,
        timezone: parsed.data.timezone,
        roleId: parsed.data.roleId,
        ...(parsed.data.password ? { passwordHash: await hashPassword(parsed.data.password) } : {}),
      },
    });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "user.update", entity: "User", entityId: id });
  touch(["/admin/users", `/admin/users/${id}`]);
  redirect(`/admin/users/${id}?ok=saved`);
}

export async function deleteUser(formData: FormData) {
  const ctx = await requirePermission("users.delete");
  const id = formString(formData, "id");
  if (id === ctx.user.id) redirect(`/admin/users/${id}?error=own-role`);
  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) redirect("/admin/users?error=missing");
  if (target.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) redirect(`/admin/users/${id}?error=in-use`);
  }
  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    const message = prismaMessage(error, "");
    if (message) redirect(`/admin/users/${id}?error=in-use`);
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "user.delete", entity: "User", entityId: id });
  touch(["/admin/users"]);
  redirect("/admin/users?ok=deleted");
}

export async function createRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("roles.write");
  const parsed = roleSchema.safeParse({
    name: formString(formData, "name").toUpperCase(),
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const keys = formData.getAll("permission").filter((value): value is string => typeof value === "string");
  if (keys.length === 0) return { error: "Choose at least one permission." };
  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  if (permissions.length !== keys.length) return { error: "One of those permissions is no longer available." };

  try {
    const role = await prisma.role.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        permissions: { create: permissions.map((permission) => ({ permissionId: permission.id })) },
      },
    });
    await writeAudit({ userId: ctx.user.id, action: "role.create", entity: "Role", entityId: role.id });
    touch(["/admin/roles"]);
    redirect(`/admin/roles/${role.id}?ok=saved`);
  } catch (error) {
    const message = prismaMessage(error, "A role with that name already exists.");
    if (message) return { error: message };
    throw error;
  }
}

export async function updateRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const existing = await prisma.role.findUnique({ where: { id } });
  if (!existing) return { error: "That role is no longer available." };
  const systemNames: readonly string[] = SYSTEM_ROLES;
  const parsed = roleSchema.safeParse({
    name: systemNames.includes(existing.name) ? existing.name : formString(formData, "name").toUpperCase(),
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  let keys = formData.getAll("permission").filter((value): value is string => typeof value === "string");
  if (existing.name === "ADMIN") {
    keys = Array.from(new Set([...keys, "admin.access", "users.delete", "roles.write", "analytics.read"]));
  }
  if (keys.length === 0) return { error: "Choose at least one permission." };
  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  if (permissions.length !== keys.length) return { error: "One of those permissions is no longer available." };

  try {
    await prisma.$transaction([
      prisma.role.update({ where: { id }, data: { name: parsed.data.name, description: parsed.data.description } }),
      prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      prisma.rolePermission.createMany({
        data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
      }),
    ]);
  } catch (error) {
    const message = prismaMessage(error, "A role with that name already exists.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "role.update", entity: "Role", entityId: id });
  touch(["/admin/roles", `/admin/roles/${id}`]);
  redirect(`/admin/roles/${id}?ok=saved`);
}

export async function deleteRole(formData: FormData) {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) redirect("/admin/roles?error=missing");
  if ((SYSTEM_ROLES as readonly string[]).includes(role.name)) {
    redirect(`/admin/roles/${id}?error=in-use`);
  }
  try {
    await prisma.role.delete({ where: { id } });
  } catch (error) {
    const message = prismaMessage(error, "");
    if (message) redirect(`/admin/roles/${id}?error=in-use`);
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "role.delete", entity: "Role", entityId: id });
  touch(["/admin/roles"]);
  redirect("/admin/roles?ok=deleted");
}

export async function saveWorkspaceSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("settings.write");
  const parsed = settingsSchema.safeParse({
    workspaceName: formString(formData, "workspaceName"),
    supportEmail: formString(formData, "supportEmail").toLowerCase(),
    scoringEnabled: formString(formData, "scoringEnabled") === "true",
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  await upsertSetting("workspaceName", parsed.data.workspaceName);
  await upsertSetting("supportEmail", parsed.data.supportEmail);
  await upsertSetting("scoringEnabled", parsed.data.scoringEnabled ? "true" : "false");
  await writeAudit({
    userId: ctx.user.id,
    action: "settings.update",
    entity: "Setting",
    meta: { scoringEnabled: parsed.data.scoringEnabled },
  });
  touch(["/admin/settings", "/admin", "/admin/applications"]);
  redirect("/admin/settings?ok=saved");
}

export async function readFlags() {
  return getFlags();
}

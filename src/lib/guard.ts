import { forbidden, redirect } from "next/navigation";
import { prisma } from "./prisma";
import { getSession } from "./session";

export async function getAuthContext() {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  if (!user) return null;
  const permissions = new Set(user.role.permissions.map((row) => row.permission.key));
  return { user, permissions, role: user.role.name, session };
}

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  if (!user) redirect("/logout");
  const permissions = new Set(user.role.permissions.map((row) => row.permission.key));
  return { user, permissions, role: user.role.name, session };
}

export async function requirePermission(key: string) {
  const ctx = await requireUser();
  if (!ctx.permissions.has(key)) forbidden();
  return ctx;
}

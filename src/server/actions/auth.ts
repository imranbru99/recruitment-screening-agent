"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { homeForRole } from "@/lib/constants";
import { formString, safeNext } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { clearSession, setSession } from "@/lib/session";
import type { ActionState } from "@/lib/types";
import { issue, loginSchema, registerSchema } from "@/lib/validators";

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formString(formData, "email").toLowerCase(),
    password: formString(formData, "password"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const since = new Date(Date.now() - 15 * 60 * 1000);
  const fails = await prisma.auditLog.count({
    where: { action: "auth.login_failed", createdAt: { gte: since }, meta: { contains: parsed.data.email } },
  });
  if (fails >= 8) return { error: "Too many sign-in attempts. Wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, include: { role: true } });
  const valid = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !valid) {
    await writeAudit({ action: "auth.login_failed", entity: "User", meta: { email: parsed.data.email } });
    return { error: "Email or password does not match our records." };
  }

  await setSession({ sub: user.id, email: user.email, role: user.role.name });
  await writeAudit({ userId: user.id, action: "auth.login", entity: "User", entityId: user.id });
  redirect(safeNext(formString(formData, "next"), user.role.name));
}

export async function register(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    password: formString(formData, "password"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const role = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!role) return { error: "Accounts are not ready yet. Run the database seed." };

  try {
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
        roleId: role.id,
      },
    });
    await setSession({ sub: user.id, email: user.email, role: "USER" });
    await writeAudit({ userId: user.id, action: "auth.register", entity: "User", entityId: user.id });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists. Log in instead.");
    if (message) return { error: message };
    throw error;
  }
  redirect(homeForRole("USER"));
}

export async function logout() {
  const { getSession } = await import("@/lib/session");
  const session = await getSession();
  if (session) {
    await writeAudit({ userId: session.sub, action: "auth.logout", entity: "User", entityId: session.sub });
  }
  await clearSession();
  redirect("/");
}

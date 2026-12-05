"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { formString } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { setSession } from "@/lib/session";
import type { ActionState } from "@/lib/types";
import { issue, passwordChangeSchema, profileSchema } from "@/lib/validators";
import { touch } from "../revalidate";

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formString(formData, "name"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
    email: formString(formData, "email").toLowerCase(),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const previousEmail = ctx.user.email;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: ctx.user.id },
        data: {
          name: parsed.data.name,
          title: parsed.data.title,
          phone: parsed.data.phone,
          timezone: parsed.data.timezone,
          email: parsed.data.email,
        },
      });
      if (previousEmail !== parsed.data.email) {
        await tx.application.updateMany({
          where: { email: previousEmail },
          data: { email: parsed.data.email },
        });
      }
    });
  } catch (error) {
    const message = prismaMessage(error, "That email is already in use.");
    if (message) return { error: message };
    throw error;
  }

  await setSession({ sub: ctx.user.id, email: parsed.data.email, role: ctx.role });
  await writeAudit({ userId: ctx.user.id, action: "profile.update", entity: "User", entityId: ctx.user.id });
  touch(["/profile", "/applications"]);
  redirect("/profile?ok=saved");
}

export async function updatePreferences(formData: FormData) {
  const ctx = await requireUser();
  await prisma.user.update({
    where: { id: ctx.user.id },
    data: {
      notifyInterviews: formString(formData, "notifyInterviews") === "true",
      notifyScreening: formString(formData, "notifyScreening") === "true",
    },
  });
  await writeAudit({ userId: ctx.user.id, action: "profile.preferences", entity: "User", entityId: ctx.user.id });
  touch(["/settings"]);
  redirect("/settings?ok=saved");
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireUser();
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formString(formData, "currentPassword"),
    newPassword: formString(formData, "newPassword"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const valid = await verifyPassword(parsed.data.currentPassword, ctx.user.passwordHash);
  if (!valid) return { error: "The current password does not match." };
  await prisma.user.update({
    where: { id: ctx.user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });
  await writeAudit({ userId: ctx.user.id, action: "profile.password", entity: "User", entityId: ctx.user.id });
  redirect("/profile?ok=saved");
}

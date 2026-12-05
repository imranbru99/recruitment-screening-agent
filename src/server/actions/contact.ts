"use server";

import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { contactSchema, issue } from "@/lib/validators";
import { touch } from "../revalidate";

export async function sendContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (formString(formData, "companyWebsite")) return { ok: "Thanks. We have the note." };
  const parsed = contactSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    company: formString(formData, "company"),
    plan: formString(formData, "plan"),
    message: formString(formData, "message"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const session = await getSession();
  const message = await prisma.contactMessage.create({ data: parsed.data });
  await writeAudit({
    userId: session?.sub,
    action: "contact.create",
    entity: "ContactMessage",
    entityId: message.id,
  });
  touch(["/admin/messages"]);
  return { ok: "Message received. It is stored in the contact inbox on this server." };
}

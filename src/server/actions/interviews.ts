"use server";

import { forbidden, redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString, parseLocalDateTime } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import type { ActionState } from "@/lib/types";
import { interviewSchema, issue } from "@/lib/validators";
import { touch } from "../revalidate";

function slotError(startRaw: string, endRaw: string) {
  const start = parseLocalDateTime(startRaw);
  const end = parseLocalDateTime(endRaw);
  if (!start || !end) return "Choose a valid start and end.";
  if (end <= start) return "The end time has to be after the start.";
  if (end.getTime() - start.getTime() > 8 * 60 * 60 * 1000) return "Keep a slot to 8 hours or less.";
  return null;
}

async function notifyCandidate(email: string, title: string, body: string) {
  const candidate = await prisma.user.findUnique({ where: { email } });
  if (candidate?.notifyInterviews) await notify(candidate.id, title, body);
}

async function notifyDesk(actorId: string, title: string, body: string) {
  const people = await prisma.user.findMany({
    where: {
      id: { not: actorId },
      notifyInterviews: true,
      role: { name: { in: ["ADMIN", "STAFF"] } },
    },
  });
  for (const person of people) await notify(person.id, title, body);
}

export async function proposeInterview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("interviews.write");
  const applicationId = formString(formData, "applicationId");
  const parsed = interviewSchema.safeParse({
    interviewerName: formString(formData, "interviewerName"),
    meetingNote: formString(formData, "meetingNote"),
    status: "proposed",
    start: formString(formData, "start"),
    end: formString(formData, "end"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const rangeError = slotError(parsed.data.start, parsed.data.end);
  if (rangeError) return { error: rangeError };

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: true },
  });
  if (!application) return { error: "That application is no longer available." };

  const interview = await prisma.interview.create({
    data: {
      applicationId,
      interviewerName: parsed.data.interviewerName,
      meetingNote: parsed.data.meetingNote,
      status: "proposed",
      start: parseLocalDateTime(parsed.data.start)!,
      end: parseLocalDateTime(parsed.data.end)!,
    },
  });
  if (application.status === "new" || application.status === "screened") {
    await prisma.application.update({ where: { id: applicationId }, data: { status: "interview" } });
  }
  await writeAudit({
    userId: ctx.user.id,
    action: "interview.propose",
    entity: "Interview",
    entityId: interview.id,
  });
  await notifyCandidate(
    application.email,
    `Interview proposed: ${application.job.title}`,
    `${parsed.data.interviewerName} proposed a slot for ${application.job.title}. Confirm it from your applications when the time works.`,
  );
  touch([
    `/admin/applications/${applicationId}`,
    "/admin/interviews",
    "/admin/pipeline",
    `/applications/${applicationId}`,
    "/notifications",
  ]);
  redirect(`/admin/interviews/${interview.id}?ok=saved`);
}

export async function updateInterview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("interviews.write");
  const id = formString(formData, "id");
  const parsed = interviewSchema.safeParse({
    interviewerName: formString(formData, "interviewerName"),
    meetingNote: formString(formData, "meetingNote"),
    status: formString(formData, "status"),
    start: formString(formData, "start"),
    end: formString(formData, "end"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const rangeError = slotError(parsed.data.start, parsed.data.end);
  if (rangeError) return { error: rangeError };

  let interview;
  try {
    interview = await prisma.interview.update({
      where: { id },
      data: {
        interviewerName: parsed.data.interviewerName,
        meetingNote: parsed.data.meetingNote,
        status: parsed.data.status,
        start: parseLocalDateTime(parsed.data.start)!,
        end: parseLocalDateTime(parsed.data.end)!,
      },
      include: { application: { include: { job: true } } },
    });
  } catch (error) {
    const message = prismaMessage(error, "That interview could not be saved.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "interview.update", entity: "Interview", entityId: id });
  if (parsed.data.status === "cancelled") {
    await notifyCandidate(
      interview.application.email,
      `Interview cancelled: ${interview.application.job.title}`,
      `${parsed.data.interviewerName} cancelled the slot for ${interview.application.job.title}.`,
    );
  }
  touch([`/admin/interviews/${id}`, "/admin/interviews", `/applications/${interview.applicationId}`, "/notifications"]);
  redirect(`/admin/interviews/${id}?ok=saved`);
}

export async function deleteInterview(formData: FormData) {
  const ctx = await requirePermission("interviews.delete");
  const id = formString(formData, "id");
  const existing = await prisma.interview.findUnique({ where: { id } });
  if (!existing) redirect("/admin/interviews?error=missing");
  await prisma.interview.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "interview.delete", entity: "Interview", entityId: id });
  touch(["/admin/interviews", `/admin/applications/${existing.applicationId}`, "/applications"]);
  redirect("/admin/interviews?ok=deleted");
}

export async function confirmInterview(formData: FormData) {
  const ctx = await requirePermission("interviews.confirm");
  const id = formString(formData, "id");
  const interview = await prisma.interview.findUnique({
    where: { id },
    include: { application: { include: { job: true } } },
  });
  if (!interview || interview.application.email !== ctx.user.email) forbidden();
  if (interview.status !== "proposed") redirect(`/applications/${interview.applicationId}?error=locked`);
  await prisma.interview.update({ where: { id }, data: { status: "confirmed" } });
  await writeAudit({ userId: ctx.user.id, action: "interview.confirm", entity: "Interview", entityId: id });
  await notifyDesk(
    ctx.user.id,
    `Interview confirmed: ${interview.application.candidateName}`,
    `${interview.application.candidateName} confirmed the slot for ${interview.application.job.title} with ${interview.interviewerName}.`,
  );
  touch([`/applications/${interview.applicationId}`, `/admin/interviews/${id}`, "/admin/interviews", "/notifications"]);
  redirect(`/applications/${interview.applicationId}?ok=confirmed`);
}

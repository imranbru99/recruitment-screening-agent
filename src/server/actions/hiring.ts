"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { getSession } from "@/lib/session";
import { requirePermission } from "@/lib/guard";
import { enqueueApplicationScore } from "@/lib/jobs";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import type { ActionState } from "@/lib/types";
import { applicationSchema, issue, openingSchema, publicApplySchema, skillSchema } from "@/lib/validators";
import { touch } from "../revalidate";

async function notifyNewApplication(candidateName: string, title: string) {
  const recipients = await prisma.user.findMany({
    where: { notifyScreening: true, role: { name: { in: ["ADMIN", "STAFF"] } } },
  });
  for (const recipient of recipients) {
    await notify(
      recipient.id,
      `New application: ${candidateName}`,
      `${candidateName} applied for ${title}. Queue or run an APPLICATION_SCORE job to store the overlap score.`,
    );
  }
}

export async function submitApplication(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (formString(formData, "companyWebsite")) return { ok: "Application saved." };
  const parsed = publicApplySchema.safeParse({
    jobId: formString(formData, "jobId"),
    candidateName: formString(formData, "candidateName"),
    email: formString(formData, "email").toLowerCase(),
    skillsText: formString(formData, "skillsText"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };

  const opening = await prisma.jobPost.findUnique({ where: { id: parsed.data.jobId } });
  if (!opening || opening.status !== "open") return { error: "That role is not open for applications." };

  try {
    const session = await getSession();
    const application = await prisma.application.create({
      data: { ...parsed.data, status: "new", score: 0 },
    });
    await enqueueApplicationScore(application.id, session?.sub);
    await writeAudit({
      userId: session?.sub,
      action: "application.create",
      entity: "Application",
      entityId: application.id,
      meta: { source: "public" },
    });
    await notifyNewApplication(application.candidateName, opening.title);
    touch(["/roles", `/roles/${opening.id}`, "/admin/applications", "/admin/pipeline", "/admin/jobs", "/applications"]);
    return { ok: "Application saved. An APPLICATION_SCORE job is queued." };
  } catch (error) {
    const message = prismaMessage(error, "An application for this role already uses that email.");
    if (message) return { error: message };
    throw error;
  }
}

export async function createApplication(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("applications.write");
  const parsed = applicationSchema.safeParse({
    jobId: formString(formData, "jobId"),
    candidateName: formString(formData, "candidateName"),
    email: formString(formData, "email").toLowerCase(),
    skillsText: formString(formData, "skillsText"),
    status: formString(formData, "status") || "new",
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const opening = await prisma.jobPost.findUnique({ where: { id: parsed.data.jobId } });
  if (!opening) return { error: "Choose a role that still exists." };

  try {
    const application = await prisma.application.create({ data: parsed.data });
    await enqueueApplicationScore(application.id, ctx.user.id);
    await writeAudit({
      userId: ctx.user.id,
      action: "application.create",
      entity: "Application",
      entityId: application.id,
    });
    touch(["/admin/applications", "/admin/pipeline", "/admin/jobs", "/applications"]);
    redirect(`/admin/applications/${application.id}?ok=queued`);
  } catch (error) {
    const message = prismaMessage(error, "An application for this role already uses that email.");
    if (message) return { error: message };
    throw error;
  }
}

export async function updateApplication(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("applications.write");
  const id = formString(formData, "id");
  const parsed = applicationSchema.safeParse({
    jobId: formString(formData, "jobId"),
    candidateName: formString(formData, "candidateName"),
    email: formString(formData, "email").toLowerCase(),
    skillsText: formString(formData, "skillsText"),
    status: formString(formData, "status"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  try {
    await prisma.application.update({ where: { id }, data: parsed.data });
  } catch (error) {
    const message = prismaMessage(error, "An application for this role already uses that email.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "application.update", entity: "Application", entityId: id });
  touch([`/admin/applications/${id}`, "/admin/applications", "/admin/pipeline", "/applications"]);
  redirect(`/admin/applications/${id}?ok=saved`);
}

export async function deleteApplication(formData: FormData) {
  const ctx = await requirePermission("applications.delete");
  const id = formString(formData, "id");
  try {
    await prisma.application.delete({ where: { id } });
  } catch (error) {
    if (prismaMessage(error, "")) redirect("/admin/applications?error=missing");
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "application.delete", entity: "Application", entityId: id });
  touch(["/admin/applications", "/admin/pipeline", "/admin/interviews", "/applications"]);
  redirect("/admin/applications?ok=deleted");
}

export async function queueApplicationScoreAction(formData: FormData) {
  const ctx = await requirePermission("applications.score");
  const id = formString(formData, "id");
  const application = await prisma.application.findUnique({ where: { id } });
  if (!application) redirect("/admin/applications?error=missing");
  await enqueueApplicationScore(id, ctx.user.id);
  await writeAudit({ userId: ctx.user.id, action: "application.score_queue", entity: "Application", entityId: id });
  touch(["/admin/jobs", `/admin/applications/${id}`]);
  redirect(`/admin/applications/${id}?ok=queued`);
}

export async function createOpening(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("openings.write");
  const parsed = openingSchema.safeParse({
    title: formString(formData, "title"),
    team: formString(formData, "team"),
    location: formString(formData, "location"),
    status: formString(formData, "status") || "open",
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const opening = await prisma.jobPost.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "opening.create", entity: "JobPost", entityId: opening.id });
  touch(["/admin/openings", "/roles", "/sitemap.xml"]);
  redirect(`/admin/openings/${opening.id}?ok=saved`);
}

export async function updateOpening(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("openings.write");
  const id = formString(formData, "id");
  const parsed = openingSchema.safeParse({
    title: formString(formData, "title"),
    team: formString(formData, "team"),
    location: formString(formData, "location"),
    status: formString(formData, "status"),
    description: formString(formData, "description"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  try {
    await prisma.jobPost.update({ where: { id }, data: parsed.data });
  } catch (error) {
    const message = prismaMessage(error, "That opening could not be saved.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "opening.update", entity: "JobPost", entityId: id });
  touch([`/admin/openings/${id}`, "/admin/openings", "/roles", `/roles/${id}`]);
  redirect(`/admin/openings/${id}?ok=saved`);
}

export async function deleteOpening(formData: FormData) {
  const ctx = await requirePermission("openings.delete");
  const id = formString(formData, "id");
  try {
    await prisma.jobPost.delete({ where: { id } });
  } catch (error) {
    const message = prismaMessage(error, "");
    if (message) redirect(`/admin/openings/${id}?error=in-use`);
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "opening.delete", entity: "JobPost", entityId: id });
  touch(["/admin/openings", "/roles"]);
  redirect("/admin/openings?ok=deleted");
}

async function skillNameTaken(name: string, exceptId?: string) {
  const skills = await prisma.skill.findMany({ select: { id: true, name: true } });
  return skills.some((skill) => skill.id !== exceptId && skill.name.toLowerCase() === name.toLowerCase());
}

export async function createSkill(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("skills.write");
  const parsed = skillSchema.safeParse({ name: formString(formData, "name") });
  if (!parsed.success) return { error: issue(parsed.error) };
  if (await skillNameTaken(parsed.data.name)) return { error: "That skill is already in the catalog." };
  const skill = await prisma.skill.create({ data: { name: parsed.data.name } });
  await writeAudit({ userId: ctx.user.id, action: "skill.create", entity: "Skill", entityId: skill.id });
  touch(["/admin/skills", "/admin/openings"]);
  redirect("/admin/skills?ok=saved");
}

export async function renameSkill(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("skills.write");
  const id = formString(formData, "id");
  const parsed = skillSchema.safeParse({ name: formString(formData, "name") });
  if (!parsed.success) return { error: issue(parsed.error) };
  if (await skillNameTaken(parsed.data.name, id)) return { error: "That skill is already in the catalog." };
  try {
    await prisma.skill.update({ where: { id }, data: { name: parsed.data.name } });
  } catch (error) {
    const message = prismaMessage(error, "That skill is already in the catalog.");
    if (message) return { error: message };
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "skill.update", entity: "Skill", entityId: id });
  touch(["/admin/skills", "/roles", "/admin/applications"]);
  redirect("/admin/skills?ok=saved");
}

export async function deleteSkill(formData: FormData) {
  const ctx = await requirePermission("skills.delete");
  const id = formString(formData, "id");
  try {
    await prisma.skill.delete({ where: { id } });
  } catch (error) {
    const message = prismaMessage(error, "");
    if (message) redirect("/admin/skills?error=in-use");
    throw error;
  }
  await writeAudit({ userId: ctx.user.id, action: "skill.delete", entity: "Skill", entityId: id });
  touch(["/admin/skills"]);
  redirect("/admin/skills?ok=deleted");
}

export async function attachSkill(formData: FormData) {
  const ctx = await requirePermission("openings.write");
  const jobId = formString(formData, "jobId");
  const skillId = formString(formData, "skillId");
  const required = formString(formData, "required") === "true";
  if (!skillId) redirect(`/admin/openings/${jobId}?error=missing`);
  await prisma.jobSkill.upsert({
    where: { jobId_skillId: { jobId, skillId } },
    update: { required },
    create: { jobId, skillId, required },
  });
  await writeAudit({
    userId: ctx.user.id,
    action: "opening.skill_attach",
    entity: "JobPost",
    entityId: jobId,
    meta: { skillId, required },
  });
  touch([`/admin/openings/${jobId}`, `/roles/${jobId}`]);
  redirect(`/admin/openings/${jobId}?ok=saved`);
}

export async function detachSkill(formData: FormData) {
  const ctx = await requirePermission("openings.write");
  const jobId = formString(formData, "jobId");
  const skillId = formString(formData, "skillId");
  await prisma.jobSkill.delete({ where: { jobId_skillId: { jobId, skillId } } });
  await writeAudit({
    userId: ctx.user.id,
    action: "opening.skill_detach",
    entity: "JobPost",
    entityId: jobId,
    meta: { skillId },
  });
  touch([`/admin/openings/${jobId}`, `/roles/${jobId}`]);
  redirect(`/admin/openings/${jobId}?ok=saved`);
}

export async function queueRoleRescore(formData: FormData) {
  const ctx = await requirePermission("applications.score");
  const jobId = formString(formData, "jobId");
  const applications = await prisma.application.findMany({ where: { jobId }, select: { id: true } });
  for (const application of applications) {
    await enqueueApplicationScore(application.id, ctx.user.id);
  }
  await writeAudit({
    userId: ctx.user.id,
    action: "opening.rescore",
    entity: "JobPost",
    entityId: jobId,
    meta: { count: applications.length },
  });
  touch(["/admin/jobs", `/admin/openings/${jobId}`]);
  redirect(`/admin/openings/${jobId}?ok=queued`);
}

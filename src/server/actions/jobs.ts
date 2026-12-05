"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { enqueueApplicationScore, processPendingJobs, runJob } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { touch } from "../revalidate";

export async function runQueue() {
  const ctx = await requirePermission("jobs.manage");
  const results = await processPendingJobs();
  await writeAudit({ userId: ctx.user.id, action: "jobs.run", entity: "Job", meta: { count: results.length } });
  touch(["/admin/jobs", "/admin", "/admin/pipeline", "/admin/applications", "/applications", "/notifications"]);
  redirect(`/admin/jobs?processed=${results.length}`);
}

export async function retryJob(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const id = formString(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) redirect("/admin/jobs?error=missing");
  await prisma.job.update({ where: { id }, data: { status: "pending", lastError: "", runAt: new Date() } });
  const result = await runJob(id);
  await writeAudit({
    userId: ctx.user.id,
    action: "jobs.retry",
    entity: "Job",
    entityId: id,
    meta: { status: result.status },
  });
  touch(["/admin/jobs", "/admin/applications", "/admin/pipeline", "/applications", "/notifications"]);
  redirect(`/admin/jobs?retried=${result.status}`);
}

export async function queueScoreFromMonitor(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const applicationId = formString(formData, "applicationId");
  const application = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!application) redirect("/admin/jobs?error=missing");
  await enqueueApplicationScore(applicationId, ctx.user.id);
  await writeAudit({
    userId: ctx.user.id,
    action: "jobs.enqueue",
    entity: "Job",
    entityId: applicationId,
    meta: { type: "APPLICATION_SCORE" },
  });
  touch(["/admin/jobs", `/admin/applications/${applicationId}`]);
  redirect("/admin/jobs?ok=queued");
}

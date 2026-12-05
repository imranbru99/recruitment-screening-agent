import { prisma } from "./prisma";
import { getFlags } from "./flags";
import { notify } from "./notify";
import { skillOverlapScore } from "./scoring";

export async function scoreApplication(applicationId: string) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: { include: { skills: { include: { skill: true } } } } },
  });
  if (!application) throw new Error("Application not found");

  const flags = await getFlags();
  if (!flags.scoringEnabled) {
    return { application, skipped: true as const, score: application.score };
  }

  const required = application.job.skills.filter((row) => row.required).map((row) => row.skill.name);
  const result = skillOverlapScore(required, application.skillsText);
  const nextStatus = application.status === "new" ? "screened" : application.status;
  const updated = await prisma.application.update({
    where: { id: application.id },
    data: { score: result.score, scoredAt: new Date(), status: nextStatus },
  });

  if (result.score >= 75) {
    const recipients = await prisma.user.findMany({
      where: { notifyScreening: true, role: { name: { in: ["ADMIN", "STAFF"] } } },
    });
    const title = `High overlap: ${application.candidateName} for ${application.job.title}`;
    const body = `${application.candidateName} scored ${result.score} on required skills for ${application.job.title}. Review the matched skills before you decide on an interview.`;
    for (const recipient of recipients) {
      await notify(recipient.id, title, body);
    }
  }

  return { application: updated, skipped: false as const, ...result };
}

export async function enqueueJob(type: string, payload: Record<string, unknown>, userId?: string | null) {
  return prisma.job.create({
    data: {
      type,
      payload: JSON.stringify(payload),
      createdById: userId || null,
      status: "pending",
    },
  });
}

export async function enqueueApplicationScore(applicationId: string, userId?: string | null) {
  const pending = await prisma.job.findFirst({
    where: {
      type: "APPLICATION_SCORE",
      status: "pending",
      payload: { contains: applicationId },
    },
  });
  if (pending) return pending;
  return enqueueJob("APPLICATION_SCORE", { applicationId }, userId);
}

export async function runJob(id: string) {
  const claimed = await prisma.job.updateMany({
    where: { id, status: { in: ["pending", "failed"] } },
    data: { status: "running", attempts: { increment: 1 }, startedAt: new Date(), lastError: "" },
  });
  if (claimed.count === 0) {
    const existing = await prisma.job.findUnique({ where: { id } });
    return { id, status: existing?.status ?? "missing", error: "Job was not waiting to run." };
  }

  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) return { id, status: "missing", error: "Job not found" };

  try {
    let payload: { applicationId?: string } = {};
    try {
      payload = JSON.parse(job.payload) as { applicationId?: string };
    } catch {
      throw new Error("Job payload is not valid JSON");
    }

    if (job.type === "APPLICATION_SCORE") {
      if (!payload.applicationId) throw new Error("APPLICATION_SCORE payload is missing applicationId");
      const result = await scoreApplication(payload.applicationId);
      const note = result.skipped ? "Skipped because scoringEnabled is off." : "";
      await prisma.job.update({
        where: { id },
        data: { status: "completed", finishedAt: new Date(), lastError: note },
      });
      return { id, status: "completed" as const, error: note };
    }

    if (job.type === "RESUME_PARSE") {
      throw new Error("RESUME_PARSE is reserved for a future resume parser. This worker does not read resume files.");
    }

    throw new Error(`Unknown job type ${job.type}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await prisma.job.update({
      where: { id },
      data: { status: "failed", lastError: message, finishedAt: new Date() },
    });
    return { id, status: "failed" as const, error: message };
  }
}

export async function processPendingJobs(limit = 50) {
  const jobs = await prisma.job.findMany({
    where: { status: "pending", runAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const results = [];
  for (const job of jobs) {
    results.push(await runJob(job.id));
  }
  return results;
}

import { NextResponse } from "next/server";
import { toCsv } from "@/lib/csv";
import { labelOf } from "@/lib/constants";
import { getAuthContext } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return new NextResponse("Sign in to export applications.", { status: 401 });
  if (!ctx.permissions.has("export.applications")) return new NextResponse("You cannot export applications.", { status: 403 });

  const applications = await prisma.application.findMany({
    include: { job: true },
    orderBy: [{ score: "desc" }, { createdAt: "desc" }],
  });
  const csv = toCsv([
    ["Candidate", "Email", "Role", "Team", "Location", "Status", "Score", "Scored at", "Skills text", "Applied"],
    ...applications.map((row) => [
      row.candidateName,
      row.email,
      row.job.title,
      row.job.team,
      row.job.location,
      labelOf(row.status),
      row.scoredAt ? String(row.score) : "",
      row.scoredAt ? row.scoredAt.toISOString() : "",
      row.skillsText,
      row.createdAt.toISOString(),
    ]),
  ]);

  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="applications.csv"',
      "Cache-Control": "no-store",
    },
  });
}

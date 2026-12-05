import { prisma } from "./prisma";

export async function getFlags() {
  const rows = await prisma.setting.findMany();
  const map = new Map(rows.map((row) => [row.key, row.value]));
  return {
    scoringEnabled: (map.get("scoringEnabled") ?? "true") === "true",
    supportEmail: map.get("supportEmail") ?? "hello@hiringagent.test",
    workspaceName: map.get("workspaceName") ?? "Screenline",
  };
}

export async function upsertSetting(key: string, value: string) {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

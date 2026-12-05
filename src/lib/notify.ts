import { prisma } from "./prisma";

export async function notify(userId: string, title: string, body: string) {
  const existing = await prisma.notification.findFirst({
    where: { userId, title, read: false },
  });
  if (existing) return existing;
  return prisma.notification.create({ data: { userId, title, body } });
}

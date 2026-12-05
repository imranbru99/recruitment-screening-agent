import { Prisma } from "@prisma/client";

export function prismaMessage(error: unknown, uniqueMessage: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return uniqueMessage;
    if (error.code === "P2025") return "That record is no longer available.";
    if (error.code === "P2003") return "That record is still linked to other data.";
  }
  return null;
}

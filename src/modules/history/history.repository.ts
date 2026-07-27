import { prisma } from "@/lib/db";

export function findHistoryByProject(projectId: string, limit = 100) {
  return prisma.historyLog.findMany({
    where: { entityType: "PROJECT", entityId: projectId },
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export function findGlobalHistory(projectIds: string[] | null, limit = 200) {
  return prisma.historyLog.findMany({
    where: projectIds
      ? {
          OR: [
            { entityType: "PROJECT", entityId: { in: projectIds } },
            { entityType: "SYSTEM" },
          ],
        }
      : undefined,
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

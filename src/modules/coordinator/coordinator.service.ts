import type { BarDatum } from "@/components/charts/bar-chart";
import { diffInDays } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { isScopedToOwnProjects, type AuthUser } from "@/lib/rbac";
import { getScheduleOverview, type ScheduleRow } from "@/modules/projects/project.service";

const STALE_DAYS_THRESHOLD = 7;
const UPCOMING_DEADLINE_WINDOW_DAYS = 14;
const UPCOMING_DELIVERY_WINDOW_DAYS = 7;

export type StaleProject = ScheduleRow & { daysSinceUpdate: number | null };

export type CoordinatorAlerts = {
  atRiskProjects: ScheduleRow[];
  staleProjects: StaleProject[];
  upcomingDeadlines: ScheduleRow[];
  managerDeviation: BarDatum[];
};

/**
 * "Sem atualização" usa o HistoryLog (mudanças reais vindas do Monday ou do
 * sistema), não lastSyncedAt — este último é tocado a cada rodada de sync
 * mesmo sem nenhuma alteração de dados.
 */
export async function getCoordinatorAlerts(currentUser: AuthUser): Promise<CoordinatorAlerts> {
  const schedule = await getScheduleOverview(currentUser);
  const now = new Date();

  const lastActivity = await prisma.historyLog.groupBy({
    by: ["entityId"],
    where: { entityType: "PROJECT" },
    _max: { createdAt: true },
  });
  const lastActivityByProjectId = new Map(
    lastActivity.map((entry) => [entry.entityId, entry._max.createdAt]),
  );

  const activeProjects = schedule.filter((project) => project.percentComplete < 100);

  const atRiskProjects = activeProjects.filter((project) => project.health !== "GREEN");

  const staleProjects: StaleProject[] = activeProjects
    .map((project) => {
      const lastUpdate = lastActivityByProjectId.get(project.id) ?? null;
      return { ...project, daysSinceUpdate: lastUpdate ? diffInDays(now, lastUpdate) : null };
    })
    .filter((project) => project.daysSinceUpdate === null || project.daysSinceUpdate > STALE_DAYS_THRESHOLD);

  const upcomingDeadlines = activeProjects.filter(
    (project) =>
      project.daysRemaining !== null &&
      project.daysRemaining >= 0 &&
      project.daysRemaining <= UPCOMING_DEADLINE_WINDOW_DAYS,
  );

  const deviationByManager = new Map<string, number[]>();
  for (const project of schedule) {
    if (!project.managerName || project.scheduleDeviationPercent === null) continue;
    const values = deviationByManager.get(project.managerName) ?? [];
    values.push(project.scheduleDeviationPercent);
    deviationByManager.set(project.managerName, values);
  }
  const managerDeviation: BarDatum[] = [...deviationByManager.entries()].map(([label, values]) => ({
    label,
    value: Math.round(values.reduce((sum, v) => sum + v, 0) / values.length),
  }));

  return { atRiskProjects, staleProjects, upcomingDeadlines, managerDeviation };
}

export type PendingItem = {
  id: string;
  name: string;
  dueDate: Date | null;
  projectId: string;
  projectName: string;
};

function buildProjectWhere(currentUser: AuthUser) {
  const scopedToUserId = isScopedToOwnProjects(currentUser.role) ? currentUser.id : undefined;
  return {
    isArchived: false,
    ...(scopedToUserId ? { members: { some: { userId: scopedToUserId } } } : {}),
  };
}

export async function getPendingItemsByProject(currentUser: AuthUser): Promise<PendingItem[]> {
  const items = await prisma.item.findMany({
    where: {
      isSubitem: false,
      completedAt: null,
      dueDate: { lt: new Date() },
      project: buildProjectWhere(currentUser),
    },
    select: { id: true, name: true, dueDate: true, projectId: true, project: { select: { name: true } } },
    orderBy: { dueDate: "asc" },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    dueDate: item.dueDate,
    projectId: item.projectId,
    projectName: item.project.name,
  }));
}

export async function getUpcomingDeliveries(currentUser: AuthUser): Promise<PendingItem[]> {
  const now = new Date();
  const windowEnd = new Date(now.getTime() + UPCOMING_DELIVERY_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const items = await prisma.item.findMany({
    where: {
      isSubitem: false,
      completedAt: null,
      dueDate: { gte: now, lte: windowEnd },
      project: buildProjectWhere(currentUser),
    },
    select: { id: true, name: true, dueDate: true, projectId: true, project: { select: { name: true } } },
    orderBy: { dueDate: "asc" },
  });

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    dueDate: item.dueDate,
    projectId: item.projectId,
    projectName: item.project.name,
  }));
}

export type WeeklyReviewInput = {
  weekStartDate: string;
  projectId?: string;
  notes: string;
  decisions?: string;
  participants?: string;
};

export function listWeeklyReviews() {
  return prisma.weeklyReview.findMany({
    orderBy: { weekStartDate: "desc" },
    include: { project: { select: { name: true } }, createdBy: { select: { name: true } } },
    take: 20,
  });
}

export function createWeeklyReview(input: WeeklyReviewInput, createdById: string) {
  return prisma.weeklyReview.create({
    data: {
      weekStartDate: new Date(input.weekStartDate),
      projectId: input.projectId || undefined,
      notes: input.notes,
      decisions: input.decisions || undefined,
      participants: input.participants || undefined,
      createdById,
    },
  });
}

import { prisma } from "@/lib/db";
import { lastNMonths } from "@/lib/dates";
import { isScopedToOwnProjects, type AuthUser } from "@/lib/rbac";
import { HEALTH_CHART_COLOR } from "@/lib/chart-colors";
import type { BarDatum } from "@/components/charts/bar-chart";

function buildProjectWhere(currentUser: AuthUser) {
  const scopedToUserId = isScopedToOwnProjects(currentUser.role) ? currentUser.id : undefined;
  return {
    isArchived: false,
    ...(scopedToUserId ? { members: { some: { userId: scopedToUserId } } } : {}),
  };
}

export type PerformanceMetrics = {
  delayedActivities: number;
  efficiencyPercent: number | null;
};

export async function getPerformanceMetrics(currentUser: AuthUser): Promise<PerformanceMetrics> {
  const projectWhere = buildProjectWhere(currentUser);
  const now = new Date();

  const items = await prisma.item.findMany({
    where: { isSubitem: false, project: projectWhere },
    select: { dueDate: true, completedAt: true },
  });

  const completedItems = items.filter((item) => item.completedAt !== null);
  const openItems = items.filter((item) => item.completedAt === null);
  const delayedActivities = openItems.filter((item) => item.dueDate && item.dueDate < now).length;

  const onTimeCompleted = completedItems.filter(
    (item) => !item.dueDate || item.completedAt! <= item.dueDate,
  ).length;
  const efficiencyPercent =
    completedItems.length > 0 ? Math.round((onTimeCompleted / completedItems.length) * 100) : null;

  return { delayedActivities, efficiencyPercent };
}

export type AnalyticsData = {
  byManager: BarDatum[];
  byHealth: BarDatum[];
  projectsStartedByMonth: BarDatum[];
  managerOnTimeRanking: BarDatum[];
};

function mapToBarData(map: Map<string, number>): BarDatum[] {
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

export async function getAnalytics(currentUser: AuthUser): Promise<AnalyticsData> {
  const projectWhere = buildProjectWhere(currentUser);

  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: {
      health: true,
      createdAt: true,
      members: { select: { roleOnProject: true, user: { select: { name: true } } } },
    },
  });

  const byManagerMap = new Map<string, number>();
  const managerOnTime = new Map<string, { onTime: number; total: number }>();
  const byHealth = { GREEN: 0, YELLOW: 0, RED: 0 };

  for (const project of projects) {
    byHealth[project.health] += 1;

    for (const member of project.members) {
      if (member.roleOnProject === "GERENTE") {
        byManagerMap.set(member.user.name, (byManagerMap.get(member.user.name) ?? 0) + 1);
        const entry = managerOnTime.get(member.user.name) ?? { onTime: 0, total: 0 };
        entry.total += 1;
        if (project.health !== "RED") entry.onTime += 1;
        managerOnTime.set(member.user.name, entry);
      }
    }
  }

  const months = lastNMonths(6);
  const projectsStartedByMonth: BarDatum[] = months.map((month) => ({
    label: month.label,
    value: projects.filter((p) => p.createdAt >= month.start && p.createdAt < month.end).length,
  }));

  const managerOnTimeRanking: BarDatum[] = [...managerOnTime.entries()]
    .map(([label, { onTime, total }]) => ({
      label,
      value: total > 0 ? Math.round((onTime / total) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  return {
    byManager: mapToBarData(byManagerMap),
    byHealth: [
      { label: "No prazo", value: byHealth.GREEN, color: HEALTH_CHART_COLOR.GREEN },
      { label: "Em risco", value: byHealth.YELLOW, color: HEALTH_CHART_COLOR.YELLOW },
      { label: "Atrasado", value: byHealth.RED, color: HEALTH_CHART_COLOR.RED },
    ],
    projectsStartedByMonth,
    managerOnTimeRanking,
  };
}

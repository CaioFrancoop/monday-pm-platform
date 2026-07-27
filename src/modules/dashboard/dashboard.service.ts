import { ProjectHealth } from "@/generated/prisma/enums";
import { diffInDays } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { isScopedToOwnProjects, type AuthUser } from "@/lib/rbac";

export type DashboardSummary = {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  delayedProjects: number;
  atRiskProjects: number;
  onTimeProjects: number;
  avgDeadlineDays: number | null;
  avgExecutionDays: number | null;
  avgPercentComplete: number;
  openActivities: number;
  delayedActivities: number;
  overallHealth: ProjectHealth;
};

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function getDashboardSummary(currentUser: AuthUser): Promise<DashboardSummary> {
  const scopedToUserId = isScopedToOwnProjects(currentUser.role) ? currentUser.id : undefined;
  const projectWhere = {
    isArchived: false,
    ...(scopedToUserId ? { members: { some: { userId: scopedToUserId } } } : {}),
  };

  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: {
      percentComplete: true,
      health: true,
      plannedStartDate: true,
      plannedEndDate: true,
    },
  });

  const totalProjects = projects.length;
  const completedProjects = projects.filter((p) => p.percentComplete >= 100).length;
  const activeProjects = totalProjects - completedProjects;
  const delayedProjects = projects.filter((p) => p.health === ProjectHealth.RED).length;
  const atRiskProjects = projects.filter((p) => p.health === ProjectHealth.YELLOW).length;
  const onTimeProjects = projects.filter(
    (p) => p.health === ProjectHealth.GREEN && p.percentComplete < 100,
  ).length;

  const deadlineDurations = projects
    .filter((p) => p.plannedStartDate && p.plannedEndDate)
    .map((p) => diffInDays(p.plannedEndDate!, p.plannedStartDate!));
  const avgDeadlineDays = deadlineDurations.length > 0 ? Math.round(average(deadlineDurations)) : null;

  // Aproximação da Fase 1: como o Monday não expõe uma "data de início real"
  // distinta da prevista, o tempo de execução é medido a partir do início
  // previsto dos projetos ainda ativos.
  const executionDurations = projects
    .filter((p) => p.percentComplete < 100 && p.plannedStartDate)
    .map((p) => diffInDays(new Date(), p.plannedStartDate!));
  const avgExecutionDays = executionDurations.length > 0 ? Math.round(average(executionDurations)) : null;

  const avgPercentComplete =
    totalProjects > 0 ? Math.round(average(projects.map((p) => p.percentComplete))) : 0;

  const now = new Date();
  const [openActivities, delayedActivities] = await Promise.all([
    prisma.item.count({
      where: { isSubitem: false, completedAt: null, project: projectWhere },
    }),
    prisma.item.count({
      where: {
        isSubitem: false,
        completedAt: null,
        dueDate: { lt: now },
        project: projectWhere,
      },
    }),
  ]);

  const overallHealth =
    delayedProjects > 0 ? ProjectHealth.RED : atRiskProjects > 0 ? ProjectHealth.YELLOW : ProjectHealth.GREEN;

  return {
    totalProjects,
    activeProjects,
    completedProjects,
    delayedProjects,
    atRiskProjects,
    onTimeProjects,
    avgDeadlineDays,
    avgExecutionDays,
    avgPercentComplete,
    openActivities,
    delayedActivities,
    overallHealth,
  };
}

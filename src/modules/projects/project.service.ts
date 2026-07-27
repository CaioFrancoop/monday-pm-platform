import type { ProjectHealth } from "@/generated/prisma/enums";
import { diffInDays } from "@/lib/dates";
import { isScopedToOwnProjects, type AuthUser } from "@/lib/rbac";
import {
  findActiveProjectsWithSummary,
  findAllClients,
  findAllManagers,
  findPhaseItemsByProjects,
  findProjectItems,
  findProjectSummaryById,
  type ProjectListFilters,
} from "@/modules/projects/project.repository";

export type CurrentUser = AuthUser;

export type ProjectMemberInfo = {
  userId: string;
  name: string;
  email: string;
  roleOnProject: "GERENTE" | "COORDENADOR" | "CONSULTOR";
};

export type ProjectListItem = {
  id: string;
  name: string;
  clientId: string | null;
  clientName: string | null;
  managerId: string | null;
  managerName: string | null;
  health: ProjectHealth;
  percentComplete: number;
  plannedEndDate: Date | null;
  plannedStartDate: Date | null;
  daysRemaining: number | null;
  totalActivities: number;
  lastSyncedAt: Date | null;
  /** Etapa atual do projeto (fase com trabalho em aberto mais antiga na sequência), "Concluído", ou null se o board não tem dados de fase. */
  currentStage: string | null;
  members: ProjectMemberInfo[];
  isMember: (userId: string) => boolean;
};

type ProjectSummary = NonNullable<Awaited<ReturnType<typeof findProjectSummaryById>>>;

function toProjectListItem(project: ProjectSummary): ProjectListItem {
  const manager = project.members.find((member) => member.roleOnProject === "GERENTE");

  return {
    id: project.id,
    name: project.name,
    clientId: project.clientId,
    clientName: project.client?.name ?? null,
    managerId: manager?.userId ?? null,
    managerName: manager?.user.name ?? null,
    health: project.health,
    percentComplete: project.percentComplete,
    plannedEndDate: project.plannedEndDate,
    plannedStartDate: project.plannedStartDate,
    daysRemaining: project.plannedEndDate ? diffInDays(project.plannedEndDate) : null,
    totalActivities: project._count.items,
    lastSyncedAt: project.lastSyncedAt,
    currentStage: null,
    members: project.members.map((member) => ({
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      roleOnProject: member.roleOnProject,
    })),
    isMember: (userId: string) => project.members.some((member) => member.userId === userId),
  };
}

export type ProjectListFilterInput = Omit<ProjectListFilters, "scopedToUserId">;

/**
 * Etapa atual = fase (na ordem do board "Projeto - X") do item aberto mais
 * antigo na sequência — metodologicamente, o projeto não "está" numa fase
 * seguinte enquanto a anterior ainda tem trabalho pendente. "Concluído"
 * quando todo o trabalho com fase conhecida já foi feito; null quando o
 * board não tem um board de fases mapeado (MondayBoardMapping.phaseBoardId).
 */
async function computeCurrentStages(projectIds: string[]): Promise<Map<string, string | null>> {
  const stageByProject = new Map<string, string | null>();
  if (projectIds.length === 0) return stageByProject;

  const phaseItems = await findPhaseItemsByProjects(projectIds);
  const projectsWithPhaseData = new Set(phaseItems.map((item) => item.projectId));

  for (const item of phaseItems) {
    if (item.completedAt !== null) continue;
    if (!stageByProject.has(item.projectId)) {
      stageByProject.set(item.projectId, item.phaseLabel);
    }
  }

  for (const projectId of projectIds) {
    if (!stageByProject.has(projectId)) {
      stageByProject.set(projectId, projectsWithPhaseData.has(projectId) ? "Concluído" : null);
    }
  }

  return stageByProject;
}

async function attachCurrentStages<T extends ProjectListItem>(items: T[]): Promise<T[]> {
  const stageByProject = await computeCurrentStages(items.map((item) => item.id));
  return items.map((item) => ({ ...item, currentStage: stageByProject.get(item.id) ?? null }));
}

export async function listProjects(
  currentUser: CurrentUser,
  filters: ProjectListFilterInput = {},
): Promise<ProjectListItem[]> {
  const scopedToUserId = isScopedToOwnProjects(currentUser.role) ? currentUser.id : undefined;
  const projects = await findActiveProjectsWithSummary({ ...filters, scopedToUserId });
  return attachCurrentStages(projects.map(toProjectListItem));
}

export async function getProjectOverview(
  id: string,
  currentUser: CurrentUser,
): Promise<ProjectListItem | null> {
  const project = await findProjectSummaryById(id);
  if (!project) return null;

  const item = toProjectListItem(project);
  if (isScopedToOwnProjects(currentUser.role) && !item.isMember(currentUser.id)) {
    return null;
  }
  const [withStage] = await attachCurrentStages([item]);
  return withStage;
}

export async function listFilterOptions() {
  const [clients, managers] = await Promise.all([findAllClients(), findAllManagers()]);
  return { clients, managers };
}

export type ProjectActivity = {
  id: string;
  name: string;
  status: string | null;
  assigneeName: string | null;
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  subitemsTotal: number;
  subitemsDone: number;
};

export type ScheduleRow = ProjectListItem & {
  statusLabel: string;
  currentEstimatedEndDate: Date | null;
  daysLate: number;
  daysEarly: number;
  scheduleDeviationPercent: number | null;
};

function statusLabelFor(health: ProjectHealth, percentComplete: number): string {
  if (percentComplete >= 100) return "Concluído";
  if (health === "RED") return "Atrasado";
  if (health === "YELLOW") return "Em risco";
  return "No prazo";
}

/**
 * "Dias de atraso"/"adiantados" comparam hoje com o prazo previsto (não há
 * uma data de conclusão real distinta armazenada ainda). O desvio % usa
 * currentEstimatedEndDate, que hoje espelha plannedEndDate na sincronização
 * (Fase 1) — fica pronto para divergir quando houver reestimativa manual.
 */
export async function getScheduleOverview(
  currentUser: CurrentUser,
  filters: ProjectListFilterInput = {},
): Promise<ScheduleRow[]> {
  const scopedToUserId = isScopedToOwnProjects(currentUser.role) ? currentUser.id : undefined;
  const projects = await findActiveProjectsWithSummary({ ...filters, scopedToUserId });
  const now = new Date();

  const rows = projects.map((project) => {
    const base = toProjectListItem(project);

    const daysLate =
      base.percentComplete < 100 && project.plannedEndDate && project.plannedEndDate < now
        ? diffInDays(now, project.plannedEndDate)
        : 0;
    const daysEarly =
      base.percentComplete >= 100 && project.plannedEndDate && project.plannedEndDate > now
        ? diffInDays(project.plannedEndDate, now)
        : 0;

    const plannedDurationMs =
      project.plannedStartDate && project.plannedEndDate
        ? project.plannedEndDate.getTime() - project.plannedStartDate.getTime()
        : 0;
    const scheduleDeviationPercent =
      plannedDurationMs > 0 && project.currentEstimatedEndDate && project.plannedEndDate
        ? Math.round(
            ((project.currentEstimatedEndDate.getTime() - project.plannedEndDate.getTime()) /
              plannedDurationMs) *
              100,
          )
        : null;

    return {
      ...base,
      statusLabel: statusLabelFor(base.health, base.percentComplete),
      currentEstimatedEndDate: project.currentEstimatedEndDate,
      daysLate,
      daysEarly,
      scheduleDeviationPercent,
    };
  });

  return attachCurrentStages(rows);
}

export async function getProjectActivities(projectId: string): Promise<ProjectActivity[]> {
  const items = await findProjectItems(projectId);
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    status: item.status,
    assigneeName: item.assignee?.name ?? null,
    startDate: item.startDate,
    dueDate: item.dueDate,
    completedAt: item.completedAt,
    subitemsTotal: item.subitems.length,
    subitemsDone: item.subitems.filter((sub) => sub.completedAt !== null).length,
  }));
}

export type PhaseDeviation = { phaseLabel: string; phaseOrder: number; deviationDays: number };

type PhaseAccumulator = {
  order: number;
  dueDates: Date[];
  completedDates: Date[];
  hasOpenItem: boolean;
};

/**
 * Desvio de prazo por etapa: compara o prazo previsto da etapa (maior
 * dueDate entre suas atividades) com o realizado — data de conclusão mais
 * recente, se a etapa já terminou, ou "hoje" se ainda tem trabalho aberto
 * (mostrando o atraso acumulado até agora).
 */
export async function getPhaseDeviationsByProject(
  projectIds: string[],
): Promise<Map<string, PhaseDeviation[]>> {
  const result = new Map<string, PhaseDeviation[]>();
  if (projectIds.length === 0) return result;

  const items = await findPhaseItemsByProjects(projectIds);
  const now = new Date();

  const byProject = new Map<string, Map<string, PhaseAccumulator>>();
  for (const item of items) {
    if (!item.phaseLabel || item.phaseOrder === null) continue;

    const phasesForProject = byProject.get(item.projectId) ?? new Map<string, PhaseAccumulator>();
    byProject.set(item.projectId, phasesForProject);

    const entry = phasesForProject.get(item.phaseLabel) ?? {
      order: item.phaseOrder,
      dueDates: [],
      completedDates: [],
      hasOpenItem: false,
    };
    if (item.dueDate) entry.dueDates.push(item.dueDate);
    if (item.completedAt) entry.completedDates.push(item.completedAt);
    else entry.hasOpenItem = true;
    phasesForProject.set(item.phaseLabel, entry);
  }

  for (const [projectId, phases] of byProject) {
    const rows: PhaseDeviation[] = [];

    for (const [phaseLabel, entry] of phases) {
      if (entry.dueDates.length === 0) continue;

      const plannedDate = new Date(Math.max(...entry.dueDates.map((date) => date.getTime())));
      const realizedDate = entry.hasOpenItem
        ? now
        : new Date(Math.max(...entry.completedDates.map((date) => date.getTime())));

      rows.push({
        phaseLabel,
        phaseOrder: entry.order,
        deviationDays: diffInDays(realizedDate, plannedDate),
      });
    }

    rows.sort((a, b) => a.phaseOrder - b.phaseOrder);
    result.set(projectId, rows);
  }

  return result;
}

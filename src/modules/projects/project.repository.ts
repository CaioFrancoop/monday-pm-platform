import type { ProjectHealth } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";

export type ProjectListFilters = {
  scopedToUserId?: string;
  clientId?: string;
  managerId?: string;
  health?: ProjectHealth;
  dueBefore?: Date;
  dueAfter?: Date;
  search?: string;
};

export function findActiveProjectsWithSummary(filters: ProjectListFilters = {}) {
  return prisma.project.findMany({
    where: {
      isArchived: false,
      ...(filters.scopedToUserId ? { members: { some: { userId: filters.scopedToUserId } } } : {}),
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.managerId
        ? { members: { some: { userId: filters.managerId, roleOnProject: "GERENTE" } } }
        : {}),
      ...(filters.health ? { health: filters.health } : {}),
      ...(filters.dueBefore || filters.dueAfter
        ? {
            plannedEndDate: {
              ...(filters.dueBefore ? { lte: filters.dueBefore } : {}),
              ...(filters.dueAfter ? { gte: filters.dueAfter } : {}),
            },
          }
        : {}),
      ...(filters.search ? { name: { contains: filters.search, mode: "insensitive" } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    include: {
      client: true,
      members: { include: { user: true } },
      _count: { select: { items: { where: { isSubitem: false } } } },
    },
  });
}

export function findProjectSummaryById(id: string) {
  return prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      members: { include: { user: true } },
      _count: { select: { items: { where: { isSubitem: false } } } },
    },
  });
}

export function findAllClients() {
  return prisma.client.findMany({ orderBy: { name: "asc" } });
}

export async function findProjectIdsForUser(userId: string): Promise<string[]> {
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  return memberships.map((m) => m.projectId);
}

export async function isProjectMember(projectId: string, userId: string): Promise<boolean> {
  const membership = await prisma.projectMember.findFirst({ where: { projectId, userId } });
  return membership !== null;
}

export function findAllManagers() {
  return prisma.user.findMany({
    where: { projectMemberships: { some: { roleOnProject: "GERENTE" } } },
    orderBy: { name: "asc" },
  });
}

export function findProjectItems(projectId: string) {
  return prisma.item.findMany({
    where: { projectId, isSubitem: false },
    include: { assignee: true, subitems: { include: { assignee: true } } },
    orderBy: [{ dueDate: "asc" }, { name: "asc" }],
  });
}

/** Itens (não-subitem) com dados de fase, para determinar a etapa atual de cada projeto. */
export function findPhaseItemsByProjects(projectIds: string[]) {
  return prisma.item.findMany({
    where: { projectId: { in: projectIds }, isSubitem: false, phaseOrder: { not: null } },
    select: { projectId: true, phaseLabel: true, phaseOrder: true, dueDate: true, completedAt: true },
    orderBy: [{ phaseOrder: "asc" }, { dueDate: "asc" }],
  });
}


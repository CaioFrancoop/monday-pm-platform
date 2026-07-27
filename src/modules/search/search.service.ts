import { prisma } from "@/lib/db";
import { isScopedToOwnProjects, type AuthUser } from "@/lib/rbac";

export type SearchResult = {
  projects: { id: string; name: string; clientName: string | null }[];
  clients: { id: string; name: string }[];
  observations: { id: string; title: string; projectId: string; projectName: string }[];
};

const MIN_QUERY_LENGTH = 2;
const RESULTS_PER_GROUP = 8;

export async function globalSearch(query: string, user: AuthUser): Promise<SearchResult> {
  const trimmed = query.trim();
  if (trimmed.length < MIN_QUERY_LENGTH) {
    return { projects: [], clients: [], observations: [] };
  }

  const scopedToUserId = isScopedToOwnProjects(user.role) ? user.id : undefined;
  const projectScope = {
    isArchived: false,
    ...(scopedToUserId ? { members: { some: { userId: scopedToUserId } } } : {}),
  };

  const [projects, clients, observations] = await Promise.all([
    prisma.project.findMany({
      where: {
        ...projectScope,
        OR: [
          { name: { contains: trimmed, mode: "insensitive" } },
          { members: { some: { user: { name: { contains: trimmed, mode: "insensitive" } } } } },
        ],
      },
      select: { id: true, name: true, client: { select: { name: true } } },
      take: RESULTS_PER_GROUP,
    }),
    prisma.client.findMany({
      where: { name: { contains: trimmed, mode: "insensitive" } },
      take: RESULTS_PER_GROUP,
    }),
    prisma.observation.findMany({
      where: {
        title: { contains: trimmed, mode: "insensitive" },
        project: projectScope,
      },
      select: { id: true, title: true, projectId: true, project: { select: { name: true } } },
      take: RESULTS_PER_GROUP,
    }),
  ]);

  return {
    projects: projects.map((p) => ({ id: p.id, name: p.name, clientName: p.client?.name ?? null })),
    clients: clients.map((c) => ({ id: c.id, name: c.name })),
    observations: observations.map((o) => ({
      id: o.id,
      title: o.title,
      projectId: o.projectId,
      projectName: o.project.name,
    })),
  };
}

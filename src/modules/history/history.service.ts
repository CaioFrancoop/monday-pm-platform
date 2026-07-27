import type { AuthUser } from "@/lib/rbac";
import { hasBroadProjectVisibility } from "@/lib/rbac";
import { findHistoryByProject, findGlobalHistory } from "@/modules/history/history.repository";
import { findProjectIdsForUser } from "@/modules/projects/project.repository";

export function listProjectHistory(projectId: string) {
  return findHistoryByProject(projectId);
}

export async function listGlobalHistory(user: AuthUser) {
  if (hasBroadProjectVisibility(user.role)) {
    return findGlobalHistory(null);
  }
  const projectIds = await findProjectIdsForUser(user.id);
  return findGlobalHistory(projectIds);
}

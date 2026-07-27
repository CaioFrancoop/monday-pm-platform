import { ProjectHealth } from "@/generated/prisma/enums";

const DUE_SOON_WINDOW_DAYS = 7;

export type ItemHealth = ProjectHealth | "DONE";

/** Mesma heurística usada em computeProjectAggregates, mas por atividade individual. */
export function computeItemHealth(item: { dueDate: Date | null; completedAt: Date | null }): ItemHealth {
  if (item.completedAt) return "DONE";
  if (!item.dueDate) return ProjectHealth.GREEN;

  const now = new Date();
  const dueSoonThreshold = new Date(now.getTime() + DUE_SOON_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  if (item.dueDate < now) return ProjectHealth.RED;
  if (item.dueDate <= dueSoonThreshold) return ProjectHealth.YELLOW;
  return ProjectHealth.GREEN;
}

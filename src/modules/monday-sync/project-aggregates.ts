import { ProjectHealth } from "@/generated/prisma/enums";

type ItemForAggregate = {
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
};

export type ProjectAggregates = {
  health: ProjectHealth;
  percentComplete: number;
  plannedStartDate: Date | null;
  plannedEndDate: Date | null;
};

const DUE_SOON_WINDOW_DAYS = 7;

/**
 * Saúde e % concluído são derivados das atividades de nível superior do
 * projeto (itens do board, sem contar subitens): atraso em atividade aberta
 * vira RED, prazo próximo (7 dias) vira YELLOW, senão GREEN. Heurística
 * inicial da Fase 1 — ajustável depois via Configurações.
 */
export function computeProjectAggregates(items: ItemForAggregate[]): ProjectAggregates {
  const total = items.length;
  const done = items.filter((item) => item.completedAt !== null).length;
  const percentComplete = total > 0 ? Math.round((done / total) * 100) : 0;

  const now = new Date();
  const dueSoonThreshold = new Date(now.getTime() + DUE_SOON_WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const openItems = items.filter((item) => item.completedAt === null && item.dueDate !== null);
  const hasOverdue = openItems.some((item) => item.dueDate! < now);
  const hasDueSoon = openItems.some((item) => item.dueDate! >= now && item.dueDate! <= dueSoonThreshold);

  const health = hasOverdue ? ProjectHealth.RED : hasDueSoon ? ProjectHealth.YELLOW : ProjectHealth.GREEN;

  const startDates = items.map((item) => item.startDate).filter((date): date is Date => date !== null);
  const dueDates = items.map((item) => item.dueDate).filter((date): date is Date => date !== null);

  const plannedStartDate =
    startDates.length > 0 ? new Date(Math.min(...startDates.map((d) => d.getTime()))) : null;
  const plannedEndDate = dueDates.length > 0 ? new Date(Math.max(...dueDates.map((d) => d.getTime()))) : null;

  return { health, percentComplete, plannedStartDate, plannedEndDate };
}

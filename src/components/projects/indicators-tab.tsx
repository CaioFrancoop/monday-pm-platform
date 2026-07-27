import { KpiCard } from "@/components/dashboard/kpi-card";
import { computeItemHealth } from "@/lib/item-health";
import type { ProjectActivity } from "@/modules/projects/project.service";

export function IndicatorsTab({ activities }: { activities: ProjectActivity[] }) {
  const total = activities.length;
  const done = activities.filter((a) => a.completedAt !== null).length;
  const open = total - done;
  const overdue = activities.filter((a) => computeItemHealth(a) === "RED").length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard label="Total de atividades" value={total} />
      <KpiCard label="Concluídas" value={done} accent="success" />
      <KpiCard label="Abertas" value={open} />
      <KpiCard label="Atrasadas" value={overdue} accent="danger" />
    </div>
  );
}

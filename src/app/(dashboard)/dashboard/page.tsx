import { HealthBadge } from "@/components/dashboard/health-badge";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentUser } from "@/lib/current-user";
import { getDashboardSummary } from "@/modules/dashboard/dashboard.service";

export default async function DashboardPage() {
  const currentUser = await getCurrentUser();
  const summary = await getDashboardSummary(currentUser);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <PageHeader
          title="Dashboard"
          description="Visão executiva dos projetos em andamento"
        />
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Saúde geral</span>
          <HealthBadge health={summary.overallHealth} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total de projetos" value={summary.totalProjects} />
        <KpiCard label="Projetos ativos" value={summary.activeProjects} />
        <KpiCard label="Concluídos" value={summary.completedProjects} accent="success" />
        <KpiCard label="Atrasados" value={summary.delayedProjects} accent="danger" />
        <KpiCard label="Em risco" value={summary.atRiskProjects} accent="warning" />
        <KpiCard label="No prazo" value={summary.onTimeProjects} accent="success" />
        <KpiCard
          label="Prazo médio"
          value={summary.avgDeadlineDays !== null ? `${summary.avgDeadlineDays}d` : "—"}
          sublabel="Duração planejada média"
        />
        <KpiCard
          label="Tempo médio de execução"
          value={summary.avgExecutionDays !== null ? `${summary.avgExecutionDays}d` : "—"}
          sublabel="Projetos ativos, desde início previsto"
        />
        <KpiCard label="% médio concluído" value={`${summary.avgPercentComplete}%`} />
        <KpiCard label="Atividades abertas" value={summary.openActivities} />
        <KpiCard label="Atividades atrasadas" value={summary.delayedActivities} accent="danger" />
      </div>
    </>
  );
}

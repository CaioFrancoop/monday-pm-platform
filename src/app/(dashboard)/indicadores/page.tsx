import { RankingBarChart, TrendBarChart } from "@/components/charts/bar-chart";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Panel } from "@/components/dashboard/panel";
import { PageHeader } from "@/components/layout/page-header";
import { getCurrentUser } from "@/lib/current-user";
import { getAnalytics, getPerformanceMetrics } from "@/modules/analytics/analytics.service";

export default async function IndicadoresPage() {
  const currentUser = await getCurrentUser();
  const [performance, analytics] = await Promise.all([
    getPerformanceMetrics(currentUser),
    getAnalytics(currentUser),
  ]);

  return (
    <>
      <PageHeader
        title="Indicadores"
        description="Performance e análise do portfólio de projetos"
      />

      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">Performance</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Eficiência"
              value={performance.efficiencyPercent !== null ? `${performance.efficiencyPercent}%` : "—"}
              sublabel="Concluídas dentro do prazo"
            />
            <KpiCard label="Atividades atrasadas" value={performance.delayedActivities} accent="danger" />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">Analítico</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Projetos por gerente">
              <RankingBarChart data={analytics.byManager} />
            </Panel>
            <Panel title="Projetos por saúde">
              <RankingBarChart data={analytics.byHealth} />
            </Panel>
            <Panel title="Projetos iniciados por mês" description="Últimos 6 meses">
              <TrendBarChart data={analytics.projectsStartedByMonth} />
            </Panel>
            <Panel title="Ranking de gerentes" description="% de projetos sem atraso">
              <RankingBarChart data={analytics.managerOnTimeRanking} />
            </Panel>
          </div>
        </section>
      </div>
    </>
  );
}

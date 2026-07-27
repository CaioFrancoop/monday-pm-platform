import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Clock } from "lucide-react";
import { RankingBarChart } from "@/components/charts/bar-chart";
import { HealthBadge } from "@/components/dashboard/health-badge";
import { Panel } from "@/components/dashboard/panel";
import { WeeklyReviewPanel } from "@/components/coordinator/weekly-review-panel";
import { PageHeader } from "@/components/layout/page-header";
import { formatDate } from "@/lib/dates";
import { getCurrentUser } from "@/lib/current-user";
import { canAccessCoordinatorArea } from "@/lib/rbac";
import { getAnalytics } from "@/modules/analytics/analytics.service";
import {
  getCoordinatorAlerts,
  getPendingItemsByProject,
  getUpcomingDeliveries,
  listWeeklyReviews,
} from "@/modules/coordinator/coordinator.service";
import { listProjects } from "@/modules/projects/project.service";

export default async function CoordenadorPage() {
  const currentUser = await getCurrentUser();
  if (!canAccessCoordinatorArea(currentUser.role)) {
    redirect("/dashboard");
  }

  const [alerts, pendingItems, upcomingDeliveries, analytics, weeklyReviews, projects] =
    await Promise.all([
      getCoordinatorAlerts(currentUser),
      getPendingItemsByProject(currentUser),
      getUpcomingDeliveries(currentUser),
      getAnalytics(currentUser),
      listWeeklyReviews(),
      listProjects(currentUser),
    ]);

  return (
    <>
      <PageHeader
        title="Área do Coordenador"
        description="Alertas, ranking de gerentes e acompanhamento semanal"
      />

      <div className="space-y-8">
        <section className="grid gap-4 lg:grid-cols-3">
          <Panel title="Projetos em risco ou atrasados">
            {alerts.atRiskProjects.length === 0 ? (
              <EmptyState text="Nenhum projeto em risco." />
            ) : (
              <ul className="space-y-2">
                {alerts.atRiskProjects.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-2">
                    <Link href={`/projetos/${project.id}`} className="truncate text-sm hover:underline">
                      {project.name}
                    </Link>
                    <HealthBadge health={project.health} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Sem atualização recente" description="Mais de 7 dias sem mudanças reais">
            {alerts.staleProjects.length === 0 ? (
              <EmptyState text="Todos os projetos atualizados." />
            ) : (
              <ul className="space-y-2">
                {alerts.staleProjects.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-2">
                    <Link href={`/projetos/${project.id}`} className="truncate text-sm hover:underline">
                      {project.name}
                    </Link>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3" />
                      {project.daysSinceUpdate !== null ? `${project.daysSinceUpdate}d` : "nunca"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Prazos próximos" description="Vencendo nos próximos 14 dias">
            {alerts.upcomingDeadlines.length === 0 ? (
              <EmptyState text="Nenhum prazo próximo." />
            ) : (
              <ul className="space-y-2">
                {alerts.upcomingDeadlines.map((project) => (
                  <li key={project.id} className="flex items-center justify-between gap-2">
                    <Link href={`/projetos/${project.id}`} className="truncate text-sm hover:underline">
                      {project.name}
                    </Link>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarClock className="size-3" />
                      {formatDate(project.plannedEndDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Panel title="Ranking de gerentes" description="% de projetos sem atraso">
            <RankingBarChart data={analytics.managerOnTimeRanking} />
          </Panel>
          <Panel title="Desvio médio de cronograma por gerente">
            <RankingBarChart data={alerts.managerDeviation} />
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Panel title="Pendências por projeto" description="Atividades abertas e atrasadas">
            {pendingItems.length === 0 ? (
              <EmptyState text="Nenhuma pendência em atraso." />
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {pendingItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.projectName}</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-danger">
                      <AlertTriangle className="size-3" />
                      {formatDate(item.dueDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Próximas entregas da semana">
            {upcomingDeliveries.length === 0 ? (
              <EmptyState text="Nenhuma entrega nos próximos 7 dias." />
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {upcomingDeliveries.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate">{item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{item.projectName}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(item.dueDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">
            Weekly Review
          </h2>
          <WeeklyReviewPanel
            initialReviews={JSON.parse(JSON.stringify(weeklyReviews))}
            projects={projects.map((p) => ({ id: p.id, name: p.name }))}
          />
        </section>
      </div>
    </>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="py-4 text-center text-sm text-muted-foreground">{text}</p>;
}

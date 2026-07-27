import { notFound } from "next/navigation";
import { ActivitiesTable } from "@/components/projects/activities-table";
import { FilesTab } from "@/components/projects/files-tab";
import { IndicatorsTab } from "@/components/projects/indicators-tab";
import { ObservationsTab } from "@/components/projects/observations-tab";
import { ScheduleTab } from "@/components/projects/schedule-tab";
import { TeamTab } from "@/components/projects/team-tab";
import { HealthBadge } from "@/components/dashboard/health-badge";
import { HistoryTable } from "@/components/history/history-table";
import { Timeline } from "@/components/history/timeline";
import { PageHeader } from "@/components/layout/page-header";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/dates";
import { getCurrentUser } from "@/lib/current-user";
import { canEditProjectResources } from "@/lib/rbac";
import { listProjectHistory } from "@/modules/history/history.service";
import { listAttachments, listObservations, listStages } from "@/modules/observations/observation.service";
import { getProjectActivities, getProjectOverview } from "@/modules/projects/project.service";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const currentUser = await getCurrentUser();
  const project = await getProjectOverview(projectId, currentUser);

  if (!project) notFound();

  const [activities, stages, history, attachments, observations] = await Promise.all([
    getProjectActivities(projectId),
    listStages(),
    listProjectHistory(projectId),
    listAttachments(projectId),
    listObservations(projectId),
  ]);

  const canEdit = canEditProjectResources(currentUser.role, project.isMember(currentUser.id));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <PageHeader title={project.name} description={project.clientName ?? "Sem cliente vinculado"} />
        <HealthBadge health={project.health} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Progresso
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Progress value={project.percentComplete} className="flex-1" />
            <span className="text-sm font-medium">{project.percentComplete}%</span>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Gerente
          </p>
          <p className="mt-2 text-lg font-semibold">{project.managerName ?? "—"}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Prazo previsto
          </p>
          <p className="mt-2 text-lg font-semibold">{formatDate(project.plannedEndDate)}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Atividades
          </p>
          <p className="mt-2 text-lg font-semibold">{project.totalActivities}</p>
        </div>
      </div>

      <Tabs defaultValue="resumo">
        <TabsList>
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
          <TabsTrigger value="atividades">Atividades</TabsTrigger>
          <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
          <TabsTrigger value="equipe">Equipe</TabsTrigger>
          <TabsTrigger value="observacoes">Observações</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
          <TabsTrigger value="arquivos">Arquivos</TabsTrigger>
          <TabsTrigger value="indicadores">Indicadores</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="resumo" className="mt-4">
          <IndicatorsTab activities={activities} />
        </TabsContent>
        <TabsContent value="atividades" className="mt-4">
          <ActivitiesTable activities={activities} />
        </TabsContent>
        <TabsContent value="cronograma" className="mt-4">
          <ScheduleTab activities={activities} />
        </TabsContent>
        <TabsContent value="equipe" className="mt-4">
          <TeamTab members={project.members} />
        </TabsContent>
        <TabsContent value="observacoes" className="mt-4">
          <ObservationsTab
            projectId={projectId}
            stages={stages}
            canEdit={canEdit}
            initialObservations={JSON.parse(JSON.stringify(observations))}
          />
        </TabsContent>
        <TabsContent value="historico" className="mt-4">
          <HistoryTable entries={history} />
        </TabsContent>
        <TabsContent value="arquivos" className="mt-4">
          <FilesTab attachments={attachments} />
        </TabsContent>
        <TabsContent value="indicadores" className="mt-4">
          <IndicatorsTab activities={activities} />
        </TabsContent>
        <TabsContent value="timeline" className="mt-4">
          <div className="rounded-xl border bg-card p-6">
            <Timeline entries={history} />
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}

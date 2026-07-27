import Link from "next/link";
import type { ProjectHealth } from "@/generated/prisma/enums";
import { HealthBadge } from "@/components/dashboard/health-badge";
import { SyncButton } from "@/components/dashboard/sync-button";
import { PageHeader } from "@/components/layout/page-header";
import { ProjectDeadlineCharts } from "@/components/projects/project-deadline-charts";
import { ProjectFilters } from "@/components/projects/project-filters";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/dates";
import { getCurrentUser } from "@/lib/current-user";
import {
  getPhaseDeviationsByProject,
  getScheduleOverview,
  listFilterOptions,
} from "@/modules/projects/project.service";

export default async function ProjetosPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; managerId?: string; health?: string; dueBefore?: string }>;
}) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();
  const filters = {
    clientId: params.clientId || undefined,
    managerId: params.managerId || undefined,
    health: (params.health as ProjectHealth) || undefined,
    dueBefore: params.dueBefore ? new Date(params.dueBefore) : undefined,
  };
  const [projects, filterOptions] = await Promise.all([
    getScheduleOverview(currentUser, filters),
    listFilterOptions(),
  ]);
  const phaseDeviations = await getPhaseDeviationsByProject(projects.map((project) => project.id));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Projetos"
          description="Projetos sincronizados do Monday.com"
        />
        <SyncButton />
      </div>

      <ProjectFilters clients={filterOptions.clients} managers={filterOptions.managers} />

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhum projeto sincronizado ainda. Configure <code>MONDAY_BOARD_IDS</code>{" "}
          no <code>.env</code> e clique em &quot;Sincronizar Agora&quot;.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Projeto</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Gerente</TableHead>
                  <TableHead>Etapa atual</TableHead>
                  <TableHead>Saúde</TableHead>
                  <TableHead>Progresso</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Atividades</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        href={`/projetos/${project.id}`}
                        className="font-medium hover:text-primary hover:underline"
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {project.clientName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {project.managerName ?? "—"}
                    </TableCell>
                    <TableCell>
                      {project.currentStage ? (
                        <Badge variant="outline">{project.currentStage}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <HealthBadge health={project.health} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={project.percentComplete} className="w-24" />
                        <span className="text-xs text-muted-foreground">
                          {project.percentComplete}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(project.plannedEndDate)}
                      {project.daysRemaining !== null && (
                        <span className="ml-1 text-xs">
                          (
                          {project.daysRemaining >= 0
                            ? `${project.daysRemaining}d restantes`
                            : `${Math.abs(project.daysRemaining)}d de atraso`}
                          )
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {project.totalActivities}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ProjectDeadlineCharts
            projects={projects.map((project) => ({
              id: project.id,
              name: project.name,
              phases: phaseDeviations.get(project.id) ?? [],
            }))}
          />
        </div>
      )}
    </>
  );
}

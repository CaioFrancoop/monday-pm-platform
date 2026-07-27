import Link from "next/link";
import { HealthBadge } from "@/components/dashboard/health-badge";
import { PageHeader } from "@/components/layout/page-header";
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
import { getScheduleOverview } from "@/modules/projects/project.service";

export default async function CronogramaPage() {
  const currentUser = await getCurrentUser();
  const projects = await getScheduleOverview(currentUser);

  return (
    <>
      <PageHeader
        title="Cronograma"
        description="Prazos, desvios e semáforo de todos os projetos"
      />

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhum projeto sincronizado ainda.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Projeto</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Início previsto</TableHead>
                <TableHead>Término previsto</TableHead>
                <TableHead>Estimativa atual</TableHead>
                <TableHead>Atraso/Adiant.</TableHead>
                <TableHead>Desvio</TableHead>
                <TableHead>Tempo restante</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead>Saúde</TableHead>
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
                    {project.managerName ?? "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{project.statusLabel}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(project.plannedStartDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(project.plannedEndDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(project.currentEstimatedEndDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {project.daysLate > 0
                      ? `${project.daysLate}d atraso`
                      : project.daysEarly > 0
                        ? `${project.daysEarly}d adiantado`
                        : "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {project.scheduleDeviationPercent !== null
                      ? `${project.scheduleDeviationPercent}%`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {project.daysRemaining !== null ? `${project.daysRemaining}d` : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={project.percentComplete} className="w-20" />
                      <span className="text-xs text-muted-foreground">
                        {project.percentComplete}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <HealthBadge health={project.health} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

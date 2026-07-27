import { SemaphoreDot } from "@/components/dashboard/semaphore-dot";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/dates";
import { computeItemHealth } from "@/lib/item-health";
import type { ProjectActivity } from "@/modules/projects/project.service";

export function ActivitiesTable({ activities }: { activities: ProjectActivity[] }) {
  if (activities.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhuma atividade sincronizada ainda.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8"></TableHead>
            <TableHead>Atividade</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Responsável</TableHead>
            <TableHead>Prazo</TableHead>
            <TableHead>Subitens</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activities.map((activity) => (
            <TableRow key={activity.id}>
              <TableCell>
                <SemaphoreDot health={computeItemHealth(activity)} />
              </TableCell>
              <TableCell className="font-medium">{activity.name}</TableCell>
              <TableCell className="text-muted-foreground">{activity.status ?? "—"}</TableCell>
              <TableCell className="text-muted-foreground">
                {activity.assigneeName ?? "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(activity.dueDate)}</TableCell>
              <TableCell className="text-muted-foreground">
                {activity.subitemsTotal > 0
                  ? `${activity.subitemsDone}/${activity.subitemsTotal}`
                  : "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

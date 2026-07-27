import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/lib/dates";
import type { TimelineEntry } from "@/components/history/timeline";

const ACTION_LABEL: Record<TimelineEntry["action"], string> = {
  SYNC: "Sincronização",
  STATUS_CHANGE: "Mudança de status",
  FIELD_UPDATED: "Campo atualizado",
  OBSERVATION_ADDED: "Observação adicionada",
  OBSERVATION_EDITED: "Observação editada",
  COMMENT_ADDED: "Comentário",
  FILE_UPLOADED: "Arquivo enviado",
  LOGIN: "Login",
  WEEKLY_REVIEW_ADDED: "Weekly review",
};

export function HistoryTable({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhum registro ainda.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data/Hora</TableHead>
            <TableHead>Ação</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead>Autor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell className="text-muted-foreground">
                {formatDateTime(entry.createdAt)}
              </TableCell>
              <TableCell className="text-muted-foreground">{ACTION_LABEL[entry.action]}</TableCell>
              <TableCell>{entry.description}</TableCell>
              <TableCell className="text-muted-foreground">
                {entry.actor?.name ?? "Sistema"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

import {
  ArrowRightLeft,
  CalendarCheck,
  LogIn,
  MessageSquare,
  NotebookPen,
  Paperclip,
  Pencil,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { HistoryAction } from "@/generated/prisma/enums";
import { formatDateTime } from "@/lib/dates";

export type TimelineEntry = {
  id: string;
  action: HistoryAction;
  description: string;
  createdAt: Date;
  actor: { name: string } | null;
};

const ICONS: Record<HistoryAction, LucideIcon> = {
  [HistoryAction.SYNC]: RefreshCw,
  [HistoryAction.STATUS_CHANGE]: ArrowRightLeft,
  [HistoryAction.FIELD_UPDATED]: Pencil,
  [HistoryAction.OBSERVATION_ADDED]: NotebookPen,
  [HistoryAction.OBSERVATION_EDITED]: Pencil,
  [HistoryAction.COMMENT_ADDED]: MessageSquare,
  [HistoryAction.FILE_UPLOADED]: Paperclip,
  [HistoryAction.LOGIN]: LogIn,
  [HistoryAction.WEEKLY_REVIEW_ADDED]: CalendarCheck,
};

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhuma atividade registrada ainda.
      </p>
    );
  }

  return (
    <ol className="relative space-y-6 border-l pl-6">
      {entries.map((entry) => {
        const Icon = ICONS[entry.action];
        return (
          <li key={entry.id} className="relative">
            <span className="absolute -left-[29px] flex size-6 items-center justify-center rounded-full border bg-background">
              <Icon className="size-3.5 text-muted-foreground" />
            </span>
            <p className="text-sm">{entry.description}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {entry.actor?.name ?? "Sistema"} · {formatDateTime(entry.createdAt)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

import { SemaphoreDot } from "@/components/dashboard/semaphore-dot";
import { Progress } from "@/components/ui/progress";
import { diffInDays, formatDate } from "@/lib/dates";
import { computeItemHealth } from "@/lib/item-health";
import type { ProjectActivity } from "@/modules/projects/project.service";

export function ScheduleTab({ activities }: { activities: ProjectActivity[] }) {
  if (activities.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Nenhuma atividade com prazo sincronizada ainda.
      </p>
    );
  }

  const sorted = [...activities].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.getTime() - b.dueDate.getTime();
  });

  return (
    <div className="space-y-2">
      {sorted.map((activity) => {
        const health = computeItemHealth(activity);
        const daysRemaining = activity.dueDate ? diffInDays(activity.dueDate) : null;
        const progress = activity.subitemsTotal > 0
          ? Math.round((activity.subitemsDone / activity.subitemsTotal) * 100)
          : activity.completedAt
            ? 100
            : 0;

        return (
          <div key={activity.id} className="flex items-center gap-4 rounded-xl border bg-card p-4">
            <SemaphoreDot health={health} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{activity.name}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <Progress value={progress} className="h-1.5 w-32" />
                <span className="text-xs text-muted-foreground">{progress}%</span>
              </div>
            </div>
            <div className="shrink-0 text-right text-xs text-muted-foreground">
              <p>{formatDate(activity.dueDate)}</p>
              {daysRemaining !== null && (
                <p>
                  {daysRemaining >= 0
                    ? `${daysRemaining}d restantes`
                    : `${Math.abs(daysRemaining)}d de atraso`}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

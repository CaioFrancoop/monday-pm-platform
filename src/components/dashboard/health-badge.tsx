import { ProjectHealth } from "@/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CONFIG: Record<ProjectHealth, { label: string; className: string }> = {
  [ProjectHealth.GREEN]: {
    label: "No prazo",
    className: "border-success/20 bg-success/10 text-success",
  },
  [ProjectHealth.YELLOW]: {
    label: "Em risco",
    className: "border-warning/20 bg-warning/10 text-warning",
  },
  [ProjectHealth.RED]: {
    label: "Atrasado",
    className: "border-danger/20 bg-danger/10 text-danger",
  },
};

export function HealthBadge({ health }: { health: ProjectHealth }) {
  const config = CONFIG[health];
  return (
    <Badge variant="outline" className={cn(config.className)}>
      {config.label}
    </Badge>
  );
}

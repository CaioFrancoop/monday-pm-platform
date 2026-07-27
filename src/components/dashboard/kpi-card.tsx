import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Accent = "primary" | "success" | "warning" | "danger";

const ACCENT_CLASS: Record<Accent, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

export function KpiCard({
  label,
  value,
  sublabel,
  accent = "primary",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: Accent;
}) {
  return (
    <Card className="relative gap-1 overflow-hidden py-0">
      <div className={cn("absolute inset-x-0 top-0 h-0.5", ACCENT_CLASS[accent])} />
      <CardContent className="p-4">
        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <p className="mt-2 font-mono text-2xl font-medium">{value}</p>
        {sublabel && <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p>}
      </CardContent>
    </Card>
  );
}

import { Check } from "lucide-react";
import type { ItemHealth } from "@/lib/item-health";
import { cn } from "@/lib/utils";

const COLOR: Record<ItemHealth, string> = {
  DONE: "bg-success",
  GREEN: "bg-success",
  YELLOW: "bg-warning",
  RED: "bg-danger",
};

export function SemaphoreDot({ health }: { health: ItemHealth }) {
  if (health === "DONE") {
    return (
      <span className="flex size-4 items-center justify-center rounded-full bg-success/15 text-success">
        <Check className="size-3" />
      </span>
    );
  }
  return <span className={cn("inline-block size-2.5 rounded-full", COLOR[health])} />;
}

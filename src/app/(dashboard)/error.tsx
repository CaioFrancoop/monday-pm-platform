"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
      <AlertTriangle className="size-8 text-danger" />
      <div>
        <p className="font-medium">Algo deu errado nesta página.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Tente novamente. Se o problema continuar, avise o time técnico.
        </p>
      </div>
      <Button onClick={() => reset()}>Tentar novamente</Button>
    </div>
  );
}

"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

export function SyncButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function handleSync() {
    setMessage(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/sync", { method: "POST" });
        const data = await response.json();

        if (!response.ok) {
          setMessage(data.error ?? "Falha ao sincronizar.");
          return;
        }

        setMessage(
          `Sincronizado: ${data.itemsCreated} criado(s), ${data.itemsUpdated} atualizado(s).`,
        );
        router.refresh();
      } catch {
        setMessage("Falha ao sincronizar.");
      }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={handleSync} disabled={isPending} variant="outline" size="sm">
        <RefreshCw className={isPending ? "animate-spin" : ""} />
        {isPending ? "Sincronizando..." : "Sincronizar Agora"}
      </Button>
      {message && <span className="text-xs text-muted-foreground">{message}</span>}
    </div>
  );
}

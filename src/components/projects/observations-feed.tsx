"use client";

import { useCallback, useState } from "react";
import { NewObservationDialog } from "@/components/projects/new-observation-dialog";
import { ObservationCard } from "@/components/projects/observation-card";
import type { ObservationDetail, ObservationStage } from "@/components/projects/observation-types";

export function ObservationsFeed({
  stages,
  editableProjects,
  canEditMap,
  initialObservations,
}: {
  stages: ObservationStage[];
  editableProjects: { id: string; name: string }[];
  canEditMap: Record<string, boolean>;
  initialObservations: ObservationDetail[];
}) {
  const [observations, setObservations] = useState<ObservationDetail[]>(initialObservations);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/observations");
    if (response.ok) {
      setObservations(await response.json());
    }
  }, []);

  return (
    <div className="space-y-6">
      {editableProjects.length > 0 && (
        <div className="flex justify-end">
          <NewObservationDialog projects={editableProjects} stages={stages} onCreated={refresh} />
        </div>
      )}

      {observations.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhuma observação registrada ainda.
        </div>
      ) : (
        <div className="space-y-3">
          {observations.map((observation) => (
            <ObservationCard
              key={observation.id}
              observation={observation}
              canEdit={canEditMap[observation.project?.id ?? ""] ?? false}
              onChanged={refresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}

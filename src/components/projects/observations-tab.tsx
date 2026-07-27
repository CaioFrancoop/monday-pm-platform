"use client";

import { useCallback, useState } from "react";
import { NewObservationDialog } from "@/components/projects/new-observation-dialog";
import { ObservationCard } from "@/components/projects/observation-card";
import type { ObservationDetail, ObservationStage } from "@/components/projects/observation-types";

export function ObservationsTab({
  projectId,
  stages,
  canEdit,
  initialObservations,
}: {
  projectId: string;
  stages: ObservationStage[];
  canEdit: boolean;
  initialObservations: ObservationDetail[];
}) {
  const [observations, setObservations] = useState<ObservationDetail[]>(initialObservations);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/projects/${projectId}/observations`);
    if (response.ok) {
      setObservations(await response.json());
    }
  }, [projectId]);

  return (
    <div className="space-y-6">
      {canEdit && (
        <div className="flex justify-end">
          <NewObservationDialog projectId={projectId} stages={stages} onCreated={refresh} />
        </div>
      )}

      {stages.map((stage) => {
        const items = observations.filter((obs) => obs.stage.id === stage.id);
        return (
          <div key={stage.id}>
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{stage.name}</h3>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma observação nesta etapa.</p>
            ) : (
              <div className="space-y-3">
                {items.map((observation) => (
                  <ObservationCard
                    key={observation.id}
                    observation={observation}
                    canEdit={canEdit}
                    onChanged={refresh}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

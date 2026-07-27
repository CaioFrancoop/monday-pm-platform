"use client";

import Link from "next/link";
import { TrendBarChart } from "@/components/charts/bar-chart";
import { Panel } from "@/components/dashboard/panel";
import { CHART_COLORS } from "@/lib/chart-colors";

export type ProjectPhaseDeviation = {
  phaseLabel: string;
  phaseOrder: number;
  deviationDays: number;
};

export type DeadlineChartProject = {
  id: string;
  name: string;
  phases: ProjectPhaseDeviation[];
};

/** Abrevia rótulos de fase longos (ex.: "Otimização [Semana 9, 10, 11 e 12]" -> "Otimização"). */
function shortPhaseLabel(label: string): string {
  return label.replace(/\s*\[.*\]\s*$/, "").trim() || label;
}

export function ProjectDeadlineCharts({ projects }: { projects: DeadlineChartProject[] }) {
  const withPhases = projects.filter((project) => project.phases.length > 0);

  if (withPhases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
        Nenhum projeto com dados de etapa sincronizados ainda.
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground uppercase">
        Prazo realizado x previsto por etapa
      </h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {withPhases.map((project) => {
          const data = project.phases.map((phase) => ({
            label: shortPhaseLabel(phase.phaseLabel),
            value: phase.deviationDays,
            color:
              phase.deviationDays > 0
                ? CHART_COLORS.danger
                : phase.deviationDays < 0
                  ? CHART_COLORS.success
                  : CHART_COLORS.muted,
          }));

          return (
            <Link key={project.id} href={`/projetos/${project.id}`} className="block">
              <Panel
                title={project.name}
                description="Dias de atraso (vermelho) ou de folga (verde) por etapa"
              >
                <TrendBarChart data={data} height={220} />
              </Panel>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

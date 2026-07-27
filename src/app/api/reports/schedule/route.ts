import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { getScheduleOverview } from "@/modules/projects/project.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const projects = await getScheduleOverview(session.user);

  const rows = projects.map((project) => ({
    nome: project.name,
    gerente: project.managerName ?? "",
    status: project.statusLabel,
    inicioPrevisto: formatDate(project.plannedStartDate),
    terminoPrevisto: formatDate(project.plannedEndDate),
    estimativaAtual: formatDate(project.currentEstimatedEndDate),
    diasAtraso: project.daysLate,
    diasAdiantado: project.daysEarly,
    desvioPercentual: project.scheduleDeviationPercent ?? "",
    tempoRestanteDias: project.daysRemaining ?? "",
    percentualConcluido: project.percentComplete,
  }));

  const csv = toCsv(rows, [
    { key: "nome", label: "Projeto" },
    { key: "gerente", label: "Gerente" },
    { key: "status", label: "Status" },
    { key: "inicioPrevisto", label: "Início Previsto" },
    { key: "terminoPrevisto", label: "Término Previsto" },
    { key: "estimativaAtual", label: "Estimativa Atual" },
    { key: "diasAtraso", label: "Dias de Atraso" },
    { key: "diasAdiantado", label: "Dias Adiantado" },
    { key: "desvioPercentual", label: "Desvio %" },
    { key: "tempoRestanteDias", label: "Tempo Restante (dias)" },
    { key: "percentualConcluido", label: "% Concluído" },
  ]);

  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cronograma.csv"',
    },
  });
}

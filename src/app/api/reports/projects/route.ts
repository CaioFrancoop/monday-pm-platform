import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { formatDate } from "@/lib/dates";
import { listProjects } from "@/modules/projects/project.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const projects = await listProjects(session.user);

  const rows = projects.map((project) => ({
    nome: project.name,
    cliente: project.clientName ?? "",
    gerente: project.managerName ?? "",
    saude: project.health,
    percentualConcluido: project.percentComplete,
    prazoPrevisto: formatDate(project.plannedEndDate),
    diasRestantes: project.daysRemaining ?? "",
    totalAtividades: project.totalActivities,
  }));

  const csv = toCsv(rows, [
    { key: "nome", label: "Projeto" },
    { key: "cliente", label: "Cliente" },
    { key: "gerente", label: "Gerente" },
    { key: "saude", label: "Saúde" },
    { key: "percentualConcluido", label: "% Concluído" },
    { key: "prazoPrevisto", label: "Prazo Previsto" },
    { key: "diasRestantes", label: "Dias Restantes" },
    { key: "totalAtividades", label: "Total de Atividades" },
  ]);

  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="projetos.csv"',
    },
  });
}

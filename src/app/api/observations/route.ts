import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listObservationsByProjects } from "@/modules/observations/observation.service";
import { listProjects } from "@/modules/projects/project.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const projects = await listProjects(session.user);
  const observations = await listObservationsByProjects(projects.map((project) => project.id));
  return NextResponse.json(observations);
}

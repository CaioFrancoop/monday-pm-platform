import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { createObservationSchema } from "@/modules/observations/dto";
import { createObservation, listObservations } from "@/modules/observations/observation.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { projectId } = await params;
  const observations = await listObservations(projectId);
  return NextResponse.json(observations);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { projectId } = await params;

  try {
    const body = await request.json();
    const input = createObservationSchema.parse(body);
    const observation = await createObservation(projectId, input, session.user);
    return NextResponse.json(observation, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

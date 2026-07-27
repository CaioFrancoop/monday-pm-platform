import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { updateObservationSchema } from "@/modules/observations/dto";
import { updateObservation } from "@/modules/observations/observation.service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ observationId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { observationId } = await params;

  try {
    const body = await request.json();
    const input = updateObservationSchema.parse(body);
    await updateObservation(observationId, input, session.user);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

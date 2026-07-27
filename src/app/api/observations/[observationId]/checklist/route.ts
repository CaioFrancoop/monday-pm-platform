import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { createChecklistItemSchema } from "@/modules/observations/dto";
import { addChecklistItem } from "@/modules/observations/observation.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ observationId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { observationId } = await params;

  try {
    const body = await request.json();
    const input = createChecklistItemSchema.parse(body);
    const item = await addChecklistItem(observationId, input, session.user);
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

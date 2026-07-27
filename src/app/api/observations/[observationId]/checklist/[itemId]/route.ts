import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { toggleChecklistItemSchema } from "@/modules/observations/dto";
import { toggleChecklistItem } from "@/modules/observations/observation.service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ observationId: string; itemId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { observationId, itemId } = await params;

  try {
    const body = await request.json();
    const { done } = toggleChecklistItemSchema.parse(body);
    const item = await toggleChecklistItem(observationId, itemId, done, session.user);
    return NextResponse.json(item);
  } catch (error) {
    return handleApiError(error);
  }
}

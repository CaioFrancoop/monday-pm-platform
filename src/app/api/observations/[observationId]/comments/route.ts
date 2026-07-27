import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { createCommentSchema } from "@/modules/observations/dto";
import { addComment } from "@/modules/observations/observation.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ observationId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { observationId } = await params;

  try {
    const body = await request.json();
    const input = createCommentSchema.parse(body);
    const comment = await addComment(observationId, input, session.user);
    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

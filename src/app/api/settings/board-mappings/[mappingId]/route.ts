import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { setBoardMappingActive } from "@/modules/monday-sync/board-mapping.service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ mappingId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { mappingId } = await params;

  try {
    const body = await request.json();
    const mapping = await setBoardMappingActive(mappingId, Boolean(body.active), session.user);
    return NextResponse.json(mapping);
  } catch (error) {
    return handleApiError(error);
  }
}

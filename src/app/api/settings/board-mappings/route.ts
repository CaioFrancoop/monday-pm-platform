import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { addBoardMapping, listBoardMappings } from "@/modules/monday-sync/board-mapping.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  try {
    const mappings = await listBoardMappings(session.user);
    return NextResponse.json(mappings);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  try {
    const body = await request.json();
    const mondayBoardId = String(body.mondayBoardId ?? "").trim();
    if (!mondayBoardId) return NextResponse.json({ error: "Informe o ID do board." }, { status: 400 });

    const mapping = await addBoardMapping(mondayBoardId, session.user);
    return NextResponse.json(mapping, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

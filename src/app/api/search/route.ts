import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { globalSearch } from "@/modules/search/search.service";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const query = request.nextUrl.searchParams.get("q") ?? "";
  const results = await globalSearch(query, session.user);
  return NextResponse.json(results);
}

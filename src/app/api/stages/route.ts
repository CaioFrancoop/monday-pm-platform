import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listStages } from "@/modules/observations/observation.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const stages = await listStages();
  return NextResponse.json(stages);
}

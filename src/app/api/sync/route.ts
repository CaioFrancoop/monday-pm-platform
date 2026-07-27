import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runSync } from "@/modules/monday-sync/sync.service";

const MIN_INTERVAL_BETWEEN_MANUAL_SYNCS_MS = 60_000;

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const lastSync = await prisma.syncLog.findFirst({ orderBy: { startedAt: "desc" } });
  if (lastSync && Date.now() - lastSync.startedAt.getTime() < MIN_INTERVAL_BETWEEN_MANUAL_SYNCS_MS) {
    return NextResponse.json(
      { error: "Sincronização já rodou recentemente. Aguarde um minuto e tente novamente." },
      { status: 429 },
    );
  }

  try {
    const result = await runSync({ triggeredBy: "MANUAL", triggeredById: session.user.id });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Falha ao sincronizar." },
      { status: 500 },
    );
  }
}

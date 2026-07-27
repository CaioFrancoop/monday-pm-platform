import { NextResponse } from "next/server";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  if (error && typeof error === "object" && "issues" in error) {
    // Erro de validação do Zod
    return NextResponse.json({ error: "Dados inválidos.", details: error }, { status: 400 });
  }
  console.error(error);
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "Erro inesperado." },
    { status: 500 },
  );
}

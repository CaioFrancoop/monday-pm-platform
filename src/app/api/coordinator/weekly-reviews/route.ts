import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/api-utils";
import { auth } from "@/lib/auth";
import { ForbiddenError } from "@/lib/errors";
import { canAccessCoordinatorArea } from "@/lib/rbac";
import { createWeeklyReviewSchema } from "@/modules/coordinator/dto";
import { createWeeklyReview, listWeeklyReviews } from "@/modules/coordinator/coordinator.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!canAccessCoordinatorArea(session.user.role)) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const reviews = await listWeeklyReviews();
  return NextResponse.json(reviews);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  try {
    if (!canAccessCoordinatorArea(session.user.role)) throw new ForbiddenError();

    const body = await request.json();
    const input = createWeeklyReviewSchema.parse(body);
    const review = await createWeeklyReview(input, session.user.id);
    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

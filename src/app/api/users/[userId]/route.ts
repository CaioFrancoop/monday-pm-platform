import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { updateUserSchema } from "@/modules/users/dto";
import { updateUser } from "@/modules/users/user.service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { userId } = await params;

  try {
    const body = await request.json();
    const input = updateUserSchema.parse(body);
    const user = await updateUser(userId, input, session.user);
    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}

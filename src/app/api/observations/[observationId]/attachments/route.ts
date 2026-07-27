import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { handleApiError } from "@/lib/api-utils";
import { addAttachment } from "@/modules/observations/observation.service";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ observationId: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const { observationId } = await params;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Arquivo não enviado." }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "Arquivo excede 20MB." }, { status: 400 });
    }

    const blob = await put(`observations/${observationId}/${Date.now()}-${file.name}`, file, {
      access: "public",
    });

    const attachment = await addAttachment(
      observationId,
      { fileName: file.name, url: blob.url, mimeType: file.type, size: file.size },
      session.user,
    );

    return NextResponse.json(attachment, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

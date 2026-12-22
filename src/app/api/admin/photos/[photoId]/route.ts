
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db";
import { notFound } from "@/server/lib/errors";
import { withApiHandler } from "@/server/lib/http";
import { readPhoto } from "@/server/storage/photoStorage";
import { uuidSchema } from "@/server/validation/application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/photos/:photoId — streams one applicant photo. Admins only; never cached publicly. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ photoId: string }> },
) {
  return withApiHandler("admin.applications.photo", async (req, { requestId }) => {
    await requireAdmin(req);
    const { photoId } = await params;

    if (!uuidSchema.safeParse(photoId).success) {
      throw notFound("Photo not found.");
    }

    const p = await prisma.applicationPhoto.findUnique({
      where: { id: photoId },
    });

    if (!p) throw notFound("Photo not found.");

    let bytes: Buffer;

    try {
      bytes = await readPhoto(p.storagePath);
    } catch {
      throw notFound("The photo file is missing from storage.");
    }

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": p.mimeType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${p.viewType.toLowerCase()}.${p.mimeType === "image/png" ? "png" : "jpg"}"`,
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
        "X-Request-Id": requestId,
      },
    });
  })(request);
}


import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { notFound } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { getApplicationPhotos } from "@/server/services/applicationService";
import { uuidSchema } from "@/server/validation/application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/applications/:id/photos — the four photo records (Front, Right, Left, Back) with their image URLs. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiHandler("admin.applications.photos", async (req, { requestId }) => {
    await requireAdmin(req);
    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      throw notFound("Application not found.");
    }

    return jsonSuccess({ photos: await getApplicationPhotos(id) }, requestId);
  })(request);
}

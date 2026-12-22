
import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { notFound } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { getApplication } from "@/server/services/applicationService";
import { uuidSchema } from "@/server/validation/application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/applications/:id — one application with all fields and its four photos. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withApiHandler("admin.applications.detail", async (req, { requestId }) => {
    await requireAdmin(req);
    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      throw notFound("Application not found.");
    }

    return jsonSuccess({ application: await getApplication(id) }, requestId);
  })(request);
}

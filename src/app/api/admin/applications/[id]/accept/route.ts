import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { notFound } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { acceptApplication } from "@/server/services/applicationService";
import { uuidSchema } from "@/server/validation/application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** POST /api/admin/applications/:id/accept — status → ACCEPTED and a Staff record, in one transaction. */
export async function POST(request: NextRequest, context: RouteContext) {
  return withApiHandler("admin.applications.accept", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw notFound("Application not found.");
    }
    const result = await acceptApplication(id, admin.adminId);
    return jsonSuccess(result, requestId);
  })(request);
}

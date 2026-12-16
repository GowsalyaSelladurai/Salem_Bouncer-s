import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { validationError } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { parseAdminStaffId, validateUploadedStaffPhoto } from "@/server/modules/staff/staff.admin.schema";
import { staffAdminService } from "@/server/modules/staff/staff.admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** POST /api/admin/staff/:id/photo – validate and persistently store staff profile photo in PostgreSQL. */
export async function POST(request: NextRequest, context: RouteContext) {
  return withApiHandler("admin.staff.uploadPhoto", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);
    const { id: rawId } = await context.params;
    const id = parseAdminStaffId(rawId);

    const formData = await req.formData();
    const file = formData.get("photo");
    if (!(file instanceof File)) {
      throw validationError({ photo: "Select an image file to upload." });
    }

    const validated = await validateUploadedStaffPhoto(file);
    const updated = await staffAdminService.uploadStaffPhoto(id, validated, admin, log);
    return jsonSuccess(updated, requestId);
  })(request);
}

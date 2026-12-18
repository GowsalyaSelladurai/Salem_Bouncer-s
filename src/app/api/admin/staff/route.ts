import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { jsonSuccess, readJsonBody, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { parseAdminStaffCreate } from "@/server/modules/staff/staff.admin.schema";
import { staffAdminService } from "@/server/modules/staff/staff.admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_384;

/** GET /api/admin/staff – list all staff profiles (including private salary/commission fields). */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.staff.list", async (req, { requestId, log }) => {
    await requireAdmin(req);
    const data = await staffAdminService.listStaff(log);
    return jsonSuccess(data, requestId);
  })(request);
}

/** POST /api/admin/staff – create a new staff profile. */
export async function POST(request: NextRequest) {
  return withApiHandler("admin.staff.create", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);
    const body = await readJsonBody(req, MAX_BODY_BYTES);
    const input = parseAdminStaffCreate(body);
    const created = await staffAdminService.createStaff(input, admin, log);
    return jsonSuccess(created, requestId, { status: 201 });
  })(request);
}

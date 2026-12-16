import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { jsonSuccess, readJsonBody, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import {
  parseAdminAvailabilityCreate,
  parseAdminAvailabilityListQuery,
} from "@/server/modules/availability/availability.admin.schema";
import { availabilityAdminService } from "@/server/modules/availability/availability.admin.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8192;

/** GET /api/admin/availability – list staff unavailability blocks and staff options. */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.availability.list", async (req, { requestId, log }) => {
    await requireAdmin(req);
    const query = parseAdminAvailabilityListQuery(req.nextUrl.searchParams);
    const data = await availabilityAdminService.listAvailability(query, log);
    return jsonSuccess(data, requestId);
  })(request);
}

/** POST /api/admin/availability – create a staff unavailability block. */
export async function POST(request: NextRequest) {
  return withApiHandler("admin.availability.create", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);
    const body = await readJsonBody(req, MAX_BODY_BYTES);
    const input = parseAdminAvailabilityCreate(body);
    const created = await availabilityAdminService.createAvailability(input, admin, log);
    return jsonSuccess(created, requestId, { status: 201 });
  })(request);
}

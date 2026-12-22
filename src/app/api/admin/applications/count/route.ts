import type { NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/applications/count — lightweight pending applications count for Admin Sidebar. */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.applications.count", async (req, { requestId }) => {
    await requireAdmin(req);
    const pendingCount = await prisma.application.count({ where: { status: "PENDING" } });
    return jsonSuccess({ pendingCount }, requestId);
  })(request);
}

import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin-guard";
import { validationError } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { zodIssuesToFieldErrors } from "@/server/modules/enquiries/enquiry.schema";
import { listApplications } from "@/server/services/applicationService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED"]).optional(),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  q: z.string().max(100).optional(),
});

/** GET /api/admin/applications?status=&gender=&q= — applications for the Admin Hire screen (newest first, with photos). */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.applications.list", async (req, { requestId }) => {
    await requireAdmin(req);
    const sp = req.nextUrl.searchParams;
    const parsed = querySchema.safeParse({
      status: sp.get("status")?.toUpperCase() || undefined,
      gender: sp.get("gender")?.toUpperCase() || undefined,
      q: sp.get("q") || undefined,
    });
    if (!parsed.success) throw validationError(zodIssuesToFieldErrors(parsed.error));

    const applications = await listApplications(parsed.data);
    return jsonSuccess({ applications }, requestId);
  })(request);
}

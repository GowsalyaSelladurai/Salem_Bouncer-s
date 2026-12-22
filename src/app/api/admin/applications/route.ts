import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { validationError } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "REJECTED"]).optional(),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  q: z.string().max(100).optional(),
});

/** GET /api/admin/applications?status=&gender=&q=&countOnly=1 — applications for the Admin Hire screen or lightweight pending count for Sidebar. */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.applications.list", async (req, { requestId }) => {
    await requireAdmin(req);
    const sp = new URL(req.url).searchParams;
    if (sp.get("countOnly") === "1") {
      const pendingCount = await prisma.application.count({ where: { status: "PENDING" } });
      return jsonSuccess({ pendingCount }, requestId);
    }
    const parsed = querySchema.safeParse({
      status: sp.get("status")?.toUpperCase() || undefined,
      gender: sp.get("gender")?.toUpperCase() || undefined,
      q: sp.get("q") || undefined,
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      throw validationError(fieldErrors);
    }
    const { listApplications } = await import("@/server/services/applicationService");
    return jsonSuccess({ applications: await listApplications(parsed.data) }, requestId);
  })(request);
}

import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth/admin-guard";
import { validationError } from "@/server/lib/errors";
import { jsonSuccess, readJsonBody, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import {
  adminNotificationRepository,
  type AdminNotificationRow,
} from "@/server/modules/admin-notifications/admin-notification.repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4096;

const patchSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("markAllRead"),
  }),
  z.strictObject({
    action: z.literal("markRead"),
    id: z.string().uuid("Invalid notification ID."),
  }),
]);

function serializeNotification(row: AdminNotificationRow) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    href: row.href,
    referenceNumber: row.referenceNumber,
    isRead: row.isRead,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** GET /api/admin/notifications — recent admin bell notifications + unread count. */
export async function GET(request: NextRequest) {
  return withApiHandler("admin.notifications.list", async (req, { requestId }) => {
    await requireAdmin(req);

    const rawLimit = req.nextUrl.searchParams.get("limit");
    let limit = 20;
    if (rawLimit !== null) {
      const parsedLimit = Number(rawLimit);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
        throw validationError({ limit: "Limit must be a whole number between 1 and 50." });
      }
      limit = parsedLimit;
    }

    const { items, unreadCount } = await adminNotificationRepository.listRecent(limit);
    return jsonSuccess(
      {
        notifications: items.map(serializeNotification),
        unreadCount,
      },
      requestId,
    );
  })(request);
}

/** PATCH /api/admin/notifications — mark one or all notifications as read. */
export async function PATCH(request: NextRequest) {
  return withApiHandler("admin.notifications.update", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const rawBody = await readJsonBody(req, MAX_BODY_BYTES);
    const parsed = patchSchema.safeParse(rawBody);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      throw validationError(fieldErrors);
    }

    if (parsed.data.action === "markAllRead") {
      const { updatedCount } = await adminNotificationRepository.markAllAsRead();
      log.info("admin notifications marked all read", {
        adminId: admin.adminId,
        updatedCount,
      });
      return jsonSuccess({ updatedCount, unreadCount: 0 }, requestId);
    }

    const notification = await adminNotificationRepository.markAsRead(parsed.data.id);
    const { unreadCount } = await adminNotificationRepository.listRecent(1);
    log.info("admin notification marked read", {
      adminId: admin.adminId,
      notificationId: notification.id,
    });
    return jsonSuccess(
      {
        notification: serializeNotification(notification),
        unreadCount,
      },
      requestId,
    );
  })(request);
}

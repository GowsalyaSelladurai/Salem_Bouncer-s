import { type AdminNotificationType, type Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { notFound } from "@/server/lib/errors";

const ALLOWED_NOTIFICATION_HREFS = new Set([
  "/admin/enquiries",
  "/admin/bookings",
  "/admin/hire",
]);

export function sanitizeAdminNotificationHref(href: string): string {
  return ALLOWED_NOTIFICATION_HREFS.has(href) ? href : "/admin/dashboard";
}

export interface NewAdminNotificationInput {
  type: AdminNotificationType;
  title: string;
  message: string;
  href: "/admin/enquiries" | "/admin/bookings" | "/admin/hire";
  referenceNumber: string;
}

const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  title: true,
  message: true,
  href: true,
  referenceNumber: true,
  isRead: true,
  readAt: true,
  createdAt: true,
} as const;

export type AdminNotificationRow = {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  href: string;
  referenceNumber: string;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
};

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function createAdminNotification(
  db: DbClient,
  input: NewAdminNotificationInput,
): Promise<AdminNotificationRow> {
  return db.adminNotification.create({
    data: {
      type: input.type,
      title: input.title.slice(0, 160),
      message: input.message.slice(0, 500),
      href: sanitizeAdminNotificationHref(input.href),
      referenceNumber: input.referenceNumber.slice(0, 64),
    },
    select: NOTIFICATION_SELECT,
  });
}

export const adminNotificationRepository = {
  async listRecent(limit = 20): Promise<{ items: AdminNotificationRow[]; unreadCount: number }> {
    const safeLimit = Math.min(Math.max(1, limit), 50);
    const [items, unreadCount] = await Promise.all([
      prisma.adminNotification.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: safeLimit,
        select: NOTIFICATION_SELECT,
      }),
      prisma.adminNotification.count({
        where: { isRead: false },
      }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        href: sanitizeAdminNotificationHref(item.href),
      })),
      unreadCount,
    };
  },

  async markAsRead(id: string): Promise<AdminNotificationRow> {
    const existing = await prisma.adminNotification.findUnique({
      where: { id },
      select: NOTIFICATION_SELECT,
    });
    if (!existing) {
      throw notFound("Notification not found.");
    }
    if (existing.isRead) {
      return {
        ...existing,
        href: sanitizeAdminNotificationHref(existing.href),
      };
    }
    const updated = await prisma.adminNotification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
      select: NOTIFICATION_SELECT,
    });
    return {
      ...updated,
      href: sanitizeAdminNotificationHref(updated.href),
    };
  },

  async markAllAsRead(): Promise<{ updatedCount: number }> {
    const result = await prisma.adminNotification.updateMany({
      where: { isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updatedCount: result.count };
  },
};

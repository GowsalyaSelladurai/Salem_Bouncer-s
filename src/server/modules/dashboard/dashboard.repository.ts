import type { Prisma } from "@prisma/client";
import type { BookingStatusValue } from "@/lib/booking-constants";
import { prisma } from "@/server/db/prisma";
import type { DashboardBookingStatusCounts } from "@/types/booking-api";
import type { ResolvedDashboardPeriod } from "./dashboard.admin.schema";

function emptyBookingCounts(): DashboardBookingStatusCounts {
  return {
    total: 0,
    PENDING: 0,
    UNDER_REVIEW: 0,
    QUOTATION_SHARED: 0,
    CONFIRMED: 0,
    STAFF_ASSIGNED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
}

function extractCount(count: unknown): number {
  if (typeof count === "object" && count !== null && "_all" in count) {
    const val = (count as { _all?: number })._all;
    return typeof val === "number" ? val : 0;
  }
  return 0;
}

function mapGroupedBookings(
  rows: { status: BookingStatusValue; _count?: unknown }[],
): DashboardBookingStatusCounts {
  const counts = emptyBookingCounts();
  for (const row of rows) {
    const n = extractCount(row._count);
    counts[row.status] = n;
    counts.total += n;
  }
  return counts;
}

export const dashboardRepository = {
  async getDashboardMetrics(period: ResolvedDashboardPeriod) {
    const createdWhere: Prisma.BookingWhereInput =
      period.createdStartAt && period.createdEndAt
        ? { submittedAt: { gte: period.createdStartAt, lt: period.createdEndAt } }
        : {};

    const eventWhere: Prisma.BookingWhereInput =
      period.eventStartDate && period.eventEndDate
        ? { eventDate: { gte: period.eventStartDate, lte: period.eventEndDate } }
        : {};

    const enquiryWhere: Prisma.EnquiryWhereInput =
      period.createdStartAt && period.createdEndAt
        ? { submittedAt: { gte: period.createdStartAt, lt: period.createdEndAt } }
        : {};

    const now = new Date();

    const [
      bookingsCreatedGroups,
      eventsScheduledGroups,
      enquiryGroups,
      activeStaffCount,
      activePackagesCount,
      upcomingConfirmedEvents,
      upcomingNeedingAssignmentRows,
      activeUnavailabilityCount,
      recentBookings,
      recentEnquiries,
      recentStatusChanges,
      recentAssignments,
    ] = await prisma.$transaction([
      prisma.booking.groupBy({
        by: ["status"],
        where: createdWhere,
        orderBy: { status: "asc" },
        _count: { _all: true },
      }),
      prisma.booking.groupBy({
        by: ["status"],
        where: eventWhere,
        orderBy: { status: "asc" },
        _count: { _all: true },
      }),
      prisma.enquiry.groupBy({
        by: ["status"],
        where: enquiryWhere,
        orderBy: { status: "asc" },
        _count: { _all: true },
      }),
      prisma.staffProfile.count({ where: { isActive: true } }),
      prisma.servicePackage.count({ where: { isActive: true } }),
      prisma.booking.count({
        where: {
          status: { in: ["CONFIRMED", "STAFF_ASSIGNED"] },
          eventDate: { gte: period.todayIstDate },
        },
      }),
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*)::bigint AS count
        FROM "Booking" b
        WHERE b."status" IN ('CONFIRMED'::"BookingStatus", 'STAFF_ASSIGNED'::"BookingStatus")
          AND b."eventDate" >= ${period.todayIstDate}
          AND (
            SELECT COUNT(*)
            FROM "BookingAssignment" ba
            WHERE ba."bookingId" = b."id" AND ba."status" = 'ACTIVE'::"AssignmentStatus"
          ) < b."staffCount"
      `,
      prisma.staffUnavailability.count({
        where: { isActive: true, endAt: { gte: now } },
      }),
      prisma.booking.findMany({
        take: 5,
        orderBy: { submittedAt: "desc" },
        select: {
          id: true,
          referenceNumber: true,
          fullName: true,
          eventType: true,
          eventDate: true,
          status: true,
          submittedAt: true,
        },
      }),
      prisma.enquiry.findMany({
        take: 5,
        orderBy: { submittedAt: "desc" },
        select: {
          id: true,
          referenceNumber: true,
          fullName: true,
          status: true,
          submittedAt: true,
        },
      }),
      prisma.bookingStatusHistory.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          bookingId: true,
          fromStatus: true,
          toStatus: true,
          note: true,
          changedBy: true,
          createdAt: true,
          booking: { select: { referenceNumber: true } },
        },
      }),
      prisma.bookingAssignment.findMany({
        take: 8,
        orderBy: { assignedAt: "desc" },
        select: {
          id: true,
          bookingId: true,
          status: true,
          assignedAt: true,
          replacedAt: true,
          replacementReason: true,
          booking: { select: { referenceNumber: true } },
          staffProfile: { select: { displayName: true, code: true } },
        },
      }),
    ]);

    const enquiryStats = { total: 0, newCount: 0, inProgressCount: 0, contactedCount: 0 };
    for (const row of enquiryGroups) {
      const n = extractCount(row._count);
      enquiryStats.total += n;
      if (row.status === "NEW") enquiryStats.newCount = n;
      if (row.status === "IN_PROGRESS") enquiryStats.inProgressCount = n;
      if (row.status === "CONTACTED") enquiryStats.contactedCount = n;
    }

    return {
      filter: {
        preset: period.preset,
        from: period.from,
        to: period.to,
      },
      bookingsCreatedInPeriod: mapGroupedBookings(bookingsCreatedGroups),
      eventsScheduledInPeriod: mapGroupedBookings(eventsScheduledGroups),
      enquiriesInPeriod: enquiryStats,
      operations: {
        activeStaffCount,
        activePackagesCount,
        upcomingConfirmedEvents,
        upcomingEventsNeedingAssignment: Number(upcomingNeedingAssignmentRows[0]?.count ?? 0),
        activeUnavailabilityCount,
      },
      recentActivity: {
        bookings: recentBookings.map((b) => ({
          id: b.id,
          referenceNumber: b.referenceNumber,
          fullName: b.fullName,
          eventType: b.eventType,
          eventDate: b.eventDate.toISOString().slice(0, 10),
          status: b.status,
          submittedAt: b.submittedAt.toISOString(),
        })),
        enquiries: recentEnquiries.map((e) => ({
          id: e.id,
          referenceNumber: e.referenceNumber,
          fullName: e.fullName,
          status: e.status,
          submittedAt: e.submittedAt.toISOString(),
        })),
        statusChanges: recentStatusChanges.map((h) => ({
          id: h.id,
          bookingId: h.bookingId,
          referenceNumber: h.booking.referenceNumber,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          changedBy: h.changedBy,
          createdAt: h.createdAt.toISOString(),
        })),
        assignments: recentAssignments.map((a) => ({
          id: a.id,
          bookingId: a.bookingId,
          referenceNumber: a.booking.referenceNumber,
          staffName: a.staffProfile.displayName,
          staffCode: a.staffProfile.code,
          status: a.status,
          assignedAt: a.assignedAt.toISOString(),
          replacedAt: a.replacedAt?.toISOString() ?? null,
          replacementReason: a.replacementReason,
        })),
      },
    };
  },
};

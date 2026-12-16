
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { STAFF, BOOKINGS } from "@/data/mock";

export const runtime = "nodejs";

function validDateRange(startAt: Date, endAt: Date) {
  return (
    Number.isFinite(startAt.getTime()) &&
    Number.isFinite(endAt.getTime()) &&
    startAt < endAt
  );
}

function validStaff(id: number) {
  return STAFF.some((staff) => staff.id === id);
}

function getDate(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") {
    return new Date(NaN);
  }

  return new Date(value);
}

// Checks conflicts only within the requested date/time range.
async function checkConflict(
  db: typeof prisma,
  staffId: number,
  startAt: Date,
  endAt: Date,
  excludeId?: number
): Promise<string | null> {
  // Existing active assignment.
  const assignment = await db.staffAssignment.findFirst({
    where: {
      staffId,
      status: "ASSIGNED",
      startAt: { lt: endAt },
      endAt: { gt: startAt },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  if (assignment) {
    return "Staff already has another assigned event during this time.";
  }

  // Approved leave.
  const leave = await db.staffLeave.findFirst({
    where: {
      staffId,
      status: "APPROVED",
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
  });

  if (leave) {
    return "Staff has approved leave during this time.";
  }

  // Admin-created unavailable period.
  const unavailable = await db.staffAvailability.findFirst({
    where: {
      staffId,
      status: "UNAVAILABLE",
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
  });

  if (unavailable) {
    return "Staff is marked unavailable during this time.";
  }

  // No conflict means available by default.
  return null;
}

// Get assignments.
export async function GET() {
  try {
    const assignments = await prisma.staffAssignment.findMany({
      include: { attendance: true },
      orderBy: { startAt: "desc" },
    });

    return NextResponse.json({
      assignments,
      staff: STAFF,
      bookings: BOOKINGS,
    });
  } catch (error) {
    console.error("Assignment GET:", error);

    return NextResponse.json(
      {
        error: "Unable to load assignments.",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

// Create one or multiple staff assignments.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const rawIds: unknown[] = Array.isArray(body.staffIds)
      ? body.staffIds
      : [body.staffId];

    const parsedIds = rawIds.map((value) => Number(value));

    if (
      parsedIds.length === 0 ||
      parsedIds.some(
        (id) => !Number.isInteger(id) || !validStaff(id)
      )
    ) {
      return NextResponse.json(
        { error: "Select valid staff members." },
        { status: 400 }
      );
    }

    // Remove duplicate staff IDs.
    const staffIds = [...new Set(parsedIds)];

    const bookingId = String(body.bookingId || "").trim();
    const startAt = getDate(body.startAt);
    const endAt = getDate(body.endAt);

    if (!BOOKINGS.some((booking) => booking.id === bookingId)) {
      return NextResponse.json(
        { error: "Invalid booking. Select an existing booking." },
        { status: 400 }
      );
    }

    if (!validDateRange(startAt, endAt)) {
      return NextResponse.json(
        { error: "Invalid event date or time range." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const conflicts: {
        staffId: number;
        reason: string;
      }[] = [];

      // Validate every selected staff member first.
      for (const staffId of staffIds) {
        const conflict = await checkConflict(
          tx as unknown as typeof prisma,
          staffId,
          startAt,
          endAt
        );

        if (conflict) {
          conflicts.push({
            staffId,
            reason: conflict,
          });
        }
      }

      // Do not create partial assignments.
      if (conflicts.length > 0) {
        return {
          conflicts,
          assignments: [],
        };
      }

      const createdAssignments = [];

      for (const staffId of staffIds) {
        const assignment = await tx.staffAssignment.create({
          data: {
            staffId,
            bookingId,
            startAt,
            endAt,
            location: String(body.location || "").trim() || null,
            notes: String(body.notes || "").trim() || null,
            status: "ASSIGNED",
          },
          include: { attendance: true },
        });

        createdAssignments.push(assignment);
      }

      return {
        conflicts: [],
        assignments: createdAssignments,
      };
    });

    if (result.conflicts.length > 0) {
      return NextResponse.json(
        {
          error: "Some staff members cannot be assigned.",
          conflicts: result.conflicts,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        message: "Staff assigned successfully.",
        assignments: result.assignments,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Assignment POST:", error);

    return NextResponse.json(
      {
        error: "Unable to create assignments.",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

// Remove or replace an assigned staff member.
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid assignment ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.staffAssignment.findUnique({
      where: { id },
    });

    if (!existing || existing.status !== "ASSIGNED") {
      return NextResponse.json(
        { error: "Active assignment not found." },
        { status: 404 }
      );
    }

    // Remove assignment.
    if (body.action === "remove") {
      const updated = await prisma.staffAssignment.update({
        where: { id },
        data: { status: "REMOVED" },
        include: { attendance: true },
      });

      return NextResponse.json({
        message: "Staff removed from booking.",
        assignment: updated,
      });
    }

    // Replace assigned staff.
    if (body.action === "replace") {
      const newStaffId = Number(body.staffId);

      if (
        !Number.isInteger(newStaffId) ||
        !validStaff(newStaffId)
      ) {
        return NextResponse.json(
          { error: "Invalid replacement staff member." },
          { status: 400 }
        );
      }

      if (newStaffId === existing.staffId) {
        return NextResponse.json({
          message: "This staff member is already assigned.",
          assignment: existing,
        });
      }

      const result = await prisma.$transaction(async (tx) => {
        const conflict = await checkConflict(
          tx as unknown as typeof prisma,
          newStaffId,
          existing.startAt,
          existing.endAt
        );

        if (conflict) {
          return {
            conflict,
            assignment: null,
          };
        }

        const updated = await tx.staffAssignment.update({
          where: { id },
          data: { staffId: newStaffId },
          include: { attendance: true },
        });

        return {
          conflict: null,
          assignment: updated,
        };
      });

      if (result.conflict) {
        return NextResponse.json(
          { error: result.conflict },
          { status: 409 }
        );
      }

      return NextResponse.json({
        message: "Staff replaced successfully.",
        assignment: result.assignment,
      });
    }

    return NextResponse.json(
      { error: "Action must be replace or remove." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Assignment PATCH:", error);

    return NextResponse.json(
      {
        error: "Unable to update assignment.",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

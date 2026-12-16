
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { STAFF, BOOKINGS } from "@/data/mock";

export const runtime = "nodejs";

const validStaff = (id: number) => STAFF.some((staff) => staff.id === id);

function validDates(startAt: Date, endAt: Date) {
  return (
    Number.isFinite(startAt.getTime()) &&
    Number.isFinite(endAt.getTime()) &&
    startAt < endAt
  );
}

function getDate(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") {
    return new Date(NaN);
  }

  return new Date(value);
}

export async function GET() {
  try {
    const [availability, leaves, assignments] = await Promise.all([
      prisma.staffAvailability.findMany({
        orderBy: { startAt: "asc" },
      }),

      prisma.staffLeave.findMany({
        orderBy: { startAt: "asc" },
      }),

      prisma.staffAssignment.findMany({
        where: { status: "ASSIGNED" },
        include: { attendance: true },
        orderBy: { startAt: "asc" },
      }),
    ]);

    return NextResponse.json({
      staff: STAFF,
      bookings: BOOKINGS,
      availability,
      leaves,
      assignments,
    });
  } catch (error) {
    console.error("Availability GET:", error);

    return NextResponse.json(
      {
        error: "Unable to load availability",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

// Create an unavailable period for a specific staff member.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const staffId = Number(body.staffId);
    const startAt = getDate(body.startAt);
    const endAt = getDate(body.endAt);
    const status = String(body.status || "UNAVAILABLE").toUpperCase();

    if (!Number.isInteger(staffId) || !validStaff(staffId)) {
      return NextResponse.json(
        { error: "Invalid staff member." },
        { status: 400 }
      );
    }

    if (!validDates(startAt, endAt)) {
      return NextResponse.json(
        { error: "Enter a valid date and time range." },
        { status: 400 }
      );
    }

    if (status !== "UNAVAILABLE") {
      return NextResponse.json(
        {
          error:
            "Only UNAVAILABLE time blocks can be created. Staff are available by default.",
        },
        { status: 400 }
      );
    }

    // Check existing active assignments only during this period.
    const assignment = await prisma.staffAssignment.findFirst({
      where: {
        staffId,
        status: "ASSIGNED",
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
    });

    if (assignment) {
      return NextResponse.json(
        {
          error:
            "This staff member already has an assignment during this period.",
        },
        { status: 409 }
      );
    }

    // Check approved leave only during this period.
    const approvedLeave = await prisma.staffLeave.findFirst({
      where: {
        staffId,
        status: "APPROVED",
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
    });

    if (approvedLeave) {
      return NextResponse.json(
        {
          error:
            "This staff member already has approved leave during this period.",
        },
        { status: 409 }
      );
    }

    const record = await prisma.staffAvailability.create({
      data: {
        staffId,
        startAt,
        endAt,
        status: "UNAVAILABLE",
        note: String(body.note || "").trim() || null,
      },
    });

    return NextResponse.json(
      {
        message: "Unavailable time saved successfully.",
        availability: record,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Availability POST:", error);

    return NextResponse.json(
      {
        error: "Unable to save unavailable time.",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

// Delete an unavailable period.
export async function DELETE(request: NextRequest) {
  try {
    const id = Number(request.nextUrl.searchParams.get("id"));

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid availability ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.staffAvailability.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Availability record not found." },
        { status: 404 }
      );
    }

    await prisma.staffAvailability.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Unavailable period removed successfully.",
    });
  } catch (error) {
    console.error("Availability DELETE:", error);

    return NextResponse.json(
      {
        error: "Unable to remove unavailable time.",
        details: String(error),
      },
      { status: 500 }
    );
  }
}

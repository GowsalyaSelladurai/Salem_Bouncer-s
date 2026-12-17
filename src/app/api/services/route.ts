
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Fetch all services
export async function GET() {
  try {
    const services = await prisma.service.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: services,
    });
  } catch (error) {
    console.error("GET Services Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch services" },
      { status: 500 }
    );
  }
}

// POST: Create a new service
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const slug = String(body.slug ?? "").trim();
    const name = String(body.name ?? "").trim();
    const icon = String(body.icon ?? "").trim();
    const description = String(body.description ?? "").trim();

    if (!slug || !name || !icon || !description) {
      return NextResponse.json(
        { success: false, message: "All fields are required" },
        { status: 400 }
      );
    }

    const service = await prisma.service.create({
      data: {
        slug,
        name,
        icon,
        description,
        isActive: body.isActive ?? true,
      },
    });

    return NextResponse.json(
      { success: true, data: service },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Services Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create service" },
      { status: 500 }
    );
  }
}

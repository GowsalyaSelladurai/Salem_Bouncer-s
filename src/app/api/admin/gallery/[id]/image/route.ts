
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET - Display image stored in PostgreSQL
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = Number(params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid image ID" },
        { status: 400 }
      );
    }

    const image = await prisma.gallery.findUnique({
      where: { id },
      select: {
        imageData: true,
        mimeType: true,
      },
    });

    if (!image) {
      return NextResponse.json(
        { error: "Image not found" },
        { status: 404 }
      );
    }

    return new NextResponse(Buffer.from(image.imageData), {
      status: 200,
      headers: {
        "Content-Type": image.mimeType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Gallery image error:", error);

    return NextResponse.json(
      { error: "Failed to load image" },
      { status: 500 }
    );
  }
}

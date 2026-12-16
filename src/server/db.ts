
import "server-only";
import { PrismaClient } from "@prisma/client";

/* One PrismaClient per server process.
   Cache the instance during Next.js development hot reloads. */

const g = globalThis as unknown as {
  __prisma?: PrismaClient;
};

function create() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Please configure it in your .env file."
    );
  }

  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });
}

export const prisma: PrismaClient = g.__prisma ?? create();

if (process.env.NODE_ENV !== "production") {
  g.__prisma = prisma;
}

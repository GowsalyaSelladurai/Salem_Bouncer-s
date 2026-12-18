
import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/server/db";
import { forbidden, unauthorized } from "@/server/http";
import { SESSION_COOKIE, verifySession } from "@/server/auth/session";

/* Authorization for every /api/admin/* handler.
   Verifies the signed cookie AND that the admin account still exists and is active. */
export async function requireAdmin() {
  const cookieStore = await cookies();

  const s = await verifySession(
    cookieStore.get(SESSION_COOKIE)?.value
  );

  if (!s) throw unauthorized();

  const user = await prisma.user.findUnique({
    where: { id: s.sub },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw unauthorized(
      "Your session is no longer valid. Please sign in again."
    );
  }

  if (user.role !== "ADMIN") throw forbidden();

  return user;
}

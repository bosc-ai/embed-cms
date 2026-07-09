import "server-only";
import { prisma } from "./db";

/**
 * Fetch an invitation only if it's still usable (pending + not expired).
 * Kept out of the page component so the current-time read stays out of render
 * (React 19's purity rule forbids impure calls like `new Date()` there).
 */
export async function getValidInvite(token: string) {
  if (!token) return null;
  return prisma.invitation.findFirst({
    where: { token, status: "pending", expiresAt: { gt: new Date() } },
  });
}

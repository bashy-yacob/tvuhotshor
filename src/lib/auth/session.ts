// Sessions (spec 6.1): a random token in the cookie, only its hash in the database.
// Valid 7 days; ends after 12 hours without activity.
import "server-only";
import { db } from "@/lib/db";
import { AUTH } from "./config";
import { newToken, sha256 } from "./tokens";

export type SessionUser = { id: string; name: string; email: string };

export async function createSession(userId: string, now = new Date()): Promise<string> {
  const token = newToken();
  await db.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      expiresAt: new Date(now.getTime() + AUTH.session.maxAgeMs),
      lastSeenAt: now,
    },
  });
  return token;
}

export async function validateSession(token: string, now = new Date()): Promise<SessionUser | null> {
  const tokenHash = sha256(token);
  const session = await db.session.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  if (!session) return null;
  const idleSince = now.getTime() - session.lastSeenAt.getTime();
  if (session.expiresAt <= now || idleSince >= AUTH.session.idleMs) {
    await db.session.deleteMany({ where: { tokenHash } });
    return null;
  }
  // Activity is written at most every 5 minutes, not on every request.
  if (idleSince >= AUTH.session.touchEveryMs) {
    await db.session.updateMany({ where: { tokenHash }, data: { lastSeenAt: now } });
  }
  return session.user;
}

export async function deleteSession(token: string): Promise<void> {
  await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
}

export async function deleteAllSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}

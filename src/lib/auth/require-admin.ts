// requireAdmin() (spec 6.0): the first line of every dashboard page and server action.
// Without a valid session it redirects to /admin/login; nothing after it runs.
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { COOKIE } from "./cookies";
import { validateSession, type SessionUser } from "./session";

/** The signed-in secretary, or null. Cached per request, so the layout and the page share one lookup. */
export const getAdmin = cache(async (): Promise<SessionUser | null> => {
  // The check reads the clock (expiry, idle time): never during a prerender, only for a real request.
  await connection();
  const token = (await cookies()).get(COOKIE.session)?.value;
  return token ? validateSession(token) : null;
});

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getAdmin();
  if (!user) redirect("/admin/login");
  return user;
}

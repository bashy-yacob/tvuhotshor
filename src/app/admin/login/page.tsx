import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAdmin } from "@/lib/auth/require-admin";
import { COOKIE } from "@/lib/auth/cookies";
import { readPendingToken } from "@/lib/auth/pending";
import { copy } from "@/lib/copy";
import { LoginFlow } from "./forms";

// Already signed in: the flow moves on to /admin itself (after showing new backup codes, if any).
async function LoginStep() {
  await connection(); // reads the clock for the pending step's expiry
  if (await getAdmin()) return <LoginFlow step="signedIn" />;
  const pending = readPendingToken((await cookies()).get(COOKIE.pending)?.value);
  return <LoginFlow step={pending ? "code" : "password"} />;
}

/** spec 6.1: email and password, then the code. No "forgot password" here. */
export default function LoginPage() {
  return (
    <main id="content" className="flex flex-1 items-start justify-center px-4 py-12 sm:py-20">
      <div className="w-full max-w-110 border border-line bg-paper p-6 sm:p-9">
        <p className="m-0 font-title text-logo-mobile text-accent">{copy.site.name}</p>
        <Suspense fallback={null}>
          <LoginStep />
        </Suspense>
      </div>
    </main>
  );
}

import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAdmin } from "@/lib/auth/require-admin";
import { COOKIE } from "@/lib/auth/cookies";
import { readPendingToken } from "@/lib/auth/pending";
import { resendWaitMs } from "@/lib/auth/second-factor";
import { copy } from "@/lib/copy";
import { LoginFlow } from "./forms";

// Already signed in: the flow moves on to /admin itself (after showing new backup codes, if any).
async function LoginStep({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  await connection(); // reads the clock for the pending step's expiry
  if (await getAdmin()) return <LoginFlow step="signedIn" />;
  const pending = readPendingToken((await cookies()).get(COOKIE.pending)?.value);
  if (!pending) return <LoginFlow step="password" />;
  // The email with the code could not be sent: say so on the code screen.
  const sendFailed = (await searchParams).sent === "0";
  return (
    <LoginFlow
      step="code"
      notice={sendFailed ? copy.auth.codeSendFailed : undefined}
      resendWaitMs={await resendWaitMs(pending)}
    />
  );
}

/** spec 6.1: email and password, then the code. No "forgot password" here. */
export default function LoginPage(props: PageProps<"/admin/login">) {
  return (
    <main id="content" className="flex flex-1 items-start justify-center px-4 py-12 sm:py-20">
      <div className="w-full max-w-110 border border-line bg-paper p-6 sm:p-9">
        <p className="m-0 font-title text-logo-mobile text-accent">{copy.site.name}</p>
        <Suspense fallback={null}>
          <LoginStep searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

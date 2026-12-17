"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  cancelLoginAction,
  loginAction,
  resendCodeAction,
  verifyBackupCodeAction,
  verifyCodeAction,
  type FormState,
} from "@/actions/auth";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { OtpInput } from "@/components/ui/OtpInput";
import { copy } from "@/lib/copy";

const t = copy.auth;
const title = "mt-4 mb-1 font-heading text-panel-title font-bold leading-tight";
const linkButton = "min-h-touch cursor-pointer bg-transparent p-0 font-semibold text-accent underline-offset-4 hover:underline";

function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <h1 className={title}>{t.title}</h1>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label={t.email} htmlFor="email">
        <TextInput id="email" name="email" type="email" dir="ltr" autoComplete="username" required autoFocus />
      </Field>
      <Field label={t.password} htmlFor="password">
        <TextInput id="password" name="password" type="password" dir="ltr" autoComplete="current-password" required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {t.submit}
      </Button>
    </form>
  );
}

function RememberBox() {
  return (
    <label className="flex min-h-touch cursor-pointer items-center gap-3">
      <input type="checkbox" name="remember" className="size-5 accent-accent" />
      {t.rememberDevice}
    </label>
  );
}

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className={title}>{t.backupCodesTitle}</h1>
      <p className="m-0">{t.backupCodesIntro}</p>
      <ol dir="ltr" className="m-0 grid grid-cols-2 gap-x-6 gap-y-2 border border-line p-4 font-mono text-base">
        {codes.map((code) => (
          <li key={code} className="ms-6">{code}</li>
        ))}
      </ol>
      <ButtonLink href="/admin" className="w-full">
        {t.backupCodesDone}
      </ButtonLink>
    </div>
  );
}

/**
 * "שליחת קוד חדש" (spec 6.1). Until the minute is up, the countdown stands in its place.
 * The server decides (waitMs); the browser only counts down. The server checks again on click.
 */
function ResendCode({ waitMs, action, pending }: { waitMs: number; action: () => void; pending: boolean }) {
  const [remaining, setRemaining] = useState(waitMs);

  useEffect(() => {
    const end = Date.now() + waitMs;
    const id = setInterval(() => {
      const left = Math.max(0, end - Date.now());
      setRemaining(left);
      if (left === 0) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [waitMs]);

  if (remaining > 0) {
    return <p className="m-0 flex min-h-touch items-center text-muted">{t.resendWait(Math.ceil(remaining / 1000))}</p>;
  }
  return (
    <form action={action}>
      <button type="submit" disabled={pending} className={linkButton}>
        {t.resendCode}
      </button>
    </form>
  );
}

export type LoginStepName = "password" | "code" | "signedIn";

/**
 * The whole login flow in one client component, so its state survives the refresh that
 * follows a server action setting cookies: the backup codes stay on screen until "continue".
 */
type LoginFlowProps = { step: LoginStepName; notice?: string; resendWaitMs?: number };

export function LoginFlow({ step, notice, resendWaitMs = 0 }: LoginFlowProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "backup">("email");
  const [emailState, emailAction, emailPending] = useActionState<FormState, FormData>(verifyCodeAction, {});
  const [backupState, backupAction, backupPending] = useActionState<FormState, FormData>(verifyBackupCodeAction, {});
  const [resendState, resendAction, resendPending] = useActionState<FormState>(resendCodeAction, {});
  const codes = emailState.backupCodes ?? backupState.backupCodes;

  useEffect(() => {
    if (step === "signedIn" && !codes) router.replace("/admin");
  }, [step, codes, router]);

  if (codes) return <BackupCodes codes={codes} />;
  if (step === "signedIn") return null;
  if (step === "password") return <PasswordForm />;
  const state = mode === "email" ? emailState : backupState;
  // The newest answer wins: after a new code is sent, the old "wrong code" message goes away.
  const resentLast = !!resendState.at && resendState.at > (emailState.at ?? 0);
  const error =
    mode === "backup"
      ? state.error
      : resentLast
        ? resendState.error
        : (emailState.error ?? (resendState.at ? undefined : notice));

  return (
    <div className="flex flex-col gap-5">
      {mode === "email" ? (
        <form action={emailAction} className="flex flex-col gap-5">
          <h1 className={title}>{t.codeTitle}</h1>
          <p id="code-hint" className="m-0">{t.codeHint}</p>
          {error && <Notice tone="error" id="code-error">{error}</Notice>}
          <OtpInput
            key={resendState.at ?? 0}
            name="code"
            digitLabel={t.codeDigit}
            invalid={!!error}
            describedBy={error ? "code-error" : "code-hint"}
            autoFocus
          />
          <RememberBox />
          <Button type="submit" disabled={emailPending} className="w-full">
            {t.codeSubmit}
          </Button>
        </form>
      ) : (
        <form action={backupAction} className="flex flex-col gap-5">
          <h1 className={title}>{t.backupCodeLabel}</h1>
          {state.error && <Notice tone="error">{state.error}</Notice>}
          <Field label={t.backupCodeLabel} htmlFor="backup">
            <TextInput id="backup" name="code" dir="ltr" autoComplete="off" spellCheck={false} required autoFocus />
          </Field>
          <RememberBox />
          <Button type="submit" disabled={backupPending} className="w-full">
            {t.codeSubmit}
          </Button>
        </form>
      )}
      {mode === "email" && (
        <ResendCode
          key={resendState.at ?? 0}
          waitMs={resendState.resendWaitMs ?? resendWaitMs}
          action={resendAction}
          pending={resendPending}
        />
      )}
      <div className="flex flex-wrap justify-between gap-x-6">
        <button type="button" className={linkButton} onClick={() => setMode(mode === "email" ? "backup" : "email")}>
          {mode === "email" ? t.useBackupCode : t.useEmailCode}
        </button>
        <form action={cancelLoginAction}>
          <button type="submit" className={linkButton}>
            {t.backToPassword}
          </button>
        </form>
      </div>
    </div>
  );
}

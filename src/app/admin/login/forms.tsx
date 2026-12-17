"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  cancelLoginAction,
  loginAction,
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

export type LoginStepName = "password" | "code" | "signedIn";

/**
 * The whole login flow in one client component, so its state survives the refresh that
 * follows a server action setting cookies: the backup codes stay on screen until "continue".
 */
export function LoginFlow({ step, notice }: { step: LoginStepName; notice?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "backup">("email");
  const [emailState, emailAction, emailPending] = useActionState<FormState, FormData>(verifyCodeAction, {});
  const [backupState, backupAction, backupPending] = useActionState<FormState, FormData>(verifyBackupCodeAction, {});
  const codes = emailState.backupCodes ?? backupState.backupCodes;

  useEffect(() => {
    if (step === "signedIn" && !codes) router.replace("/admin");
  }, [step, codes, router]);

  if (codes) return <BackupCodes codes={codes} />;
  if (step === "signedIn") return null;
  if (step === "password") return <PasswordForm />;
  const state = mode === "email" ? emailState : backupState;
  // Until a code is tried, show the message from the password step (the email failed).
  const error = state.error ?? (mode === "email" ? notice : undefined);

  return (
    <div className="flex flex-col gap-5">
      {mode === "email" ? (
        <form action={emailAction} className="flex flex-col gap-5">
          <h1 className={title}>{t.codeTitle}</h1>
          <p id="code-hint" className="m-0">{t.codeHint}</p>
          {error && <Notice tone="error" id="code-error">{error}</Notice>}
          <OtpInput
            name="code"
            digitLabel={t.codeDigit}
            invalid={!!state.error}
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

"use client";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { cancelEmailChange, changePassword, confirmEmailChange, requestEmailChange, saveName, type EmailChangeResult } from "@/actions/account";
import { Button } from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { Toast } from "@/components/ui/Toast";
import type { FormResult } from "@/lib/admin/form-result";
import { copy } from "@/lib/copy";
import { useFocusFirstError } from "./form-hooks";

const a = copy.account;

/** Submits without React's automatic form reset, so typed values stay after an error (spec 9). */
function submitWith(action: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
}

/** A labelled input. `form` prefixes the id, since two forms here have a "currentPassword". */
function input(form: string, name: string, label: string, errors: Record<string, string> | undefined, props: React.ComponentProps<typeof TextInput> = {}) {
  const err = errors?.[name];
  const id = `${form}-${name}`;
  return (
    <Field label={label} htmlFor={id} error={err}>
      <TextInput id={id} name={name} aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-error` : undefined} {...props} />
    </Field>
  );
}

/** spec 6.12 "חשבון": the name, the email (changes only after a code to the new address), the password. */
export function AccountSettings({ name, email, pendingEmail }: { name: string; email: string; pendingEmail: string | null }) {
  return (
    <Panel title={copy.settings.groups.account} id="account" className="max-w-215">
      <div className="flex flex-col gap-8">
        <NameForm name={name} />
        <EmailForm email={email} initialPending={pendingEmail} />
        <PasswordForm />
      </div>
    </Panel>
  );
}

function NameForm({ name }: { name: string }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormResult, FormData>(saveName, {});
  useFocusFirstError(ref, state.at, !!state.fieldErrors);
  return (
    <form ref={ref} noValidate onSubmit={submitWith(action)} className="flex flex-wrap items-end gap-4">
      <div className="min-w-60 flex-1">{input("account", "name", a.name, state.fieldErrors, { defaultValue: name, autoComplete: "name" })}</div>
      <Button type="submit" variant="secondary" disabled={pending}>
        {a.saveName}
      </Button>
      <Toast message={copy.admin.form.saved} signal={state.ok ? state.at : undefined} />
    </form>
  );
}

function EmailForm({ email, initialPending }: { email: string; initialPending: string | null }) {
  const requestRef = useRef<HTMLFormElement>(null);
  const codeRef = useRef<HTMLFormElement>(null);
  const [requestState, requestAction, requesting] = useActionState<EmailChangeResult, FormData>(requestEmailChange, {});
  const [codeState, codeAction, confirming] = useActionState<EmailChangeResult, FormData>(confirmEmailChange, {});
  const [cancelled, setCancelled] = useState<number>(0);

  // The step shown: the code form while a change is waiting (after a request, or after a reload).
  const latest = (codeState.at ?? 0) > (requestState.at ?? 0) ? codeState : requestState;
  let waitingFor: string | null;
  if (cancelled > (latest.at ?? 0)) waitingFor = null;
  else if (latest.at === undefined) waitingFor = initialPending;
  else if (latest.ok) waitingFor = null;
  else waitingFor = latest.pendingEmail ?? null;

  useFocusFirstError(requestRef, requestState.at, !!requestState.fieldErrors);
  useFocusFirstError(codeRef, codeState.at, !!codeState.fieldErrors);

  return (
    <div className="flex flex-col gap-4">
      <h3 className="m-0 font-heading text-panel-title">{a.changeEmail}</h3>
      <p className="m-0">
        {a.email}: <span dir="ltr">{email}</span>
      </p>

      {waitingFor ? (
        <form ref={codeRef} noValidate onSubmit={submitWith(codeAction)} className="flex flex-col gap-4">
          <Notice>{a.codeSent(waitingFor)}</Notice>
          {codeState.error && <Notice tone="error">{codeState.error}</Notice>}
          <div className="max-w-60">
            {input("email-code", "code", a.codeLabel, codeState.fieldErrors, { inputMode: "numeric", autoComplete: "one-time-code", dir: "ltr", maxLength: 6 })}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={confirming}>
              {a.confirmEmail}
            </Button>
            <Button
              variant="secondary"
              disabled={confirming}
              onClick={async () => {
                await cancelEmailChange();
                setCancelled(Date.now());
              }}
            >
              {a.cancelEmail}
            </Button>
          </div>
        </form>
      ) : (
        <form ref={requestRef} noValidate onSubmit={submitWith(requestAction)} className="flex flex-col gap-4">
          <p className="m-0 text-muted">{a.emailHint}</p>
          {requestState.error && <Notice tone="error">{requestState.error}</Notice>}
          <div className="grid gap-4 md:grid-cols-2">
            {input("email", "newEmail", a.newEmail, requestState.fieldErrors, { type: "email", dir: "ltr", autoComplete: "email" })}
            {input("email", "currentPassword", a.currentPassword, requestState.fieldErrors, { type: "password", autoComplete: "current-password" })}
          </div>
          <div>
            <Button type="submit" variant="secondary" disabled={requesting}>
              {a.sendCode}
            </Button>
          </div>
        </form>
      )}
      <Toast message={a.emailChanged} signal={codeState.ok ? codeState.at : undefined} />
    </div>
  );
}

function PasswordForm() {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormResult, FormData>(changePassword, {});
  useFocusFirstError(ref, state.at, !!state.fieldErrors);
  // After a successful change the fields are emptied.
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state.ok, state.at]);

  return (
    <form ref={ref} noValidate onSubmit={submitWith(action)} className="flex flex-col gap-4">
      <h3 className="m-0 font-heading text-panel-title">{a.changePassword}</h3>
      <p className="m-0 text-muted">{a.passwordHint}</p>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <div className="grid gap-4 md:grid-cols-3">
        {input("password", "currentPassword", a.currentPassword, state.fieldErrors, { type: "password", autoComplete: "current-password" })}
        {input("password", "newPassword", a.newPassword, state.fieldErrors, { type: "password", autoComplete: "new-password", minLength: 10 })}
        {input("password", "confirmPassword", a.confirmPassword, state.fieldErrors, { type: "password", autoComplete: "new-password" })}
      </div>
      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {a.changePassword}
        </Button>
      </div>
      <Toast message={a.passwordChanged} signal={state.ok ? state.at : undefined} />
    </form>
  );
}

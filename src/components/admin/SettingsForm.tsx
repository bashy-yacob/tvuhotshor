"use client";
import { startTransition, useActionState, useRef, useState, type ReactNode } from "react";
import { saveSettings } from "@/actions/settings";
import { Field, TextInput } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Panel } from "@/components/ui/Panel";
import { SaveBar } from "@/components/ui/SaveBar";
import { Switch } from "@/components/ui/Switch";
import { Toast } from "@/components/ui/Toast";
import type { FormResult } from "@/lib/admin/form-result";
import { copy } from "@/lib/copy";
import type { MediaItem } from "@/lib/media";
import { STORE_RANGES } from "@/lib/validation/settings";
import { useFocusFirstError, useLeaveGuard } from "./form-hooks";
import { MediaPicker } from "./MediaPicker";

/** The values as they are shown in the form (phones formatted, lists joined). */
export type SettingsFormValues = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  foundedYear: string;
  allBooksImage: MediaItem | null;
  notifyOrders: string;
  notifyQuestions: string;
  notifyContact: string;
  rabbiEmail: string;
  rabbiDirectQuestions: boolean;
  articleSenders: string;
  articleAutoPublish: boolean;
  lowStockThreshold: number;
  pdfMaxDownloads: number;
  pdfValidDays: number;
  a11yCoordinatorName: string;
  a11yPhone: string;
  a11yEmail: string;
};

const s = copy.settings;
const f = s.fields;

/** spec 6.12, every group except "חשבון" (AccountSettings). One save for all of them. */
export function SettingsForm({ initial }: { initial: SettingsFormValues }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<FormResult, FormData>(saveSettings, {});
  const [dirty, setDirty] = useState(false);
  const [image, setImage] = useState<MediaItem | null>(initial.allBooksImage);
  const [savedAt, setSavedAt] = useState<number>();
  const [lastAt, setLastAt] = useState<number>();
  const errors = state.fieldErrors ?? {};
  const hasErrors = Object.keys(errors).length > 0;

  // A new successful result: the form is clean and "נשמר" shows (adjusting state during render, not in an effect).
  if (state.at !== lastAt) {
    setLastAt(state.at);
    if (state.ok) {
      setDirty(false);
      setSavedAt(state.at);
    }
  }

  useLeaveGuard(dirty);
  useFocusFirstError(formRef, state.at, hasErrors);

  // Text fields: label, error and the aria links in one place.
  const text = (name: keyof SettingsFormValues, label: string, props: { hint?: ReactNode; type?: string; dir?: "ltr"; inputMode?: "tel" | "email" | "numeric"; className?: string } = {}) => {
    const err = errors[name];
    const described = err ? `${name}-error` : props.hint ? `${name}-hint` : undefined;
    return (
      <Field label={label} htmlFor={name} error={err} hint={props.hint} className={props.className}>
        <TextInput
          id={name}
          name={name}
          type={props.type}
          dir={props.dir}
          inputMode={props.inputMode}
          defaultValue={String(initial[name] ?? "")}
          aria-invalid={err ? true : undefined}
          aria-describedby={described}
        />
      </Field>
    );
  };
  const listHint = s.hints.emailList;

  return (
    <form
      ref={formRef}
      noValidate
      onInput={() => setDirty(true)}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="flex max-w-215 flex-col gap-6"
    >
      {hasErrors && <Notice tone="error">{copy.admin.form.saveError}</Notice>}
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <Panel title={s.groups.contact} id="contact">
        <div className="grid gap-4 md:grid-cols-2">
          {text("phone", f.phone, { type: "tel", dir: "ltr", inputMode: "tel" })}
          {text("whatsapp", f.whatsapp, { type: "tel", dir: "ltr", inputMode: "tel" })}
          {text("email", f.email, { type: "email", dir: "ltr", inputMode: "email" })}
          {text("hours", f.hours)}
          {text("address", f.address, { className: "md:col-span-2" })}
        </div>
      </Panel>

      <Panel title={s.groups.institute} id="institute">
        <div className="flex flex-col gap-5">
          {text("foundedYear", f.foundedYear, { hint: s.hints.foundedYear, className: "max-w-80" })}
          <MediaPicker
            name="allBooksImageId"
            label={f.allBooksImage}
            value={image}
            error={errors.allBooksImageId}
            onChange={(item) => {
              setImage(item);
              setDirty(true);
            }}
          />
        </div>
      </Panel>

      <Panel title={s.groups.notify} id="notify">
        <div className="flex flex-col gap-4">
          {text("notifyOrders", f.notifyOrders, { hint: listHint, dir: "ltr", inputMode: "email" })}
          {text("notifyQuestions", f.notifyQuestions, { hint: listHint, dir: "ltr", inputMode: "email" })}
          {text("notifyContact", f.notifyContact, { hint: listHint, dir: "ltr", inputMode: "email" })}
        </div>
      </Panel>

      <Panel title={s.groups.rabbi} id="rabbi">
        <div className="flex flex-col gap-4">
          {text("rabbiEmail", f.rabbiEmail, { type: "email", dir: "ltr", inputMode: "email" })}
          <Switch id="rabbiDirectQuestions" name="rabbiDirectQuestions" label={f.rabbiDirectQuestions} defaultChecked={initial.rabbiDirectQuestions} />
        </div>
      </Panel>

      <Panel title={s.groups.articles} id="articles">
        <div className="flex flex-col gap-4">
          {text("articleSenders", f.articleSenders, { hint: listHint, dir: "ltr", inputMode: "email" })}
          <Switch id="articleAutoPublish" name="articleAutoPublish" label={f.articleAutoPublish} defaultChecked={initial.articleAutoPublish} />
        </div>
      </Panel>

      <Panel title={s.groups.store} id="store">
        <div className="grid gap-4 sm:grid-cols-3">
          {text("lowStockThreshold", f.lowStockThreshold, { inputMode: "numeric", hint: rangeHint("lowStockThreshold") })}
          {text("pdfMaxDownloads", f.pdfMaxDownloads, { inputMode: "numeric", hint: rangeHint("pdfMaxDownloads") })}
          {text("pdfValidDays", f.pdfValidDays, { inputMode: "numeric", hint: rangeHint("pdfValidDays") })}
        </div>
      </Panel>

      <Panel title={s.groups.a11y} id="a11y">
        <div className="grid gap-4 md:grid-cols-2">
          {text("a11yCoordinatorName", f.a11yName, { className: "md:col-span-2" })}
          {text("a11yPhone", f.a11yPhone, { type: "tel", dir: "ltr", inputMode: "tel" })}
          {text("a11yEmail", f.a11yEmail, { type: "email", dir: "ltr", inputMode: "email" })}
        </div>
      </Panel>

      <SaveBar
        dirty={dirty}
        pending={pending}
        onReset={() => {
          formRef.current?.reset();
          setImage(initial.allBooksImage);
          setDirty(false);
        }}
      />
      <Toast message={copy.admin.form.saved} signal={savedAt} />
    </form>
  );
}

function rangeHint(key: keyof typeof STORE_RANGES): string {
  const r = STORE_RANGES[key];
  return `${r.min}–${r.max}`;
}

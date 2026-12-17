import { cookies } from "next/headers";
import { Suspense } from "react";
import { AccountSettings } from "@/components/admin/AccountSettings";
import { AdminPage } from "@/components/admin/AdminPage";
import { SettingsForm, type SettingsFormValues } from "@/components/admin/SettingsForm";
import { COOKIE } from "@/lib/auth/cookies";
import { readEmailChangeToken } from "@/lib/auth/email-change";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/format";
import { getImage } from "@/lib/media";

async function Settings() {
  const user = await requireAdmin();
  const row = await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  const allBooksImage = row.allBooksImageId ? await getImage(row.allBooksImageId) : null;
  const phone = (v: string | null) => (v ? formatPhone(v) : "");

  const initial: SettingsFormValues = {
    phone: phone(row.phone),
    whatsapp: phone(row.whatsapp),
    email: row.email,
    address: row.address,
    hours: row.hours,
    foundedYear: row.foundedYear,
    allBooksImage,
    notifyOrders: row.notifyOrders.join(", "),
    notifyQuestions: row.notifyQuestions.join(", "),
    notifyContact: row.notifyContact.join(", "),
    rabbiEmail: row.rabbiEmail ?? "",
    rabbiDirectQuestions: row.rabbiDirectQuestions,
    articleSenders: row.articleSenders.join(", "),
    articleAutoPublish: row.articleAutoPublish,
    lowStockThreshold: row.lowStockThreshold,
    pdfMaxDownloads: row.pdfMaxDownloads,
    pdfValidDays: row.pdfValidDays,
    a11yCoordinatorName: row.a11yCoordinatorName ?? "",
    a11yPhone: phone(row.a11yPhone),
    a11yEmail: row.a11yEmail ?? "",
  };

  // An email change waiting for its code survives a reload (spec 6.12).
  const pending = readEmailChangeToken((await cookies()).get(COOKIE.emailChange)?.value);
  const pendingEmail = pending && pending.userId === user.id ? pending.newEmail : null;

  return (
    <div className="flex flex-col gap-10">
      <SettingsForm initial={initial} />
      <AccountSettings name={user.name} email={user.email} pendingEmail={pendingEmail} />
    </div>
  );
}

/** spec 6.12: contact details, institute, notifications, the rabbi, articles by email, store, accessibility, account. */
export default function SettingsPage() {
  return (
    <AdminPage title={copy.settings.title}>
      <Suspense fallback={null}>
        <Settings />
      </Suspense>
    </AdminPage>
  );
}

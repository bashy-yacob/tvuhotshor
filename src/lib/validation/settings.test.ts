import { describe, expect, it } from "vitest";
import { copy } from "@/lib/copy";
import { checkImageFile } from "./media";
import { passwordChangeSchema, settingsSchema } from "./settings";

const base = {
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  hours: "",
  foundedYear: "",
  allBooksImageId: "",
  notifyOrders: "",
  notifyQuestions: "",
  notifyContact: "",
  rabbiEmail: "",
  articleSenders: "",
  lowStockThreshold: "3",
  pdfMaxDownloads: "3",
  pdfValidDays: "30",
  a11yCoordinatorName: "",
  a11yPhone: "",
  a11yEmail: "",
};

const errorOf = (input: Record<string, string | undefined>, field: string) => {
  const r = settingsSchema.safeParse({ ...base, ...input });
  return r.success ? undefined : r.error.issues.find((i) => i.path[0] === field)?.message;
};

describe("settings (spec 6.12, 9)", () => {
  it("accepts the defaults, with switches off when not sent", () => {
    const r = settingsSchema.parse(base);
    expect(r.rabbiDirectQuestions).toBe(false);
    expect(r.articleAutoPublish).toBe(false);
    expect(r.lowStockThreshold).toBe(3);
    expect(r.allBooksImageId).toBeNull();
  });

  it("phones: trimmed, normalized to digits, spec 9 message when wrong", () => {
    expect(settingsSchema.parse({ ...base, phone: " 052-123 4567 " }).phone).toBe("0521234567");
    expect(settingsSchema.parse({ ...base, whatsapp: "+972 52 1234567" }).whatsapp).toBe("0521234567");
    expect(settingsSchema.parse({ ...base, phone: "02-5377101" }).phone).toBe("025377101");
    expect(errorOf({ phone: "12345" }, "phone")).toBe(copy.validation.phone);
    expect(errorOf({ phone: "abc" }, "phone")).toBe(copy.validation.phone);
  });

  it("email: lower case, spec 9 message when wrong", () => {
    expect(settingsSchema.parse({ ...base, email: " Office@Example.COM " }).email).toBe("office@example.com");
    expect(errorOf({ email: "office@" }, "email")).toBe(copy.validation.email);
  });

  it("email lists: comma separated, trimmed, duplicates removed, one bad address fails", () => {
    expect(settingsSchema.parse({ ...base, notifyOrders: "a@x.com, B@x.com,a@x.com" }).notifyOrders).toEqual(["a@x.com", "b@x.com"]);
    expect(settingsSchema.parse({ ...base, notifyOrders: "" }).notifyOrders).toEqual([]);
    expect(errorOf({ notifyOrders: "a@x.com, nope" }, "notifyOrders")).toBe(copy.validation.emailList(copy.settings.fields.notifyOrders));
  });

  it("store ranges ([ברירת מחדל]): stock 0-100, downloads 1-20, days 1-365", () => {
    const f = copy.settings.fields;
    expect(settingsSchema.parse({ ...base, lowStockThreshold: "0" }).lowStockThreshold).toBe(0);
    expect(errorOf({ lowStockThreshold: "101" }, "lowStockThreshold")).toBe(copy.validation.range(f.lowStockThreshold, 0, 100));
    expect(errorOf({ pdfMaxDownloads: "0" }, "pdfMaxDownloads")).toBe(copy.validation.range(f.pdfMaxDownloads, 1, 20));
    expect(errorOf({ pdfMaxDownloads: "21" }, "pdfMaxDownloads")).toBeDefined();
    expect(errorOf({ pdfValidDays: "366" }, "pdfValidDays")).toBe(copy.validation.range(f.pdfValidDays, 1, 365));
    expect(errorOf({ pdfValidDays: "2.5" }, "pdfValidDays")).toBeDefined();
    expect(errorOf({ pdfValidDays: "-1" }, "pdfValidDays")).toBeDefined();
  });

  it("switches: on when the checkbox is sent", () => {
    expect(settingsSchema.parse({ ...base, rabbiDirectQuestions: "on" }).rabbiDirectQuestions).toBe(true);
  });

  it("free text has a maximum", () => {
    expect(errorOf({ address: "א".repeat(201) }, "address")).toBe(copy.validation.tooLong(copy.settings.fields.address, 200));
  });
});

describe("password change (spec 6.12)", () => {
  it("needs 10 characters and a matching repeat", () => {
    const short = passwordChangeSchema.safeParse({ currentPassword: "x", newPassword: "123456789", confirmPassword: "123456789" });
    expect(short.success).toBe(false);
    const mismatch = passwordChangeSchema.safeParse({ currentPassword: "x", newPassword: "1234567890", confirmPassword: "1234567891" });
    expect(mismatch.success ? null : mismatch.error.issues[0]!.message).toBe(copy.account.mismatch);
    expect(passwordChangeSchema.safeParse({ currentPassword: "x", newPassword: "1234567890", confirmPassword: "1234567890" }).success).toBe(true);
  });
});

describe("image files (spec 2.4, 9)", () => {
  it("JPG, PNG or WEBP up to 8MB", () => {
    expect(checkImageFile({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(checkImageFile({ type: "image/gif", size: 1000 })).toBe(copy.validation.fileType(copy.media.imageTypes));
    expect(checkImageFile({ type: "image/png", size: 8 * 1024 * 1024 + 1 })).toBe(copy.validation.fileSize(8));
  });
});

// Media library rules (spec 2.4, 6.11) and the email-change token (6.12).
// The database part runs against the local test database (test/global-setup.ts).
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { createEmailChangeToken, emailChangeCodeMatches, readEmailChangeToken } from "@/lib/auth/email-change";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { InvalidImageError, mediaUsage, processImage } from "@/lib/media";

const created: string[] = [];
afterAll(async () => {
  await db.siteSettings.updateMany({ where: { allBooksImageId: { in: created } }, data: { allBooksImageId: null } });
  await db.media.deleteMany({ where: { id: { in: created } } });
});

describe("processImage", () => {
  it("scales a wide image to 2000px, keeps the format, drops the metadata", async () => {
    const input = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#7b1f2a" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: "test" } } })
      .toBuffer();
    const out = await processImage(new Uint8Array(input));
    expect(out).toMatchObject({ mime: "image/jpeg", ext: "jpg", width: 2000, height: 1000 });
    const meta = await sharp(out.data).metadata();
    expect(meta.exif).toBeUndefined();
  });

  it("does not enlarge a small image", async () => {
    const input = await sharp({ create: { width: 400, height: 300, channels: 4, background: "#ffffff" } }).png().toBuffer();
    const out = await processImage(new Uint8Array(input));
    expect(out).toMatchObject({ mime: "image/png", width: 400, height: 300 });
  });

  it("decides the type by the content: a renamed GIF or a text file is refused", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).gif().toBuffer();
    await expect(processImage(new Uint8Array(gif))).rejects.toBeInstanceOf(InvalidImageError);
    await expect(processImage(new TextEncoder().encode("not an image"))).rejects.toBeInstanceOf(InvalidImageError);
  });
});

describe("mediaUsage (6.11: delete is blocked, and the message says where)", () => {
  it("free image: no places; the 'all books' image: the settings", async () => {
    const media = await db.media.create({ data: { kind: "IMAGE", path: `test/${Date.now()}.jpg`, mimeType: "image/jpeg", sizeBytes: 1, alt: "בדיקה" } });
    created.push(media.id);
    expect(await mediaUsage(media.id)).toEqual([]);

    await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, allBooksImageId: media.id }, update: { allBooksImageId: media.id } });
    expect(await mediaUsage(media.id)).toEqual([copy.media.usage.settingsAllBooks]);
    // The foreign key also refuses the delete, even without the check.
    await expect(db.media.delete({ where: { id: media.id } })).rejects.toThrow();
    await db.siteSettings.update({ where: { id: 1 }, data: { allBooksImageId: null } });
  });
});

describe("email-change token (6.12)", () => {
  it("holds the new address; only the right code matches; forged or expired is refused", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    const token = createEmailChangeToken("user1", "new@example.com", "123456", now);
    const pending = readEmailChangeToken(token, now);
    expect(pending).toMatchObject({ userId: "user1", newEmail: "new@example.com" });
    expect(emailChangeCodeMatches(pending!, "123456")).toBe(true);
    expect(emailChangeCodeMatches(pending!, "654321")).toBe(false);

    const forged = token.replace("user1", "user2");
    expect(readEmailChangeToken(forged, now)).toBeNull();
    expect(readEmailChangeToken(token, new Date(now.getTime() + 10 * 60_000 + 1))).toBeNull();
  });
});

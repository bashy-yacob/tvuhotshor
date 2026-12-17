// Login rules from spec 6.1, against the local test database (see test/global-setup.ts).
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { audit, changedFields } from "@/lib/audit";
import { db } from "@/lib/db";
import { checkLimit, hitLimit } from "@/lib/rate-limit";
import { AUTH } from "./config";
import { isLocked, recordAccountFailure, resetAccountFailures } from "./lockout";
import { hashPassword, verifyPassword } from "./password";
import { createPendingToken, readPendingToken } from "./pending";
import {
  generateBackupCodes,
  issueEmailCode,
  needsBackupCodes,
  redeemBackupCode,
  reissueEmailCode,
  resendWaitMs,
  verifyEmailCode,
} from "./second-factor";
import { createSession, validateSession } from "./session";
import { createTrustedDevice, isTrustedDevice, revokeAllTrustedDevices } from "./trusted-device";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const created: string[] = [];
let userId = "";

async function newUser(): Promise<string> {
  const user = await db.user.create({
    data: {
      email: `test-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
      name: "test",
      passwordHash: "x",
    },
  });
  created.push(user.id);
  return user.id;
}

beforeEach(async () => {
  userId = await newUser();
});

afterAll(async () => {
  await db.auditLog.deleteMany({ where: { entityId: { in: created } } });
  await db.user.deleteMany({ where: { id: { in: created } } });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "test:" } } });
  await db.rateLimit.deleteMany({ where: { key: { in: created.map((id) => `code-send:${id}`) } } });
  await db.$disconnect();
});

describe("password", () => {
  it("accepts the right password and refuses a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
  it("refuses when there is no user, after doing the same work", async () => {
    expect(await verifyPassword("anything", null)).toBe(false);
  });
});

describe("limit per computer (IP)", () => {
  it("blocks after 5 failures for 15 minutes, and another IP still works", async () => {
    const key = `test:login:${Math.random()}`;
    const other = `test:login:${Math.random()}`;
    const t0 = new Date("2026-12-17T10:00:00Z");
    for (let i = 1; i <= 4; i++) {
      expect((await hitLimit(key, AUTH.ip, new Date(t0.getTime() + i * MIN))).blocked).toBe(false);
    }
    const fifth = await hitLimit(key, AUTH.ip, new Date(t0.getTime() + 5 * MIN));
    expect(fifth).toEqual({ blocked: true, retryAfterMs: 15 * MIN });
    expect((await checkLimit(key, AUTH.ip, new Date(t0.getTime() + 19 * MIN))).blocked).toBe(true);
    expect((await checkLimit(other, AUTH.ip, new Date(t0.getTime() + 6 * MIN))).blocked).toBe(false);
    expect((await checkLimit(key, AUTH.ip, new Date(t0.getTime() + 20 * MIN))).blocked).toBe(false);
    // After the block, counting starts again from one.
    expect((await hitLimit(key, AUTH.ip, new Date(t0.getTime() + 21 * MIN))).blocked).toBe(false);
  });
  it("forgets failures older than the 15-minute window", async () => {
    const key = `test:login:${Math.random()}`;
    const t0 = Date.parse("2026-12-17T10:00:00Z");
    for (let i = 0; i < 4; i++) await hitLimit(key, AUTH.ip, new Date(t0 + i * MIN));
    expect((await hitLimit(key, AUTH.ip, new Date(t0 + 16 * MIN))).blocked).toBe(false);
  });
});

describe("account lock", () => {
  it("locks for an hour on the 20th failure, once, and a successful login resets it", async () => {
    const now = new Date();
    for (let i = 1; i < 20; i++) expect(await recordAccountFailure(userId, now)).toBe(false);
    expect(await recordAccountFailure(userId, now)).toBe(true);
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(isLocked(user, now)).toBe(true);
    expect(isLocked(user, new Date(now.getTime() + HOUR + 1))).toBe(false);
    expect(user.failedAttempts).toBe(0);
    await resetAccountFailures(userId);
    expect(isLocked(await db.user.findUniqueOrThrow({ where: { id: userId } }), now)).toBe(false);
  });
});

describe("email code", () => {
  it("works once", async () => {
    const code = await issueEmailCode(userId);
    expect(await verifyEmailCode(userId, code)).toBe("ok");
    expect(await verifyEmailCode(userId, code)).toBe("wrong");
  });
  it("expires after 10 minutes", async () => {
    const t0 = new Date();
    const code = await issueEmailCode(userId, t0);
    expect(await verifyEmailCode(userId, code, new Date(t0.getTime() + 10 * MIN + 1))).toBe("wrong");
  });
  it("is cleared after 5 wrong codes, even the right one stops working", async () => {
    const code = await issueEmailCode(userId);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 1; i < 5; i++) expect(await verifyEmailCode(userId, wrong)).toBe("wrong");
    expect(await verifyEmailCode(userId, wrong)).toBe("exhausted");
    expect(await verifyEmailCode(userId, code)).toBe("wrong");
  });
});

describe("new code (שליחת קוד חדש)", () => {
  it("is refused before a minute has passed, checked on the server", async () => {
    const t0 = new Date();
    await issueEmailCode(userId, t0);
    expect(await resendWaitMs(userId, new Date(t0.getTime() + 20_000))).toBe(40_000);
    const early = await reissueEmailCode(userId, new Date(t0.getTime() + 59_000));
    expect(early).toEqual({ ok: false, reason: "wait", waitMs: 1_000 });
    expect((await reissueEmailCode(userId, new Date(t0.getTime() + 60_000))).ok).toBe(true);
  });
  it("cancels the old code", async () => {
    const t0 = new Date();
    const old = await issueEmailCode(userId, t0);
    const again = await reissueEmailCode(userId, new Date(t0.getTime() + 61_000));
    if (!again.ok) throw new Error("resend refused");
    const later = new Date(t0.getTime() + 62_000);
    if (old !== again.code) expect(await verifyEmailCode(userId, old, later)).toBe("wrong");
    expect(await verifyEmailCode(userId, again.code, later)).toBe("ok");
  });
  it("allows 5 codes per login, then sends back to the password screen", async () => {
    const t0 = Date.now();
    await issueEmailCode(userId, new Date(t0)); // code 1
    for (let i = 1; i <= 4; i++) {
      expect((await reissueEmailCode(userId, new Date(t0 + i * 61_000))).ok).toBe(true); // codes 2-5
    }
    expect(await reissueEmailCode(userId, new Date(t0 + 5 * 61_000))).toEqual({ ok: false, reason: "exhausted" });
    // The pending code is cleared too.
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).emailCodeHash).toBeNull();
    // A new login starts the count again.
    await issueEmailCode(userId, new Date(t0 + 6 * 61_000));
    expect((await reissueEmailCode(userId, new Date(t0 + 7 * 61_000))).ok).toBe(true);
  });
  it("is not a failed attempt, and does not reset the wrong-code count", async () => {
    const t0 = Date.now();
    const code = await issueEmailCode(userId, new Date(t0));
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 3; i++) await verifyEmailCode(userId, wrong, new Date(t0 + 1000));
    await reissueEmailCode(userId, new Date(t0 + 61_000));
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.failedAttempts).toBe(0);
    expect(user.emailCodeAttempts).toBe(3);
  });
});

describe("backup codes", () => {
  it("are created on first activation, 10 of them, each working once", async () => {
    expect(await needsBackupCodes(userId)).toBe(true);
    const codes = await generateBackupCodes(userId);
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    expect(await needsBackupCodes(userId)).toBe(false);
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.recoveryCodes.some((h) => codes.includes(h))).toBe(false); // only hashes are stored
    const first = codes[0] ?? "";
    expect(await redeemBackupCode(userId, first.toLowerCase().replace("-", " "))).toBe("ok");
    expect(await redeemBackupCode(userId, first)).toBe("wrong");
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).recoveryCodes).toHaveLength(9);
  });
});

describe("session", () => {
  it("is valid, ends after 12 idle hours, and is removed", async () => {
    const t0 = new Date();
    const token = await createSession(userId, t0);
    expect((await validateSession(token, new Date(t0.getTime() + 11 * HOUR)))?.id).toBe(userId);
    // That visit counted as activity, so 12 hours from it is the limit.
    expect(await validateSession(token, new Date(t0.getTime() + 22 * HOUR))).not.toBeNull();
    expect(await validateSession(token, new Date(t0.getTime() + 34 * HOUR + 1))).toBeNull();
    expect(await db.session.count({ where: { userId } })).toBe(0);
  });
  it("ends after 7 days even with activity", async () => {
    const t0 = new Date();
    const token = await createSession(userId, t0);
    // A visit every 11 hours keeps it alive, until the 7 days are up.
    for (let h = 11; h < 7 * 24; h += 11) {
      expect(await validateSession(token, new Date(t0.getTime() + h * HOUR))).not.toBeNull();
    }
    expect(await validateSession(token, new Date(t0.getTime() + 7 * DAY))).toBeNull();
  });
  it("refuses an unknown token", async () => {
    expect(await validateSession("not-a-token")).toBeNull();
  });
});

describe("remembered computer", () => {
  it("lasts 30 days, belongs to one user, and can be revoked", async () => {
    const t0 = new Date();
    const token = await createTrustedDevice(userId, t0);
    expect(await isTrustedDevice(userId, token, new Date(t0.getTime() + 29 * DAY))).toBe(true);
    expect(await isTrustedDevice(userId, token, new Date(t0.getTime() + 30 * DAY + 1))).toBe(false);
    expect(await isTrustedDevice(await newUser(), token, t0)).toBe(false);
    expect(await revokeAllTrustedDevices(userId)).toBe(1);
    expect(await isTrustedDevice(userId, token, t0)).toBe(false);
  });
});

describe("pending step", () => {
  it("reads back the user, and refuses a forged or expired value", () => {
    const t0 = new Date();
    const token = createPendingToken("user-1", t0);
    expect(readPendingToken(token, t0)).toBe("user-1");
    expect(readPendingToken(token.replace("user-1", "user-2"), t0)).toBeNull();
    expect(readPendingToken(`${token}x`, t0)).toBeNull();
    expect(readPendingToken(token, new Date(t0.getTime() + 10 * MIN + 1))).toBeNull();
    expect(readPendingToken(undefined, t0)).toBeNull();
  });
});

describe("audit log", () => {
  it("keeps only changed fields", () => {
    expect(changedFields({ price: 6800, title: "א" }, { price: 7200, title: "א" })).toEqual({
      before: { price: 6800 },
      after: { price: 7200 },
    });
  });
  it("never stores passwords, codes or the text of a question", async () => {
    await audit({
      userId,
      action: "update",
      entity: "Question",
      entityId: userId,
      before: { status: "NEW", body: "שאלה", passwordHash: "a", emailCodeHash: "b" },
      after: { status: "HANDLED", body: "שאלה אחרת", passwordHash: "c", emailCodeHash: "d" },
    });
    const row = await db.auditLog.findFirstOrThrow({ where: { entityId: userId } });
    expect(row.before).toEqual({ status: "NEW" });
    expect(row.after).toEqual({ status: "HANDLED" });
  });
});

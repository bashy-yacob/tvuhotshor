// Audit log (spec 6.13): who, when, what, on what, and the fields that changed (before and after).
// Never written: passwords, codes, tokens, or the text of questions.
import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export const AUDIT_ACTIONS = [
  "create",
  "update",
  "delete",
  "status",
  "login",
  "login_failed",
  "logout",
  "lockout",
  "password_change",
  "password_reset",
  "2fa_reset",
  "backup_codes",
  "devices_revoked",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

type Values = Record<string, unknown>;

export type AuditEntry = {
  userId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  before?: Values | null;
  after?: Values | null;
  ipHash?: string | null;
};

const SENSITIVE = /password|hash|code|token|secret/i;
// spec 6.13: the content of questions is not logged.
const OMIT_BY_ENTITY: Record<string, readonly string[]> = { Question: ["body"] };

function clean(entity: string, values: Values | null | undefined): Values | undefined {
  if (!values) return undefined;
  const omit = OMIT_BY_ENTITY[entity] ?? [];
  const out: Values = {};
  for (const [key, value] of Object.entries(values)) {
    if (SENSITIVE.test(key) || omit.includes(key) || key === "updatedAt") continue;
    out[key] = value;
  }
  return out;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Keeps only the fields whose value changed, for an edit. */
export function changedFields(before: Values, after: Values): { before: Values; after: Values } {
  const b: Values = {};
  const a: Values = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!same(before[key], after[key])) {
      b[key] = before[key] ?? null;
      a[key] = after[key] ?? null;
    }
  }
  return { before: b, after: a };
}

const toJson = (v: Values | undefined) =>
  v && Object.keys(v).length > 0 ? (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonObject) : Prisma.DbNull;

/** Writes one row. Pass `tx` to write inside the same transaction as the change itself. */
export async function audit(entry: AuditEntry, tx: Prisma.TransactionClient = db): Promise<void> {
  let before = clean(entry.entity, entry.before);
  let after = clean(entry.entity, entry.after);
  if (before && after) ({ before, after } = changedFields(before, after));
  await tx.auditLog.create({
    data: {
      userId: entry.userId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      before: toJson(before),
      after: toJson(after),
      ipHash: entry.ipHash ?? null,
    },
  });
}

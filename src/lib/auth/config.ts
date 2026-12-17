// Login limits from spec 6.1. One place, so tests and code agree.
export const AUTH = {
  /** Per computer (IP): 5 failed attempts in 15 minutes block that IP for 15 minutes. */
  ip: { max: 5, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  /** Per account: 20 failed attempts in total lock the account for an hour. */
  account: { max: 20, lockMs: 60 * 60_000 },
  /** Session: valid 7 days, ends after 12 hours without activity. */
  session: { maxAgeMs: 7 * 24 * 60 * 60_000, idleMs: 12 * 60 * 60_000, touchEveryMs: 5 * 60_000 },
  /** Email code: 6 digits, valid 10 minutes, 5 wrong codes go back to the password screen. */
  code: { ttlMs: 10 * 60_000, maxAttempts: 5 },
  /** "שליחת קוד חדש": once a minute, up to 5 codes per login (the first one included). */
  codeSend: { everyMs: 60_000, maxPerLogin: 5 },
  /** The step between a correct password and the code. */
  pendingTtlMs: 10 * 60_000,
  /** "Remember this computer for 30 days". */
  trustedDeviceMs: 30 * 24 * 60 * 60_000,
  /** Settings > account (6.12): wrong current passwords or email-change codes, per account. */
  reauth: { max: 5, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  backupCodeCount: 10,
  bcryptCost: 12,
} as const;

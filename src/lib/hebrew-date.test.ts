import { HDate, months } from "@hebcal/core";
import { describe, expect, it } from "vitest";
import {
  formatDateAdmin,
  formatDateFull,
  formatDateShort,
  hebrewDate,
} from "./hebrew-date";

// Instants are written in UTC. Israel is UTC+2 in winter, UTC+3 in summer.
const utc = (iso: string) => new Date(`${iso}Z`);
// A @db.Date value as Prisma returns it: midnight UTC.
const day = (y: number, m: number, d: number, afterSunset = false) => ({
  date: new Date(Date.UTC(y, m - 1, d)),
  afterSunset,
});

describe("spec 2.1 examples", () => {
  it("full date", () => {
    expect(formatDateFull(day(2026, 12, 15))).toBe("ה׳ בטבת תשפ״ז · 15.12.2026");
  });
  it("short date for cards, current year", () => {
    expect(formatDateShort(day(2026, 12, 15), utc("2026-12-15T10:00:00"))).toBe("ה׳ טבת");
  });
  it("dashboard date with time (13:40 Israel = 11:40 UTC in winter)", () => {
    expect(formatDateAdmin(utc("2026-12-16T11:40:00"))).toBe("ו׳ בטבת תשפ״ז · 16.12.2026 13:40");
  });
});

describe("instant: the Hebrew date changes at sunset in Jerusalem", () => {
  // Sunset in Jerusalem on 15.12.2026 is 16:36 Israel time (14:36 UTC).
  it("before sunset stays on the same Hebrew day", () => {
    expect(formatDateAdmin(utc("2026-12-15T14:30:00"))).toBe("ה׳ בטבת תשפ״ז · 15.12.2026 16:30");
  });
  it("after sunset moves to the next Hebrew day, civil date unchanged", () => {
    expect(formatDateAdmin(utc("2026-12-15T14:40:00"))).toBe("ו׳ בטבת תשפ״ז · 15.12.2026 16:40");
  });
  it("after Israel midnight but before UTC midnight uses the Israel civil date", () => {
    // 22:30 UTC on the 15th is 00:30 on the 16th in Israel.
    expect(formatDateAdmin(utc("2026-12-15T22:30:00"))).toBe("ו׳ בטבת תשפ״ז · 16.12.2026 00:30");
  });
  it("summer time: before and after sunset (around 19:45 Israel in July)", () => {
    const before = hebrewDate(utc("2026-07-01T16:00:00")); // 19:00 Israel
    const after = hebrewDate(utc("2026-07-01T17:15:00")); // 20:15 Israel
    expect(before.isSameDate(new HDate(new Date(2026, 6, 1, 12)))).toBe(true);
    expect(after.abs()).toBe(before.abs() + 1);
  });
});

describe("year change (Rosh Hashana 5787 starts at sunset on 11.9.2026)", () => {
  it("instant before sunset on erev Rosh Hashana is still 5786", () => {
    expect(formatDateFull(utc("2026-09-11T09:00:00"))).toBe("כ״ט באלול תשפ״ו · 11.09.2026");
  });
  it("instant after sunset on erev Rosh Hashana is 1 Tishrei 5787", () => {
    expect(formatDateFull(utc("2026-09-11T17:00:00"))).toBe("א׳ בתשרי תשפ״ז · 11.09.2026");
  });
  it("calendar day with afterSunset moves into the new year", () => {
    expect(formatDateFull(day(2026, 9, 11, true))).toBe("א׳ בתשרי תשפ״ז · 11.09.2026");
    expect(formatDateFull(day(2026, 9, 11, false))).toBe("כ״ט באלול תשפ״ו · 11.09.2026");
  });
  it("short date shows the year only when it is not the current Hebrew year", () => {
    const erev = day(2026, 9, 11);
    // "now" before sunset: same year, no year shown.
    expect(formatDateShort(erev, utc("2026-09-11T09:00:00"))).toBe("כ״ט אלול");
    // "now" after sunset: the new year has begun, so the old year is shown.
    expect(formatDateShort(erev, utc("2026-09-11T17:00:00"))).toBe("כ״ט אלול תשפ״ו");
  });
});

describe("calendar day (shiur, article)", () => {
  it("afterSunset moves the Hebrew date one day forward", () => {
    expect(formatDateFull(day(2026, 12, 15, true))).toBe("ו׳ בטבת תשפ״ז · 15.12.2026");
  });
  it("leap year month names: Adar I and Adar II", () => {
    const adar1 = new HDate(15, months.ADAR_I, 5787).greg();
    const adar2 = new HDate(15, months.ADAR_II, 5787).greg();
    const asDay = (g: Date) => day(g.getFullYear(), g.getMonth() + 1, g.getDate());
    expect(formatDateFull(asDay(adar1))).toMatch(/^ט״ו באדר א׳ תשפ״ז · /);
    expect(formatDateFull(asDay(adar2))).toMatch(/^ט״ו באדר ב׳ תשפ״ז · /);
  });
});

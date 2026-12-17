// Hebrew dates (spec 2.1). Computed on the server with @hebcal/core, by Israel
// time (Asia/Jerusalem) and sunset in Jerusalem.
//
// Two kinds of input:
// - An instant (Date) for records saved with a time (order, question, message,
//   order event). The Hebrew date changes at sunset.
// - A CalendarDay for shiurim and articles (@db.Date, no time). afterSunset
//   moves the Hebrew date one day forward.
import { HDate, Locale, Location, Zmanim, gematriya } from "@hebcal/core";

const TIME_ZONE = "Asia/Jerusalem";
const JERUSALEM = Location.lookup("Jerusalem");
if (!JERUSALEM) throw new Error("hebcal: Jerusalem location not found.");

export type CalendarDay = { date: Date; afterSunset: boolean };
export type DateInput = Date | CalendarDay;

type Civil = { year: number; month: number; day: number; hour: number; minute: number };

const israelFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Wall-clock date and time in Israel for an instant. */
export function israelCivil(at: Date): Civil {
  const parts = Object.fromEntries(
    israelFormatter.formatToParts(at).map((p) => [p.type, p.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

// hebcal reads the local Y/M/D of a Date. Noon keeps it clear of DST edges,
// so the result does not depend on the server's time zone.
function localNoon(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day, 12);
}

function sunsetInJerusalem(year: number, month: number, day: number): Date {
  return new Zmanim(JERUSALEM!, localNoon(year, month, day), false).sunset();
}

function isCalendarDay(input: DateInput): input is CalendarDay {
  return !(input instanceof Date);
}

/** The civil (Gregorian) date shown next to the Hebrew date. */
function civilOf(input: DateInput): Civil {
  if (isCalendarDay(input)) {
    const d = input.date;
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: 0, minute: 0 };
  }
  return israelCivil(input);
}

/** The Hebrew date for an instant (changes at sunset) or a calendar day. */
export function hebrewDate(input: DateInput): HDate {
  const c = civilOf(input);
  const hd = new HDate(localNoon(c.year, c.month, c.day));
  const advance = isCalendarDay(input)
    ? input.afterSunset
    : input.getTime() >= sunsetInJerusalem(c.year, c.month, c.day).getTime();
  return advance ? hd.next() : hd;
}

function monthName(hd: HDate): string {
  return Locale.gettext(hd.getMonthName(), "he-x-NoNikud");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function civilDate(c: Civil): string {
  return `${pad2(c.day)}.${pad2(c.month)}.${c.year}`;
}

function hebrewLong(hd: HDate): string {
  return `${gematriya(hd.getDate())} ב${monthName(hd)} ${gematriya(hd.getFullYear())}`;
}

/** Full date: "ה׳ בטבת תשפ״ז · 15.12.2026". */
export function formatDateFull(input: DateInput): string {
  return `${hebrewLong(hebrewDate(input))} · ${civilDate(civilOf(input))}`;
}

/** Short date for cards: "ה׳ טבת", with the year only if it is not the current Hebrew year. */
export function formatDateShort(input: DateInput, now: Date = new Date()): string {
  const hd = hebrewDate(input);
  const base = `${gematriya(hd.getDate())} ${monthName(hd)}`;
  return hd.getFullYear() === hebrewDate(now).getFullYear()
    ? base
    : `${base} ${gematriya(hd.getFullYear())}`;
}

/** Dashboard date with time, for records saved with a time: "ו׳ בטבת תשפ״ז · 16.12.2026 13:40". */
export function formatDateAdmin(at: Date): string {
  const c = israelCivil(at);
  return `${hebrewLong(hebrewDate(at))} · ${civilDate(c)} ${pad2(c.hour)}:${pad2(c.minute)}`;
}

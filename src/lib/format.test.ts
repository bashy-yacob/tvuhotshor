import { describe, expect, it } from "vitest";
import { formatDuration, formatPhone, formatPrice, normalizePhone } from "./format";

const NBSP = " ";

describe("formatPrice (agorot)", () => {
  it("whole shekels have no decimals", () => {
    expect(formatPrice(6800)).toBe(`68${NBSP}₪`);
    expect(formatPrice(0)).toBe(`0${NBSP}₪`);
  });
  it("agorot show exactly 2 digits", () => {
    expect(formatPrice(7250)).toBe(`72.50${NBSP}₪`);
    expect(formatPrice(7205)).toBe(`72.05${NBSP}₪`);
    expect(formatPrice(1)).toBe(`0.01${NBSP}₪`);
  });
  it("thousands are grouped", () => {
    expect(formatPrice(125000)).toBe(`1,250${NBSP}₪`);
  });
  it("uses a non-breaking space and no hidden direction marks", () => {
    expect(formatPrice(6800)).not.toMatch(/[‎‏؜ ]/);
  });
  it("rejects a non-integer amount", () => {
    expect(() => formatPrice(68.5)).toThrow(RangeError);
  });
});

describe("phone", () => {
  it("normalizes to digits only", () => {
    expect(normalizePhone("052-123 4567")).toBe("0521234567");
    expect(normalizePhone("+972-52-1234567")).toBe("0521234567");
    expect(normalizePhone("972 3 5741234")).toBe("035741234");
  });
  it("mobile: hyphen after the 3-digit prefix", () => {
    expect(formatPhone("0521234567")).toBe("052-1234567");
    expect(formatPhone("0771234567")).toBe("077-1234567");
  });
  it("landline: hyphen after the 2-digit area code", () => {
    expect(formatPhone("035741234")).toBe("03-5741234");
    expect(formatPhone("026543210")).toBe("02-6543210");
  });
  it("formats an unnormalized number too", () => {
    expect(formatPhone("+972521234567")).toBe("052-1234567");
  });
  it("leaves other numbers as digits", () => {
    expect(formatPhone("1800123456")).toBe("1800123456");
    expect(formatPhone("12345")).toBe("12345");
  });
});

describe("formatDuration", () => {
  it("whole minutes then דק׳", () => {
    expect(formatDuration(42)).toBe("42 דק׳");
  });
  it("rejects a non-integer", () => {
    expect(() => formatDuration(4.5)).toThrow(RangeError);
  });
});

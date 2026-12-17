import { describe, expect, it } from "vitest";
import { fieldsToVisualOrder, splitForFontkit, toVisualOrder } from "./visual-order";

// Expected strings are in visual order: the way they are painted, from left to right.
const SEP = " · ";
const stamp = (name: string, email: string) =>
  fieldsToVisualOrder([`נרכש עבור ${name}`, email, "הזמנה TS-2027-0042", "לשימוש אישי בלבד"], SEP);

describe("toVisualOrder", () => {
  it("Hebrew name", () => {
    expect(toVisualOrder("יעקב כהן")).toBe("ןהכ בקעי");
  });

  it("English name", () => {
    expect(toVisualOrder("John Smith")).toBe("John Smith");
  });

  it("mixed name", () => {
    expect(toVisualOrder("משה Cohen")).toBe("Cohen השמ");
  });

  it("name with brackets and geresh: brackets are mirrored", () => {
    expect(toVisualOrder("ישראל (ג'וני) לוי")).toBe("יול (ינו'ג) לארשי");
  });

  it("name with a number", () => {
    expect(toVisualOrder("ישראל לוי 2")).toBe("2 יול לארשי");
    expect(toVisualOrder("יוסף (3)")).toBe("(3) ףסוי");
    expect(toVisualOrder("משה 120")).toBe("120 השמ");
  });

  it("email with dots and hyphens stays left to right", () => {
    const email = "moshe.cohen-levi@mail-server.co.il";
    expect(toVisualOrder(email)).toBe(email);
  });

  it("order number inside Hebrew", () => {
    expect(toVisualOrder("הזמנה TS-2027-0042")).toBe("TS-2027-0042 הנמזה");
  });

  it("full stamp sentence as one string", () => {
    expect(toVisualOrder("נרכש עבור יעקב כהן · test@example.com · הזמנה TS-2027-0042 · לשימוש אישי בלבד")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · test@example.com · ןהכ בקעי רובע שכרנ",
    );
  });
});

describe("fieldsToVisualOrder (the stamp line)", () => {
  it("Hebrew name", () => {
    expect(stamp("יעקב כהן", "test@example.com")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · test@example.com · ןהכ בקעי רובע שכרנ",
    );
  });

  it("English name does not merge with the email", () => {
    expect(stamp("John Smith", "test@example.com")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · test@example.com · John Smith רובע שכרנ",
    );
  });

  it("mixed name", () => {
    expect(stamp("משה Cohen", "test@example.com")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · test@example.com · Cohen השמ רובע שכרנ",
    );
  });

  it("name with brackets", () => {
    expect(stamp("ישראל (ג'וני) לוי", "test@example.com")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · test@example.com · יול (ינו'ג) לארשי רובע שכרנ",
    );
  });

  it("email with dots and hyphens", () => {
    expect(stamp("יעקב כהן", "moshe.cohen-levi@mail-server.co.il")).toBe(
      "דבלב ישיא שומישל · TS-2027-0042 הנמזה · moshe.cohen-levi@mail-server.co.il · ןהכ בקעי רובע שכרנ",
    );
  });
});

describe("splitForFontkit", () => {
  it("pre-reverses Hebrew pieces and keeps Latin pieces", () => {
    expect(splitForFontkit("Cohen השמ רובע")).toEqual(["Cohen ", "עבור משה"]);
  });

  it("joining the pieces after fontkit's reversal gives back the visual string", () => {
    const visual = stamp("ישראל (ג'וני) לוי", "a.b-c@d.co.il");
    const firstScriptIsHebrew = (s: string) => {
      const m = s.match(/\p{L}/u);
      return !!m && /[֐-׿]/.test(m[0]);
    };
    const painted = splitForFontkit(visual)
      .map((p) => (firstScriptIsHebrew(p) ? Array.from(p).reverse().join("") : p))
      .join("");
    expect(painted).toBe(visual);
  });
});

import { describe, expect, it } from "vitest";
import { toInternationalPhone, whatsappChatUrl, whatsappShareUrl } from "./whatsapp";

describe("whatsapp", () => {
  it("converts a local number to international digits", () => {
    expect(toInternationalPhone("052-1234567")).toBe("972521234567");
    expect(toInternationalPhone("+972 52 1234567")).toBe("972521234567");
  });
  it("builds a chat link with an encoded message", () => {
    expect(whatsappChatUrl("0521234567", "שלום, הגעתי מהאתר")).toBe(
      "https://wa.me/972521234567?text=%D7%A9%D7%9C%D7%95%D7%9D%2C%20%D7%94%D7%92%D7%A2%D7%AA%D7%99%20%D7%9E%D7%94%D7%90%D7%AA%D7%A8",
    );
  });
  it("builds a share link with a newline", () => {
    expect(whatsappShareUrl("a\nb")).toBe("https://wa.me/?text=a%0Ab");
  });
});

import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";

describe("language addresses", () => {
  it("opens in English and never follows the browser or an old choice", () => {
    expect(routing.defaultLocale).toBe("en");
    expect(routing.localeDetection).toBe(false);
    expect([...routing.locales].sort()).toEqual(["ar", "en"]);
  });
});

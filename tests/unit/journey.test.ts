import { describe, expect, it } from "vitest";
import { WORD_MAX, cleanWord, shiftWord, wordFacts } from "@/lib/journey";

describe("cleanWord", () => {
  it("keeps letters and digits, drops marks, symbols and extra spaces", () => {
    expect(cleanWord("  مُحَمَّد  ")).toBe("محمد");
    expect(cleanWord("<b>Sara!</b>")).toBe("bSarab");
    expect(cleanWord("نور   علي")).toBe("نور علي");
    expect(cleanWord("🙂🙂")).toBe("");
  });
  it("limits the length without a trailing space", () => {
    expect([...cleanWord("abcdefghijklmnop")]).toHaveLength(WORD_MAX);
    expect(cleanWord("abcdefghijk lmn")).toBe("abcdefghijk");
  });
});

describe("shiftWord", () => {
  it("shifts Arabic and English, and wraps round", () => {
    expect(shiftWord("ابت", 3)).toBe("ثجح");
    expect(shiftWord("ي", 1)).toBe("ا");
    expect(shiftWord("xyz", 3)).toBe("abc");
  });
  it("turns back with the negative key", () => {
    expect(shiftWord(shiftWord("كمبيوتر HTTPS 2", 7), -7)).toBe("كمبيوتر HTTPS 2");
  });
});

describe("wordFacts", () => {
  it("counts letters and distinct letters", () => {
    expect(wordFacts("محمد")).toMatchObject({ letters: 4, distinct: 3, first: "م", script: "ar", share: 1 });
    expect(wordFacts("Data")).toMatchObject({ letters: 4, distinct: 3, script: "en" });
  });
  it("reports a mixed word and a number honestly", () => {
    expect(wordFacts("abcد")).toMatchObject({ script: "en", share: 0.75 });
    expect(wordFacts("123").share).toBe(0.5);
  });
});

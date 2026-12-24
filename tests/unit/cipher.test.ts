import { describe, expect, it } from "vitest";
import { caesar } from "@/lib/cipher";

describe("caesar", () => {
  it("shifts letters, wraps at Z and keeps case and symbols", () => {
    expect(caesar("Xyz, 7!", 3)).toBe("Abc, 7!");
  });
  it("is undone by the negative key for every key", () => {
    for (let k = 0; k < 26; k++) expect(caesar(caesar("Meet me at 5", k), -k)).toBe("Meet me at 5");
  });
});

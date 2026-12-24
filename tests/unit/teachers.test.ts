import { describe, expect, it } from "vitest";
import { teachersFrom } from "@/lib/teachers";

const settings = (teacher_name: string, bio_ar = "") => ({ teacher_name, bio_ar, bio_en: "" });

describe("teachersFrom", () => {
  it("pairs names and bios in order", () => {
    expect(teachersFrom(settings("أول، تاني", "نبذة 1\n\nنبذة 2"), "ar")).toEqual([{ name: "أول", bio: "نبذة 1" }, { name: "تاني", bio: "نبذة 2" }]);
  });
  it("keeps one bio with the first name when the counts differ", () => {
    expect(teachersFrom(settings("أول, تاني", "نبذة"), "ar")).toEqual([{ name: "أول", bio: "نبذة" }, { name: "تاني", bio: "" }]);
  });
  it("shows nobody when no name is set", () => {
    expect(teachersFrom(settings(""), "ar")).toEqual([]);
    expect(teachersFrom(null, "en")).toEqual([]);
  });
});

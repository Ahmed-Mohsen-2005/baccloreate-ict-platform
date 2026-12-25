import { describe, expect, it } from "vitest";
import { teachersFrom } from "@/lib/teachers";

const settings = (teacher_name: string, bio_ar = "", photo_key: string | null = null) => ({ teacher_name, bio_ar, bio_en: "", photo_key });
const plain = { headline: "", photo: null };

describe("teachersFrom", () => {
  it("pairs names and bios in order", () => {
    expect(teachersFrom(settings("أول، تاني", "نبذة 1\n\nنبذة 2"), "ar")).toEqual([{ name: "أول", bio: "نبذة 1", ...plain }, { name: "تاني", bio: "نبذة 2", ...plain }]);
  });
  it("keeps one bio with the first name when the counts differ", () => {
    expect(teachersFrom(settings("أول, تاني", "نبذة"), "ar")).toEqual([{ name: "أول", bio: "نبذة", ...plain }, { name: "تاني", bio: "", ...plain }]);
  });
  it("reads the first of several lines as the headline, and pairs photos only when the counts match", () => {
    expect(teachersFrom(settings("أول، تاني", "تخصص 1\nنبذة 1\n\nتخصص 2\nنبذة 2", "one,two"), "ar")).toEqual([
      { name: "أول", headline: "تخصص 1", bio: "نبذة 1", photo: "/teachers/one.webp" }, { name: "تاني", headline: "تخصص 2", bio: "نبذة 2", photo: "/teachers/two.webp" }]);
    expect(teachersFrom(settings("أول، تاني", "", "one"), "ar").map((p) => p.photo)).toEqual([null, null]);
  });
  it("shows nobody when no name is set", () => {
    expect(teachersFrom(settings(""), "ar")).toEqual([]);
    expect(teachersFrom(null, "en")).toEqual([]);
  });
});

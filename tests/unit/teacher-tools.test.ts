import { describe, expect, it } from "vitest";
import { readNewStudent } from "@/lib/new-student";
import { matchesSearch } from "@/lib/search";

describe("quick search", () => {
  it("ignores the spelling differences people make in Arabic names", () => {
    expect(matchesSearch("احمد", ["أحمد علي"])).toBe(true);
    expect(matchesSearch("فاطمه", ["فاطمة محمد"])).toBe(true);
    expect(matchesSearch("علي احمد", ["أحمد على"])).toBe(true);
    expect(matchesSearch("سارة", ["أحمد علي", null])).toBe(false);
  });

  it("finds a stored international number typed the local way, in either digits", () => {
    expect(matchesSearch("01012345678", ["+201012345678"])).toBe(true);
    expect(matchesSearch("٠١٠١٢٣", ["+201012345678"])).toBe(true);
    expect(matchesSearch("", ["anyone"])).toBe(true);
  });
});

describe("add one student", () => {
  const groups = [{ id: "g-ar", grade_code: "g11", edition: "ar" as const }, { id: "g-10", grade_code: "g10", edition: "en" as const }];
  const base = { display_name: "  يوسف   علي ", grade: "g11", group_id: "g-ar", parent_phone: "01012345678", venue: "online", consent: "on" };
  const read = (over: Record<string, string> = {}) => {
    const form: Record<string, string> = { ...base, ...over };
    return readNewStudent((k) => form[k] ?? "", groups);
  };

  it("needs only a name, a grade, the parent's mobile and consent", () => {
    const r = read({ group_id: "" });
    expect(r).toMatchObject({ ok: true, row: { display_name: "يوسف علي", parent_phone_e164: "+201012345678", external_id: null, group_id: null, edition: "en" } });
  });

  it("takes the book edition from the group, and Grade 10 is always English", () => {
    expect(read()).toMatchObject({ ok: true, row: { edition: "ar" } });
    expect(read({ grade: "g10", group_id: "g-10" })).toMatchObject({ ok: true, row: { edition: "en" } });
  });

  it("never saves without consent, and reports every problem at once", () => {
    expect(read({ consent: "", display_name: " ", parent_phone: "123" })).toEqual({ ok: false, errors: ["name", "parentPhone", "consent"] });
  });

  it("rejects a group from the other grade", () => {
    expect(read({ group_id: "g-10" })).toEqual({ ok: false, errors: ["group"] });
    expect(read({ group_id: "unknown" })).toEqual({ ok: false, errors: ["group"] });
  });

  it("gives a shared family Gmail to the student only", () => {
    expect(read({ google_email: "Family@gmail.com", parent_email: "family@gmail.com" })).toMatchObject({ ok: true, row: { google_email: "family@gmail.com", parent_email: null } });
  });
});

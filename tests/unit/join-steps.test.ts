import { describe, expect, it } from "vitest";
import { checkStep, stepOf } from "@/app/[locale]/join/steps";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
};

describe("join steps", () => {
  it("asks for the student's name, grade and venue first", () => {
    expect(checkStep(0, form({}))).toEqual({ name: true, grade: true, venue: true });
    expect(checkStep(0, form({ name: "طالب تجربة", grade: "g", venue: "online" }))).toEqual({});
    expect(checkStep(0, form({ name: "طالب تجربة", grade: "g", venue: "online", studentPhone: "12", studentEmail: "x" }))).toEqual({ studentPhone: true, email: true });
  });
  it("needs a real parent mobile, then consent", () => {
    expect(checkStep(1, form({ parentPhone: "0101" }))).toEqual({ parentPhone: true });
    expect(checkStep(1, form({ parentPhone: "01012345678" }))).toEqual({});
    expect(checkStep(2, form({}))).toEqual({ consent: true });
    expect(checkStep(2, form({ consent: "on" }))).toEqual({});
  });
  it("opens the first step the server rejected", () => {
    expect(stepOf({ consent: true, parentPhone: true })).toBe(1);
    expect(stepOf({ consent: true })).toBe(2);
  });
});

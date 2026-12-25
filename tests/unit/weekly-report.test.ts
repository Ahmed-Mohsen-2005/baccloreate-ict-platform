import { describe, expect, it } from "vitest";
import { isReportKey, keyHash, reportKey } from "@/lib/codes";
import { upcomingSessions } from "@/lib/schedule";
import { draftReport, isQuiet, readFacts, reportWeek, weekDays, weekStart, withNote, type ReportFacts } from "@/lib/weekly-report";
import { reportMessage } from "@/lib/whatsapp";

const facts = (more: Partial<ReportFacts> = {}): ReportFacts => ({ marks: [], recent: [], week: weekDays("2026-12-19").map((day) => ({ day, answered: 0 })), results: [], missed: [], ...more });
const practised = (n: number) => facts().week.map((d, i) => ({ ...d, answered: i < n ? 5 : 0 }));

describe("the week", () => {
  it("runs from Saturday to Friday on the Cairo calendar", () => {
    expect(weekStart(new Date("2026-12-25T12:00:00Z"))).toBe("2026-12-19"); // Friday
    expect(weekStart(new Date("2026-12-25T22:30:00Z"))).toBe("2026-12-26"); // already Saturday in Cairo
    expect(weekDays("2026-12-26").at(-1)).toBe("2027-01-01");
  });
  it("still offers the finished week on Saturday and Sunday", () => {
    expect(reportWeek(new Date("2026-12-26T12:00:00Z"))).toBe("2026-12-19");
    expect(reportWeek(new Date("2026-12-27T12:00:00Z"))).toBe("2026-12-19");
    expect(reportWeek(new Date("2026-12-28T12:00:00Z"))).toBe("2026-12-26");
  });
});

describe("draftReport", () => {
  it("does not invent praise when the numbers show none", () => {
    expect(draftReport(facts({ marks: ["absent"] }), "m").strength).toBe("");
    expect(draftReport(facts(), "f").strength).toBe("");
  });
  it("talks about absence before anything else", () => {
    const d = draftReport(facts({ marks: ["absent", "absent"], missed: ["كويز"], results: [{ title: "x", score: 1, max: 10 }] }), "m");
    expect(d.improve).toContain("فاتت حصتين");
    expect(d.homeAction).toContain("يفتح");
  });
  it("quotes marks exactly as recorded", () => {
    const d = draftReport(facts({ marks: ["present"], results: [{ title: "التشفير", score: 8.5, max: 10 }, { title: "الشبكات", score: 4, max: 10 }], week: practised(4) }), "f");
    expect(d.strength).toBe("جابت 8.5 من 10 في «التشفير»، ودي نتيجة قوية.");
    expect(d.improve).toContain("«الشبكات»");
    expect(d.improve).toContain("4 من 10");
  });
  it("leaves 'improve' empty after a good week", () => {
    expect(draftReport(facts({ marks: ["present", "present"], week: practised(3) }), "m")).toMatchObject({ improve: "", strength: expect.stringContaining("3 أيام") });
  });
  it("lets the teacher's own note win, part by part", () => {
    expect(withNote({ strength: "a", improve: "b", homeAction: "c" }, { strength: "شاطر", improve: " ", home_action: null })).toEqual({ strength: "شاطر", improve: "b", homeAction: "c" });
  });
});

describe("saved facts", () => {
  it("survive a missing or damaged row", () => {
    expect(isQuiet(readFacts(null))).toBe(true);
    expect(readFacts({ marks: "x", results: [{ title: "t", score: 1, max: 2 }] })).toMatchObject({ marks: [], results: [{ title: "t" }] });
  });
});

describe("the report link", () => {
  const pepper = "p".repeat(32);
  it("has a long key that differs by student and week, and is stored only as a hash", () => {
    const key = reportKey("s1", "2026-12-19", pepper);
    expect(isReportKey(key)).toBe(true);
    expect(key).toBe(reportKey("s1", "2026-12-19", pepper));
    expect(new Set([key, reportKey("s2", "2026-12-19", pepper), reportKey("s1", "2026-12-26", pepper), reportKey("s1", "2026-12-19", "q".repeat(32))]).size).toBe(4);
    expect(keyHash(key)).toMatch(/^[0-9a-f]{64}$/);
    expect(isReportKey("../../t")).toBe(false);
  });
  it("travels in a message without marks or attendance", () => {
    const text = reportMessage({ studentName: "Aya", gender: "f", platformName: "منصة", url: "https://x.test/r/abc" });
    expect(text).toContain("https://x.test/r/abc");
    expect(text).toContain("حضورها");
  });
});

describe("upcomingSessions", () => {
  const slots = [{ weekday: 6, start: "16:00", minutes: 120 }, { weekday: 2, start: "18:00", minutes: 90 }] as Parameters<typeof upcomingSessions>[0];
  it("skips a class that already started and keeps the order", () => {
    const list = upcomingSessions(slots, new Date("2026-12-26T14:30:00Z"), 3).map((d) => d.toISOString());
    expect(list).toEqual(["2026-12-29T16:00:00.000Z", "2027-01-02T14:00:00.000Z", "2027-01-05T16:00:00.000Z"]);
    expect(upcomingSessions([], new Date(), 3)).toEqual([]);
  });
});

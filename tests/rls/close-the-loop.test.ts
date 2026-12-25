import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, count, createTestDb } from "./db";

const id = (n: string) => `00000000-0000-0000-0000-0000000000${n}`;
const U = { teacher: id("a1"), a: id("b1"), b: id("b2"), parentA: id("c1"), parentB: id("c2"), nobody: id("d1") };
const S = { a: id("51"), b: id("52") };
const P = { a: id("61"), b: id("62") };
const G = { a: id("71"), b: id("72") };
const C = { a: id("81"), b: id("82") };
const user = (userId: string) => ({ kind: "user", userId }) as const;
const HASH = "a".repeat(64);

let db: PGlite;
const one = async <T,>(sql: string, params: unknown[] = []) => (await db.query<{ v: T }>(sql, params)).rows[0]!.v;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id) values ${Object.values(U).map((u) => `('${u}')`).join(",")};
    insert into public.profiles (user_id, role) values ('${U.teacher}','teacher'),('${U.a}','student'),('${U.b}','student'),('${U.parentA}','parent'),('${U.parentB}','parent');
    insert into public.groups (id, name, grade_level_id, venue, edition) select x.id::uuid, x.name, g.id, 'online', 'en' from public.grade_levels g, (values ('${G.a}','A'),('${G.b}','B')) x(id, name) where g.code = 'g11';
    insert into public.students (id, display_name, grade_level_id, group_id, edition, venue) select x.id::uuid, x.name, g.id, x.grp::uuid, 'en', 'online' from public.grade_levels g, (values ('${S.a}','Aya Full Name','${G.a}'),('${S.b}','Badr','${G.b}')) x(id, name, grp) where g.code = 'g11';
    insert into public.parents (id, phone_e164) values ('${P.a}','+201011111111'),('${P.b}','+201022222222');
    insert into public.guardianships (parent_id, student_id) values ('${P.a}','${S.a}'),('${P.b}','${S.b}');
    insert into public.account_links (user_id, subject_type, subject_id, method) values ('${U.a}','student','${S.a}','code'),('${U.b}','student','${S.b}','code'),('${U.parentA}','parent','${P.a}','code'),('${U.parentB}','parent','${P.b}','code');
    insert into public.class_sessions (id, group_id, starts_at, ends_at) values ('${C.a}','${G.a}', now() - interval '10 minutes', now() + interval '1 hour'),('${C.b}','${G.b}', now() - interval '10 minutes', now() + interval '1 hour');
    insert into public.weekly_reports (student_id, week_start, facts, strength, key_hash, key_expires_at) values ('${S.a}','2026-12-19','{"present":2}','Good','${HASH}', now() + interval '14 days');
  `);
});
afterAll(async () => {
  await db.close();
});

describe("weekly report link", () => {
  it("is read by the server only", async () => {
    for (const who of [{ kind: "anon" } as const, user(U.parentA), user(U.a), user(U.teacher)]) {
      await as(db, who, async () => {
        await expect(db.query("select public.open_report($1)", [HASH])).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.mark_report($1, true, '')", [HASH])).rejects.toThrow(/permission denied/);
      });
    }
    await as(db, user(U.parentA), async () => expect(await count(db, "select * from public.weekly_reports")).toBe(0));
  });

  it("shows the first name only, and opening is not the same as reading", async () => {
    await as(db, { kind: "service" }, async () => {
      expect(await one("select public.open_report($1) as v", [HASH])).toMatchObject({ student: "Aya", seen: false, strength: "Good" });
      expect(await one("select public.mark_report($1, false, 'ignored') as v", [HASH])).toBe(true);
      expect(await one("select public.open_report($1) as v", [HASH])).toMatchObject({ seen: false, reply: null });
      await db.query("select public.mark_report($1, true, ' thanks ')", [HASH]);
      await db.query("select public.mark_report($1, true, '')", [HASH]);
      expect(await one("select public.open_report($1) as v", [HASH])).toMatchObject({ seen: true, reply: "thanks" });
      expect(await one("select public.open_report($1) as v", ["b".repeat(64)])).toBeNull();
    });
  });

  it("stops working when it expires", async () => {
    await db.exec("update public.weekly_reports set key_expires_at = now() - interval '1 minute'");
    await as(db, { kind: "service" }, async () => {
      expect(await one("select public.open_report($1) as v", [HASH])).toBeNull();
      expect(await one("select public.mark_report($1, true, 'x') as v", [HASH])).toBe(false);
    });
  });
});

describe("student questions", () => {
  it("are seen by the student who asked and the teachers, nobody else", async () => {
    await as(db, user(U.a), async () => {
      expect(await one("select public.ask_question('Why a salt?', null) as v")).toBe("ok");
      expect(await count(db, "select * from public.student_questions")).toBe(1);
      await expect(db.query("insert into public.student_questions (student_id, body) values ($1, 'x')", [S.b])).rejects.toThrow(/row-level security/);
    });
    for (const u of [U.b, U.parentA]) await as(db, user(u), async () => expect(await count(db, "select * from public.student_questions")).toBe(0));
    await as(db, user(U.parentA), async () => {
      await expect(db.query("select public.ask_question('x', null)")).rejects.toThrow(/only students/);
    });
    await as(db, user(U.teacher), async () => expect(await count(db, "select * from public.student_questions")).toBe(1));
  });

  it("refuse a lesson from another grade", async () => {
    const lesson = await one<string>("select l.id as v from public.lessons l join public.units u on u.id = l.unit_id join public.grade_levels g on g.id = u.grade_level_id where g.code = 'g10' limit 1");
    await as(db, user(U.a), async () => {
      await expect(db.query("select public.ask_question('x', $1)", [lesson])).rejects.toThrow(/not available/);
    });
  });

  it("are shared once and without the name", async () => {
    const q = await one<string>("select id as v from public.student_questions");
    await as(db, user(U.a), async () => {
      await expect(db.query("select public.share_answer($1, 'q', 'a')", [q])).rejects.toThrow(/only the teacher/);
    });
    await as(db, user(U.teacher), async () => {
      await db.query("update public.student_questions set answer = 'Because', answered_at = now() where id = $1", [q]);
      await db.query("select public.share_answer($1, 'Why salt?', 'Because')", [q]);
      await db.query("select public.share_answer($1, 'Why salt?', 'Because')", [q]);
    });
    await as(db, user(U.b), async () => {
      const rows = (await db.query("select * from public.shared_answers")).rows;
      expect(rows).toHaveLength(1);
      expect(JSON.stringify(rows)).not.toContain(S.a);
    });
    await as(db, user(U.parentA), async () => expect(await count(db, "select * from public.shared_answers")).toBe(0));
    await as(db, user(U.b), () => db.query("select public.see_answers()"));
    expect(await count(db, "select * from public.student_questions where seen_at is not null")).toBe(0);
    await as(db, user(U.a), () => db.query("select public.see_answers()"));
    expect(await count(db, "select * from public.student_questions where seen_at is not null")).toBe(1);
  });
});

describe("live rounds", () => {
  let round = "";
  it("reach the class they belong to, without the answer while open", async () => {
    await as(db, user(U.teacher), async () => {
      round = await one(`insert into public.live_rounds (session_id, kind, prompt, options, answer) values ('${C.a}', 'question', 'Q', '["x","y"]', 1) returning id as v`);
      await expect(db.query(`insert into public.live_rounds (session_id, kind) values ('${C.a}', 'pulse')`)).rejects.toThrow(/live_rounds_one_open/);
    });
    await as(db, user(U.a), async () => {
      expect(await one("select public.my_live() as v")).toMatchObject({ id: round, open: true, answer: null, mine: null });
      expect(await count(db, "select * from public.live_rounds")).toBe(0);
    });
    await as(db, user(U.b), async () => {
      expect(await one("select public.my_live() as v")).toBeNull();
      expect(await one("select public.answer_live($1, 1, null) as v", [round])).toBe(false);
    });
  });

  it("take one answer per student that can change until the round closes", async () => {
    await as(db, user(U.a), async () => {
      expect(await one("select public.answer_live($1, 5, null) as v", [round])).toBe(false);
      expect(await one("select public.answer_live($1, 0, null) as v", [round])).toBe(true);
      expect(await one("select public.answer_live($1, 1, null) as v", [round])).toBe(true);
      expect(await count(db, "select * from public.live_answers")).toBe(0); // read through my_live only
    });
    expect((await db.query("select choice from public.live_answers")).rows).toEqual([{ choice: 1 }]);
    await db.query("update public.live_rounds set closed_at = now() where id = $1", [round]);
    await as(db, user(U.a), async () => {
      expect(await one("select public.answer_live($1, 0, null) as v", [round])).toBe(false);
      expect(await one("select public.my_live() as v")).toMatchObject({ open: false, answer: 1, mine: { choice: 1 } });
    });
  });
});

describe("absence notices", () => {
  it("are given only by the child's own parent, for a coming class", async () => {
    const at = await one<Date>("select now() + interval '2 days' as v");
    await as(db, user(U.parentA), async () => {
      await db.query("select public.notify_absence($1, $2, ' exam ')", [S.a, at]);
      await expect(db.query("select public.notify_absence($1, $2, '')", [S.b, at])).rejects.toThrow(/not your child/);
      await expect(db.query("select public.notify_absence($1, now() - interval '1 day', '')", [S.a])).rejects.toThrow(/coming class/);
      expect(await count(db, "select * from public.absence_notices where reason = 'exam'")).toBe(1);
    });
    await as(db, user(U.a), async () => {
      await expect(db.query("select public.notify_absence($1, $2, '')", [S.a, at])).rejects.toThrow(/not your child/);
    });
    await as(db, user(U.parentB), async () => {
      expect(await count(db, "select * from public.absence_notices")).toBe(0);
      await expect(db.query("select public.withdraw_absence($1, $2)", [S.a, at])).rejects.toThrow(/not your child/);
    });
    await as(db, user(U.parentA), () => db.query("select public.withdraw_absence($1, $2)", [S.a, at]));
    expect(await count(db, "select * from public.absence_notices")).toBe(0);
  });
});

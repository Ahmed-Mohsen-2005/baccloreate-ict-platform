import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, count, createTestDb } from "./db";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const U = { teacher: id(1), a: id(2), b: id(3), c: id(4), parentA: id(5), parentX: id(6) };
const S = { a: id(12), b: id(13), c: id(14) };
const P = { a: id(15), x: id(16) };
const user = (userId: string) => ({ kind: "user", userId }) as const;
let db: PGlite;
let live = "", draft = "";

const finish = (u: string, lesson: string, right = 2, total = 3) => as(db, user(u), () => db.query("select public.finish_lesson($1, $2, $3)", [lesson, right, total]));

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id) values ${Object.values(U).map((u) => `('${u}')`).join(",")};
    insert into public.profiles (user_id, role) values ('${U.teacher}','teacher'),('${U.a}','student'),('${U.b}','student'),('${U.c}','student'),('${U.parentA}','parent'),('${U.parentX}','parent');
    insert into public.students (id, display_name, grade_level_id, venue, edition) select x.id::uuid, x.name, g.id, 'online', 'en'
      from (values ('${S.a}','A','g11'),('${S.b}','B','g11'),('${S.c}','C','g10')) x(id, name, grade) join public.grade_levels g on g.code = x.grade;
    insert into public.parents (id, phone_e164) values ('${P.a}','+201000000011'),('${P.x}','+201000000012');
    insert into public.guardianships (parent_id, student_id) values ('${P.a}','${S.a}');
    insert into public.account_links (user_id, subject_type, subject_id, method) values
      ('${U.a}','student','${S.a}','code'),('${U.b}','student','${S.b}','code'),('${U.c}','student','${S.c}','code'),('${U.parentA}','parent','${P.a}','code'),('${U.parentX}','parent','${P.x}','code');
  `);
  const lesson = async (code: string) => (await db.query<{ id: string }>("select l.id from public.lessons l join public.units u on u.id = l.unit_id join public.grade_levels g on g.id = u.grade_level_id where g.code = 'g11' and l.code = $1", [code])).rows[0]!.id;
  live = await lesson("2-1");
  draft = await lesson("2-2");
  await as(db, user(U.teacher), () => db.query("insert into public.interactive_lessons (lesson_id, version) values ($1, 'abc1')", [live]));
});
afterAll(async () => { await db.close(); });

describe("interactive lessons", () => {
  it("records who published", async () => {
    expect((await db.query<{ published_by: string }>("select published_by from public.interactive_lessons")).rows[0]!.published_by).toBe(U.teacher);
  });
  it("only the right grade sees what is published, and nobody but the teacher publishes", async () => {
    expect(await as(db, user(U.a), () => count(db, "select * from public.interactive_lessons"))).toBe(1);
    expect(await as(db, user(U.c), () => count(db, "select * from public.interactive_lessons"))).toBe(0);
    await expect(as(db, user(U.a), () => db.query("insert into public.interactive_lessons (lesson_id, version) values ($1, 'abc1')", [draft]))).rejects.toThrow();
  });
  it("a student finishes a published lesson; the best result stays", async () => {
    await finish(U.a, live, 2);
    await finish(U.a, live, 1);
    const { rows } = await as(db, user(U.a), () => db.query("select student_id, runs, best, total from public.lesson_runs"));
    expect(rows).toEqual([{ student_id: S.a, runs: 2, best: 2, total: 3 }]);
  });
  it("refuses drafts, other grades, parents and impossible results", async () => {
    await expect(finish(U.a, draft)).rejects.toThrow(/not available/);
    await expect(finish(U.c, live)).rejects.toThrow(/not available/);
    await expect(finish(U.parentA, live)).rejects.toThrow(/not available/);
    await expect(finish(U.b, live, 4, 3)).rejects.toThrow(/invalid result/);
  });
  it("nobody writes runs directly, and families see only their own", async () => {
    await expect(as(db, user(U.b), () => db.query("insert into public.lesson_runs (student_id, lesson_id, best, total) values ($1, $2, 3, 3)", [S.b, live]))).rejects.toThrow();
    expect(await as(db, user(U.b), () => count(db, "select * from public.lesson_runs"))).toBe(0);
    expect(await as(db, user(U.parentA), () => count(db, "select * from public.lesson_runs"))).toBe(1);
    expect(await as(db, user(U.parentX), () => count(db, "select * from public.lesson_runs"))).toBe(0);
    expect(await as(db, user(U.teacher), () => count(db, "select * from public.lesson_runs"))).toBe(1);
  });
  it("visitors who are not signed in cannot call or read anything", async () => {
    await expect(as(db, { kind: "anon" }, () => db.query("select public.finish_lesson($1, 1, 3)", [live]))).rejects.toThrow();
  });
});

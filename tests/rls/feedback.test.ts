import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, count, createTestDb } from "./db";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const U = { teacher: id(1), a: id(2), b: id(3), parentA: id(4), parentB: id(5) };
const S = { a: id(12), b: id(13) };
const P = { a: id(15), b: id(16) };
const F = { private: id(21), parent: id(22), family: id(23), other: id(24) };
const user = (userId: string) => ({ kind: "user", userId }) as const;
let db: PGlite;

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id) values ('${U.teacher}'),('${U.a}'),('${U.b}'),('${U.parentA}'),('${U.parentB}');
    insert into public.profiles (user_id, role) values
      ('${U.teacher}','teacher'),('${U.a}','student'),('${U.b}','student'),('${U.parentA}','parent'),('${U.parentB}','parent');
    insert into public.students (id, display_name, grade_level_id, venue) select '${S.a}','A',id,'online' from public.grade_levels where code='g11';
    insert into public.students (id, display_name, grade_level_id, venue) select '${S.b}','B',id,'online' from public.grade_levels where code='g11';
    insert into public.parents (id, phone_e164) values ('${P.a}','+201000000011'),('${P.b}','+201000000012');
    insert into public.guardianships (parent_id, student_id) values ('${P.a}','${S.a}'),('${P.b}','${S.b}');
    insert into public.account_links (user_id, subject_type, subject_id, method) values
      ('${U.a}','student','${S.a}','code'),('${U.b}','student','${S.b}','code'),
      ('${U.parentA}','parent','${P.a}','code'),('${U.parentB}','parent','${P.b}','code');
  `);
  await as(db, user(U.teacher), () =>
    db.exec(`
      insert into public.feedback (id, student_id, audience, strength) values
        ('${F.private}','${S.a}','private','p'),('${F.parent}','${S.a}','parent','q'),
        ('${F.family}','${S.a}','family','r'),('${F.other}','${S.b}','family','s');
    `),
  );
});
afterAll(() => db.close());

const visible = (userId: string) =>
  as(db, user(userId), async () => (await db.query<{ id: string }>("select id from public.feedback order by id")).rows.map((r) => r.id));
const ack = (userId: string, feedback: string, reply = "") =>
  as(db, user(userId), () => db.query("select public.acknowledge_feedback($1, $2)", [feedback, reply]));

describe("feedback visibility", () => {
  it("shows a parent only what was sent about their own child, never private notes", async () => {
    expect(await visible(U.parentA)).toEqual([F.parent, F.family]);
    expect(await visible(U.parentB)).toEqual([F.other]);
  });
  it("shows a student only family feedback about themselves", async () => {
    expect(await visible(U.a)).toEqual([F.family]);
    expect(await visible(U.b)).toEqual([F.other]);
  });
  it("shows teachers everything and anonymous visitors nothing", async () => {
    expect(await visible(U.teacher)).toHaveLength(4);
    expect(await as(db, { kind: "anon" }, () => count(db, "select 1 from public.feedback")).catch(() => 0)).toBe(0);
  });
  it("stops parents and students writing or changing feedback", async () => {
    for (const who of [U.parentA, U.a]) {
      await expect(
        as(db, user(who), () => db.query(`insert into public.feedback (student_id, strength) values ('${S.a}','x')`)),
      ).rejects.toThrow(/row-level security/);
      await as(db, user(who), () => db.query(`update public.feedback set strength = 'hacked'`));
    }
    expect(await count(db, "select 1 from public.feedback where strength = 'hacked'")).toBe(0);
  });
  it("rejects feedback with nothing written", async () => {
    await expect(
      as(db, user(U.teacher), () => db.query(`insert into public.feedback (student_id, strength) values ('${S.a}','  ')`)),
    ).rejects.toThrow(/check constraint/);
  });
});

describe("parent receipts", () => {
  it("records that the parent read it, and a later empty tap keeps their reply", async () => {
    await ack(U.parentA, F.parent, " Thank you ");
    await ack(U.parentA, F.parent);
    const rows = await as(db, user(U.teacher), async () => (await db.query<{ reply: string }>("select reply from public.feedback_receipts")).rows);
    expect(rows).toEqual([{ reply: "Thank you" }]);
  });
  it("refuses another child's feedback, private notes and students", async () => {
    await expect(ack(U.parentA, F.other)).rejects.toThrow(/feedback not found/);
    await expect(ack(U.parentA, F.private)).rejects.toThrow(/feedback not found/);
    await expect(ack(U.a, F.family)).rejects.toThrow(/feedback not found/);
  });
  it("hides one parent's reply from other parents and from students", async () => {
    for (const who of [U.parentB, U.a]) {
      expect(await as(db, user(who), () => count(db, "select 1 from public.feedback_receipts"))).toBe(0);
    }
  });
  it("blocks writing receipts directly", async () => {
    await expect(
      as(db, user(U.parentA), () => db.query(`insert into public.feedback_receipts (feedback_id, parent_id) values ('${F.family}','${P.a}')`)),
    ).rejects.toThrow(/row-level security/);
  });
});

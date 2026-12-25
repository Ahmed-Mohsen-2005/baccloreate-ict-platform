import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, count, createTestDb } from "./db";

const id = (n: string) => `00000000-0000-0000-0000-0000000000${n}`;
const TEACHER = id("a1"), PARTNER = id("a2"), STUDENT_CODE = id("b1"), STUDENT_GOOGLE = id("b2"), PARENT = id("c1");
const user = (userId: string) => ({ kind: "user", userId }) as const;
const PHONE = "+201099999991";
const row = {
  external_id: "S-1", display_name: "One", grade_code: "g11", edition: "en", venue: "offline", gender: "m",
  phone_e164: "+201011111111", google_email: "one@gmail.com", parent_phone_e164: PHONE, parent_email: "",
};

let db: PGlite;
let student = "";
let parent = "";
const exists = (u: string) => count(db, "select * from auth.users where id = $1", [u]);
const importRows = (rows: object[]) => as(db, user(TEACHER), () => db.query("select public.import_students($1, true)", [JSON.stringify(rows)]));
const issue = (codes: object[]) => db.query("select public.issue_access_codes($1)", [JSON.stringify(codes)]);

beforeAll(async () => {
  db = await createTestDb();
  await db.exec(`
    insert into auth.users (id, email) values ('${TEACHER}', 't@x.com'), ('${PARTNER}', 'partner@x.com'), ('${STUDENT_CODE}', null), ('${STUDENT_GOOGLE}', 'one@gmail.com'), ('${PARENT}', null);
    insert into public.profiles (user_id, role) values ('${TEACHER}', 'teacher'), ('${PARTNER}', 'teacher'), ('${STUDENT_CODE}', 'student'), ('${STUDENT_GOOGLE}', 'student'), ('${PARENT}', 'parent');
    insert into public.teacher_allowlist (email) values ('partner@x.com');`);
  await importRows([row]);
  student = (await db.query<{ id: string }>("select id from public.students")).rows[0]!.id;
  parent = (await db.query<{ id: string }>("select id from public.parents")).rows[0]!.id;
  await db.query(
    "insert into public.account_links (user_id, subject_type, subject_id, method) values ($1,'student',$4,'code'), ($2,'student',$4,'google'), ($3,'parent',$5,'code')",
    [STUDENT_CODE, STUDENT_GOOGLE, PARENT, student, parent],
  );
});
afterAll(async () => {
  await db.close();
});

describe("re-import", () => {
  it("keeps what the new file leaves out and the edition set by hand", async () => {
    await db.query("update public.students set edition = 'ar' where id = $1", [student]);
    await importRows([{ ...row, gender: "", phone_e164: "", google_email: "" }]);
    const r = await db.query("select edition, gender, phone_e164, google_email from public.students where id = $1", [student]);
    expect(r.rows[0]).toEqual({ edition: "ar", gender: "m", phone_e164: "+201011111111", google_email: "one@gmail.com" });
    expect(await exists(STUDENT_GOOGLE)).toBe(1); // nothing changed, so nobody is signed out
  });
});

describe("a join request with a known parent's phone", () => {
  it("never attaches the stranger's email to that family", async () => {
    const req = await db.query<{ id: string }>(`insert into public.join_requests (student_name, grade_level_id, venue, parent_phone, parent_email, consent_given_at, consent_version)
      select 'Fake', id, 'online', '${PHONE}', 'stranger@gmail.com', now(), 'v' from public.grade_levels where code = 'g11' returning id`);
    await as(db, user(TEACHER), () => db.query("select public.approve_join_request($1, null)", [req.rows[0]!.id]));
    expect(await count(db, "select * from public.parents where email is not null")).toBe(0);
    await db.exec("delete from public.students where display_name = 'Fake'");
  });
});

describe("signing the previous holder out", () => {
  it("happens for the code login when new codes are issued, and only for that login", async () => {
    await as(db, user(TEACHER), () => issue([{ type: "student", id: student, hmac: "n1" }]));
    expect(await exists(STUDENT_CODE)).toBe(0);
    expect(await exists(STUDENT_GOOGLE)).toBe(1);
  });

  it("happens for Google when the Gmail is corrected", async () => {
    await as(db, user(TEACHER), () => db.query("update public.students set google_email = 'right@gmail.com' where id = $1", [student]));
    expect(await exists(STUDENT_GOOGLE)).toBe(0);
  });

  it("issues a family's codes together or not at all", async () => {
    await as(db, user(TEACHER), async () => {
      await expect(issue([{ type: "parent", id: parent, hmac: "p1" }, { type: "student", id: student, hmac: "p1" }])).rejects.toThrow();
    });
    expect(await count(db, "select * from public.access_codes where code_hmac = 'p1'")).toBe(0);
    expect(await exists(PARENT)).toBe(1);
  });
});

describe("parent links", () => {
  it("are managed by teachers only", async () => {
    await as(db, user(PARENT), async () => {
      await expect(db.query("select public.link_parent($1, '+201055555555', '')", [student])).rejects.toThrow(/only the teacher/);
      await expect(db.query("select public.unlink_parent($1, $2)", [student, parent])).rejects.toThrow(/only the teacher/);
      await expect(db.query("select app.sign_out_person('student', $1, null)", [student])).rejects.toThrow(/permission denied/);
    });
  });

  it("end access at once when removed, and can be made again", async () => {
    await as(db, user(PARENT), async () => expect(await count(db, "select * from public.students")).toBe(1));
    await as(db, user(TEACHER), () => db.query("select public.unlink_parent($1, $2)", [student, parent]));
    expect(await exists(PARENT)).toBe(0);
    expect(await count(db, "select * from public.parents where deleted_at is null")).toBe(0);
    await as(db, user(TEACHER), () => db.query("select public.link_parent($1, $2, 'x@y.com')", [student, PHONE]));
    expect(await count(db, "select * from public.guardianships where student_id = $1 and parent_id = $2", [student, parent])).toBe(1);
    expect(await count(db, "select * from public.parents where email is not null")).toBe(0);
  });
});

describe("removing a teacher", () => {
  it("ends their access at once and leaves the other teacher alone", async () => {
    await as(db, user(PARTNER), async () => expect(await count(db, "select * from public.students")).toBe(1));
    await as(db, user(TEACHER), () => db.query("delete from public.teacher_allowlist where email = 'partner@x.com'"));
    await as(db, user(PARTNER), async () => expect(await count(db, "select * from public.students")).toBe(0));
    await as(db, user(TEACHER), async () => expect(await count(db, "select * from public.students")).toBe(1));
  });
});

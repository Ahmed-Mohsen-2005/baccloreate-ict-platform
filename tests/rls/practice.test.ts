import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, count, createTestDb } from "./db";

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const U = { teacher: id(1), a: id(2), b: id(3), c: id(4), parentA: id(5), parentX: id(6) };
const S = { a: id(12), b: id(13), c: id(14) };
const P = { a: id(15), x: id(16) };
const G = { one: id(21), two: id(22) };
const Q = { mcq: id(41), multi: id(42), fill: id(43), open: id(44), free: id(45), arabic: id(46), exam: id(47) };
const Z = { quiz: id(51), draft: id(52), groupTwo: id(53), exam: id(54), future: id(55) };
const SECRET = "SECRET-WHY";

const user = (userId: string) => ({ kind: "user", userId }) as const;
type Paper = { state: string; score?: number; questions: { id: string; options: { i: number; text: string }[]; answer?: unknown; earned?: number; response: unknown }[] };
let db: PGlite;

const rpc = async <T>(sql: string, params: unknown[] = []) => (await db.query<{ v: T }>(`select ${sql} as v`, params)).rows[0]!.v;
const asStudent = <T>(u: string, fn: () => Promise<T>) => as(db, user(u), fn);
const paper = (quiz: string) => rpc<Paper>("public.my_paper($1)", [quiz]);
const save = (quiz: string, answers: object, submit = false) => db.query("select public.save_answers($1, $2, $3)", [quiz, JSON.stringify(answers), submit]);
const state = async (student: string, quiz: string) =>
  (await db.query<{ state: string; score: string | null }>("select state, score from public.my_quizzes($1) where id = $2", [student, quiz])).rows[0];

beforeAll(async () => {
  db = await createTestDb();
  const question = (qid: string, type: string, options: string[], answer: object, edition = "en") =>
    `insert into public.questions (id, lesson_id, type, edition, stem, options, answer, explanation)
     select '${qid}', l.id, '${type}', '${edition}', 'Stem ${qid.slice(-2)}', '${JSON.stringify(options)}', '${JSON.stringify(answer)}', '${SECRET}'
     from public.lessons l join public.units u on u.id = l.unit_id join public.grade_levels g on g.id = u.grade_level_id where g.code = 'g11' and l.code = '2-1';`;
  await db.exec(`
    insert into auth.users (id) values ${Object.values(U).map((u) => `('${u}')`).join(",")};
    insert into public.profiles (user_id, role) values
      ('${U.teacher}','teacher'),('${U.a}','student'),('${U.b}','student'),('${U.c}','student'),('${U.parentA}','parent'),('${U.parentX}','parent');
    insert into public.groups (id, name, grade_level_id, edition, venue) select '${G.one}','One',id,'en','online' from public.grade_levels where code='g11';
    insert into public.groups (id, name, grade_level_id, edition, venue) select '${G.two}','Two',id,'en','offline' from public.grade_levels where code='g11';
    insert into public.students (id, display_name, grade_level_id, group_id, venue, edition) select '${S.a}','A',id,'${G.one}','online','en' from public.grade_levels where code='g11';
    insert into public.students (id, display_name, grade_level_id, group_id, venue, edition) select '${S.b}','B',id,'${G.two}','offline','en' from public.grade_levels where code='g11';
    insert into public.students (id, display_name, grade_level_id, group_id, venue, edition) select '${S.c}','C',id,null,'offline','en' from public.grade_levels where code='g10';
    insert into public.parents (id, phone_e164) values ('${P.a}','+201000000011'),('${P.x}','+201000000012');
    insert into public.guardianships (parent_id, student_id) values ('${P.a}','${S.a}');
    insert into public.account_links (user_id, subject_type, subject_id, method) values
      ('${U.a}','student','${S.a}','code'),('${U.b}','student','${S.b}','code'),('${U.c}','student','${S.c}','code'),
      ('${U.parentA}','parent','${P.a}','code'),('${U.parentX}','parent','${P.x}','code');
    ${question(Q.mcq, "mcq", ["w", "x", "RIGHT", "z"], { correct: [2] })}
    ${question(Q.multi, "multi", ["a", "b", "c", "d", "e"], { correct: [0, 2, 4] })}
    ${question(Q.fill, "fill", [], { accept: ["2", "اثنان"] })}
    ${question(Q.open, "open", [], {})}
    ${question(Q.free, "mcq", ["yes", "no"], { correct: [0] })}
    ${question(Q.arabic, "mcq", ["نعم", "لا"], { correct: [0] }, "ar")}
    ${question(Q.exam, "mcq", ["p", "q", "r"], { correct: [1] })}
    insert into public.quizzes (id, title, grade_level_id, duration_minutes, published_at, opens_at) select x.id::uuid, x.title, g.id, x.mins, x.pub, x.opens
      from public.grade_levels g, (values
        ('${Z.quiz}','Quiz',30::smallint, now(), now() - interval '1 hour'),
        ('${Z.draft}','Draft',null, null, now() - interval '1 hour'),
        ('${Z.groupTwo}','Two only',null, now(), now() - interval '1 hour'),
        ('${Z.exam}','Exam',10::smallint, now(), now() - interval '1 hour'),
        ('${Z.future}','Future',null, now(), now() + interval '1 day')) x(id, title, mins, pub, opens)
      where g.code='g11';
    insert into public.quiz_groups values ('${Z.groupTwo}','${G.two}');
    insert into public.quiz_questions (quiz_id, question_id, position, points) values
      ('${Z.quiz}','${Q.mcq}',1,2),('${Z.quiz}','${Q.multi}',2,1),('${Z.quiz}','${Q.fill}',3,1),('${Z.quiz}','${Q.open}',4,4),('${Z.exam}','${Q.exam}',1,1);
    insert into public.terms (lesson_id, term_en, term_ar) select l.id, 'Firewall', 'جدار حماية'
      from public.lessons l join public.units u on u.id = l.unit_id join public.grade_levels g on g.id = u.grade_level_id where g.code='g11' and l.code='2-1';
  `);
});
afterAll(async () => { await db.close(); });

describe("answers stay with the teacher", () => {
  it("nobody but the teacher reads questions, papers or quizzes directly", async () => {
    for (const u of [U.a, U.parentA])
      await asStudent(u, async () => {
        for (const t of ["questions", "quizzes", "quiz_questions", "quiz_groups", "attempts", "attempt_answers"])
          expect(await count(db, `select 1 from public.${t}`), t).toBe(0);
      });
    await as(db, user(U.teacher), async () => expect(await count(db, "select 1 from public.questions")).toBe(7));
  });

  it("the internal helpers are not callable", async () => {
    await asStudent(U.a, async () => {
      for (const call of [
        `app.finish_attempt('${id(1)}')`,
        `app.record_card('${S.a}','${Q.mcq}',true)`,
        `app.is_right('mcq','{}','{}')`,
        `app.can_practice('${S.a}','${Q.mcq}')`,
        `app.quiz_for('${Z.draft}','${S.a}')`,
      ])
        await expect(db.query(`select ${call}`), call).rejects.toThrow(/permission denied/);
      await expect(db.query("select public.release_quiz($1)", [Z.quiz])).rejects.toThrow(/only the teacher/);
      await expect(db.query("select public.collect_quiz($1)", [Z.quiz])).rejects.toThrow(/only the teacher/);
      await expect(db.query("select public.grade_answer($1, 1, '')", [id(1)])).rejects.toThrow(/only the teacher/);
    });
    await as(db, { kind: "anon" }, async () => {
      await expect(db.query("select public.practice_batch(null, false, 10)")).rejects.toThrow(/permission denied/);
      await expect(db.query("select public.my_paper($1)", [Z.quiz])).rejects.toThrow(/permission denied/);
    });
  });
});

describe("question rules", () => {
  it("rejects keys that point nowhere", async () => {
    for (const [type, options, answer] of [
      ["mcq", ["a", "b"], { correct: [2] }],
      ["mcq", ["a", "b"], { correct: [0, 1] }],
      ["mcq", ["a"], { correct: [0] }],
      ["multi", ["a", "b"], { correct: [] }],
      ["fill", [], { accept: [" "] }],
      ["fill", [], {}],
    ] as const)
      await expect(
        db.query("insert into public.questions (lesson_id, type, edition, stem, options, answer) select id, $1::public.question_type, 'en', 's', $2, $3 from public.lessons limit 1", [type, JSON.stringify(options), JSON.stringify(answer)]),
        JSON.stringify([type, options, answer]),
      ).rejects.toThrow(/question_answer_ok/);
  });
});

describe("practice", () => {
  it("offers only free questions of the student's own book and never the key", async () => {
    await asStudent(U.a, async () => {
      const batch = await rpc<{ id: string }[]>("public.practice_batch(null, false, 30)");
      expect(batch.map((q) => q.id)).toEqual([Q.free]); // the rest are in quizzes that are not released, or Arabic
      expect(JSON.stringify(batch)).not.toMatch(/SECRET|answer|correct/);
    });
    await asStudent(U.c, async () => expect(await rpc("public.practice_batch(null, false, 30)")).toEqual([]));
    await asStudent(U.parentA, async () => await expect(rpc("public.practice_batch(null, false, 30)")).rejects.toThrow(/only students/));
  });

  it("refuses to answer a question that sits in an open quiz", async () => {
    await asStudent(U.a, async () => {
      for (const q of [Q.mcq, Q.exam, Q.arabic]) await expect(rpc("public.answer_practice($1, '{\"pick\":[0]}')", [q])).rejects.toThrow(/not available/);
      expect(await rpc("public.my_mistakes()")).toEqual([]);
    });
  });

  it("a mistake returns after 1 day, then 3, then 7, then leaves the notebook", async () => {
    const answer = (pick: number) => asStudent(U.a, () => rpc<{ right: boolean; dueOn: string | null; explanation: string }>("public.answer_practice($1, $2)", [Q.free, JSON.stringify({ pick: [pick] })]));
    const wait = async () => (await db.query<{ d: number | null }>("select due_on - app.today() as d from public.practice_cards where student_id = $1", [S.a])).rows[0]!.d;
    const makeDue = () => db.query("update public.practice_cards set due_on = app.today() where student_id = $1", [S.a]);

    const wrong = await answer(1);
    expect(wrong).toMatchObject({ right: false, explanation: SECRET });
    expect(await wait()).toBe(1);
    await answer(0); // right, but early: the wait stands
    expect(await wait()).toBe(1);
    await makeDue();
    await asStudent(U.a, async () => expect(await rpc<unknown[]>("public.practice_batch(null, true, 30)")).toHaveLength(1));
    await answer(0);
    expect(await wait()).toBe(3);
    await makeDue();
    await answer(0);
    expect(await wait()).toBe(7);
    await makeDue();
    await answer(0);
    expect(await wait()).toBeNull();
    await asStudent(U.a, async () => {
      expect(await rpc("public.my_mistakes()")).toEqual([]);
      await db.query("select public.flag_guess($1)", [Q.free]); // a lucky guess goes back in
      expect(await rpc<unknown[]>("public.my_mistakes()")).toHaveLength(1);
      await expect(db.query("select public.flag_guess($1)", [Q.mcq])).rejects.toThrow(/not answered/);
    });
  });

  it("cards and days are private to the family", async () => {
    for (const [u, n] of [[U.a, 1], [U.parentA, 1], [U.b, 0], [U.parentX, 0]] as const)
      await asStudent(u, async () => {
        expect(await count(db, "select 1 from public.practice_cards")).toBe(n);
        expect(await count(db, "select 1 from public.practice_days")).toBe(n);
      });
    await asStudent(U.a, async () => {
      expect((await db.query("update public.practice_cards set last_correct = true")).affectedRows).toBe(0);
      await expect(db.query("insert into public.practice_days (student_id, day, answered) values ($1, '2026-01-01', 99)", [S.a])).rejects.toThrow(/row-level security/);
    });
    await asStudent(U.b, async () => await expect(db.query("select * from public.lesson_progress($1)", [S.a])).rejects.toThrow(/not found/));
    await asStudent(U.parentX, async () => await expect(db.query("select * from public.my_quizzes($1)", [S.a])).rejects.toThrow(/not found/));
  });

  it("term cards belong to the student's grade", async () => {
    const term = (await db.query<{ id: string }>("select id from public.terms")).rows[0]!.id;
    await asStudent(U.a, async () => {
      expect(await count(db, "select 1 from public.terms")).toBe(1);
      await db.query("select public.rate_term($1, true)", [term]);
      expect(await count(db, "select 1 from public.term_cards")).toBe(1);
    });
    await asStudent(U.c, async () => {
      expect(await count(db, "select 1 from public.terms")).toBe(0);
      await expect(db.query("select public.rate_term($1, true)", [term])).rejects.toThrow(/not available/);
    });
  });
});

describe("a quiz from start to result", () => {
  it("shows each student only quizzes meant for them", async () => {
    const mine = async (s: string) => (await db.query<{ title: string }>("select title from public.my_quizzes($1) order by title", [s])).rows.map((r) => r.title);
    await asStudent(U.a, async () => {
      expect(await mine(S.a)).toEqual(["Exam", "Future", "Quiz"]);
      for (const z of [Z.draft, Z.groupTwo]) await expect(rpc("public.start_quiz($1)", [z])).rejects.toThrow(/not found/);
      await expect(rpc("public.start_quiz($1)", [Z.future])).rejects.toThrow(/quiz_closed/);
      expect(await rpc("public.my_paper($1)", [Z.quiz])).toBeNull(); // no peeking before starting
    });
    await asStudent(U.b, async () => expect(await mine(S.b)).toEqual(["Exam", "Future", "Quiz", "Two only"]));
    await asStudent(U.c, async () => expect(await mine(S.c)).toEqual([]));
  });

  it("saves answers, grades on submit and tells the student nothing yet", async () => {
    await asStudent(U.a, async () => {
      const first = await rpc("public.start_quiz($1)", [Z.quiz]);
      expect(await rpc("public.start_quiz($1)", [Z.quiz])).toBe(first); // starting twice does not restart the clock
      const p = await paper(Z.quiz);
      expect(p.questions).toHaveLength(4);
      expect(JSON.stringify(p)).not.toMatch(/SECRET|answer|correct|score":\s*\d/);
      expect((await paper(Z.quiz)).questions).toEqual(p.questions); // same order every time
      const mcq = p.questions.find((q) => q.id === Q.mcq)!;
      const right = mcq.options.find((o) => o.text === "RIGHT")!.i;
      await save(Z.quiz, { [Q.mcq]: { pick: [right] } });
      await save(Z.quiz, { [Q.multi]: { pick: [4, 0, 2] }, [Q.fill]: { text: " ٢ " }, [Q.open]: { text: "Two different factors" }, [Q.exam]: { pick: [1] } });
      await expect(save(Z.quiz, { [Q.mcq]: { pick: [9] } })).rejects.toThrow(/invalid response/);
      await expect(save(Z.quiz, { [Q.mcq]: { pick: [0, 1] } })).rejects.toThrow(/invalid response/);
      await save(Z.quiz, {}, true);
      await save(Z.quiz, {}, true); // a repeated submit is harmless
      await expect(save(Z.quiz, { [Q.mcq]: { pick: [0] } })).rejects.toThrow(/quiz_submitted/);
      expect(await paper(Z.quiz)).toMatchObject({ state: "waiting" });
      expect(JSON.stringify(await paper(Z.quiz))).not.toMatch(/questions|score/);
      expect(await state(S.a, Z.quiz)).toMatchObject({ state: "waiting", score: null });
    });
    await asStudent(U.parentA, async () => {
      expect(await state(S.a, Z.quiz)).toMatchObject({ state: "waiting", score: null });
      expect(await rpc("public.my_paper($1)", [Z.quiz])).toBeNull();
    });
    expect((await db.query("select score::float, max_score::float, to_review from public.attempts where student_id = $1", [S.a])).rows).toEqual([{ score: 4, max_score: 8, to_review: 1 }]);
    expect(await count(db, "select 1 from public.attempt_answers")).toBe(4); // the exam question was ignored
  });

  it("the paper is frozen once somebody started", async () => {
    await as(db, user(U.teacher), async () => {
      await expect(db.query("delete from public.quiz_questions where quiz_id = $1", [Z.quiz])).rejects.toThrow(/quiz_started/);
      await expect(db.query("update public.questions set options = '[\"a\",\"b\"]', answer = '{\"correct\":[0]}' where id = $1", [Q.mcq])).rejects.toThrow(/question_in_use/);
    });
  });

  it("cannot be released while a written answer waits, then goes to student and parent together", async () => {
    await asStudent(U.b, async () => { await rpc("public.start_quiz($1)", [Z.quiz]); }); // still open when the teacher releases
    await as(db, user(U.teacher), async () => {
      expect(await rpc("public.release_quiz($1)", [Z.quiz])).toBe(false); // closed and collected, but not shown
      expect(await count(db, "select 1 from public.quizzes where id = $1 and results_released_at is null and closes_at <= now()", [Z.quiz])).toBe(1);
      expect(await count(db, "select 1 from public.attempts where quiz_id = $1 and submitted_at is null", [Z.quiz])).toBe(0);
      const open = (await db.query<{ id: string }>("select x.id from public.attempt_answers x join public.attempts a on a.id = x.attempt_id where a.student_id = $1 and x.question_id = $2", [S.a, Q.open])).rows[0]!.id;
      await expect(db.query("select public.grade_answer($1, 9, '')", [open])).rejects.toThrow(/check constraint/);
      await expect(db.query("select public.grade_answer($1, null, '')", [open])).rejects.toThrow(/points missing/);
      await db.query("select public.grade_answer($1, 3, 'Name both factors')", [open]);
      expect(await rpc("public.release_quiz($1)", [Z.quiz])).toBe(true);
      expect(await count(db, "select 1 from public.audit_log where entity = 'attempt_answers'")).toBe(1);
    });
    await asStudent(U.a, async () => {
      const p = await paper(Z.quiz);
      expect(p.state).toBe("released");
      expect(Number(p.score)).toBe(7);
      expect(p.questions.find((q) => q.id === Q.mcq)).toMatchObject({ answer: { correct: [2] }, explanation: SECRET, right: true });
    });
    await asStudent(U.parentA, async () => {
      expect(await state(S.a, Z.quiz)).toMatchObject({ state: "released", score: "7.00" });
      expect(await rpc("public.my_paper($1)", [Z.quiz])).toBeNull(); // parents see the score, not the key
    });
    await asStudent(U.b, async () => {
      expect(await state(S.b, Z.quiz)).toMatchObject({ state: "released", score: "0.00" });
      expect(await rpc<unknown[]>("public.my_mistakes()")).toHaveLength(3); // quiz mistakes land in the notebook
    });
  });

  it("nobody starts after release, and a corrected key corrects the grade", async () => {
    await db.query("insert into public.students (id, display_name, grade_level_id, group_id, venue, edition) select $1,'D',id,$2,'online','en' from public.grade_levels where code='g11'", [id(17), G.one]);
    await db.query("insert into auth.users (id) values ($1)", [id(7)]);
    await db.query("insert into public.profiles (user_id, role) values ($1,'student')", [id(7)]);
    await db.query("insert into public.account_links (user_id, subject_type, subject_id, method) values ($1,'student',$2,'code')", [id(7), id(17)]);
    await asStudent(id(7), async () => {
      expect(await state(id(17), Z.quiz)).toMatchObject({ state: "missed" });
      await expect(rpc("public.start_quiz($1)", [Z.quiz])).rejects.toThrow(/quiz_closed/);
    });
    await as(db, user(U.teacher), async () => { await db.query("update public.questions set answer = '{\"correct\":[0]}' where id = $1", [Q.mcq]); });
    await asStudent(U.a, async () => {
      expect(await state(S.a, Z.quiz)).toMatchObject({ score: "5.00" });
      expect((await rpc<{ id: string }[]>("public.my_mistakes()")).map((m) => m.id)).toContain(Q.mcq); // the notebook follows the key
    });
  });

  it("a released paper keeps back a question that another open quiz still asks", async () => {
    await db.query("insert into public.quiz_questions (quiz_id, question_id, position, points) values ($1, $2, 1, 1)", [Z.future, Q.fill]);
    await asStudent(U.a, async () => {
      const p = await paper(Z.quiz);
      const held = p.questions.find((q) => q.id === Q.fill)!;
      expect(held).toMatchObject({ held: true });
      for (const k of ["answer", "explanation", "right", "earned"]) expect(held).not.toHaveProperty(k);
      expect(p.questions.find((q) => q.id === Q.multi)).toHaveProperty("answer");
    });
    await as(db, user(U.teacher), async () => { await expect(db.query("update public.quiz_questions set quiz_id = $1 where quiz_id = $2 and question_id = $3", [Z.draft, Z.quiz, Q.multi])).rejects.toThrow(/quiz_started/); });
    await db.query("delete from public.quiz_questions where quiz_id = $1", [Z.future]);
  });

  it("after the deadline nothing more is saved and the paper hands itself in", async () => {
    await asStudent(U.a, async () => {
      await rpc("public.start_quiz($1)", [Z.exam]);
      await save(Z.exam, { [Q.exam]: { pick: [1] } });
    });
    await db.query("update public.attempts set started_at = now() - interval '1 hour', deadline_at = now() - interval '50 minutes' where quiz_id = $1", [Z.exam]);
    await asStudent(U.a, async () => {
      await expect(save(Z.exam, { [Q.exam]: { pick: [0] } })).rejects.toThrow(/quiz_closed/);
      // A late submit keeps the saved answer, not the late one, and says so.
      expect(await rpc("public.save_answers($1, $2, true)", [Z.exam, JSON.stringify({ [Q.exam]: { pick: [0] } })])).toBe(false);
      expect(await rpc("public.save_answers($1, $2, true)", [Z.exam, JSON.stringify({ [Q.exam]: { pick: [1] } })])).toBe(true);
      expect(await paper(Z.exam)).toMatchObject({ state: "waiting" });
      await expect(rpc("public.answer_practice($1, '{\"pick\":[0]}')", [Q.exam])).rejects.toThrow(/not available/);
    });
    expect((await db.query("select score::float from public.attempts where quiz_id = $1", [Z.exam])).rows).toEqual([{ score: 1 }]);
  });
});

describe("folding", () => {
  it.each([[" ٢ ", "2"], ["أحمد", "احمد"], ["Public   Key.", "public key"], ["مُفتاح", "مفتاح"]])("%s = %s", async (a, b) => {
    expect(await rpc("app.fold_text($1) = app.fold_text($2)", [a, b])).toBe(true);
  });
});

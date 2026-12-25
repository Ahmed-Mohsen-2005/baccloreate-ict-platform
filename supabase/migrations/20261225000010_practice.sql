-- Practice and quizzes. The rule behind every line: a student never receives an answer key before they
-- have earned it. `questions`, `quiz_questions` and `attempt_answers` are teacher-only tables; students go
-- through the functions below, which return only what is allowed at that moment.

create type public.question_type as enum ('mcq', 'multi', 'fill', 'open');
create type public.quiz_kind as enum ('quiz', 'homework', 'exam');

-- ───────────────────────────── text and answers ─────────────────────────────
-- Same folding as lib/search.ts: Arabic digits, hamza forms, diacritics, case and spacing do not decide a grade.
create or replace function app.fold_text(t text) returns text
language sql immutable set search_path = '' as $$
  select trim(both ' .' from regexp_replace(
    regexp_replace(
      translate(lower(coalesce(t, '')), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹أإآٱىئؤة', '01234567890123456789ااااييوه'),
      '[\u064B-\u065F\u0670\u0640]', '', 'g'),
    '\s+', ' ', 'g'));
$$;

-- options: ["text", …] · answer: {"correct":[0-based index, …]} for mcq/multi, {"accept":["text", …]} for fill, {} for open
create or replace function app.question_ok(p_type public.question_type, p_options jsonb, p_answer jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare n int; c int;
begin
  if jsonb_typeof(p_options) <> 'array' or jsonb_typeof(p_answer) <> 'object' then return false; end if;
  n := jsonb_array_length(p_options);
  if p_type in ('mcq', 'multi') then
    if n not between 2 and 6 or jsonb_typeof(p_answer -> 'correct') is distinct from 'array' then return false; end if;
    c := jsonb_array_length(p_answer -> 'correct');
    if c < 1 or (p_type = 'mcq' and c <> 1) then return false; end if;
    return not exists (
      select 1 from jsonb_array_elements(p_answer -> 'correct') e
      where jsonb_typeof(e) <> 'number' or e::text !~ '^[0-9]$' or e::text::int >= n);
  elsif p_type = 'fill' then
    if jsonb_typeof(p_answer -> 'accept') is distinct from 'array' then return false; end if;
    return exists (select 1 from jsonb_array_elements_text(p_answer -> 'accept') a where app.fold_text(a) <> '')
       and not exists (select 1 from jsonb_array_elements_text(p_answer -> 'accept') a where app.fold_text(a) = '');
  end if;
  return true;
end $$;

-- Accepts only {"pick":[…]} or {"text":"…"} and stores it in one tidy form. Null = left blank.
create or replace function app.clean_response(p_type public.question_type, p_options jsonb, p_response jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare picks int[]; v text;
begin
  if p_response is null or jsonb_typeof(p_response) <> 'object' then return null; end if;
  if p_type in ('mcq', 'multi') then
    if jsonb_typeof(p_response -> 'pick') is distinct from 'array' then return null; end if;
    if jsonb_array_length(p_response -> 'pick') > 6 or exists (
      select 1 from jsonb_array_elements(p_response -> 'pick') e where jsonb_typeof(e) <> 'number' or e::text !~ '^[0-9]$'
    ) then
      raise exception 'invalid response' using errcode = '22023';
    end if;
    select array_agg(distinct e::text::int order by e::text::int) into picks from jsonb_array_elements(p_response -> 'pick') e;
    if picks is null then return null; end if;
    if picks[array_length(picks, 1)] >= jsonb_array_length(p_options) or (p_type = 'mcq' and array_length(picks, 1) > 1) then
      raise exception 'invalid response' using errcode = '22023';
    end if;
    return jsonb_build_object('pick', to_jsonb(picks));
  end if;
  v := trim(left(coalesce(p_response ->> 'text', ''), case when p_type = 'open' then 3000 else 200 end));
  return case when v = '' then null else jsonb_build_object('text', v) end;
end $$;

create or replace function app.is_right(p_type public.question_type, p_answer jsonb, p_response jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when p_response is null then false
    when p_type in ('mcq', 'multi') then
      (select array_agg(distinct e::int order by e::int) from jsonb_array_elements_text(p_response -> 'pick') e)
      = (select array_agg(distinct e::int order by e::int) from jsonb_array_elements_text(p_answer -> 'correct') e)
    when p_type = 'fill' then
      exists (select 1 from jsonb_array_elements_text(p_answer -> 'accept') a where app.fold_text(a) = app.fold_text(p_response ->> 'text'))
    end;
$$;

-- ───────────────────────────── tables ─────────────────────────────
create table public.questions (
  id           uuid primary key default gen_random_uuid(),
  lesson_id    uuid not null references public.lessons (id) on delete restrict,
  topic_id     uuid references public.topics (id) on delete set null,
  style_id     uuid references public.question_styles (id) on delete set null,
  type         public.question_type not null,
  edition      public.edition not null,
  stem         text not null check (length(trim(stem)) between 1 and 3000),
  options      jsonb not null default '[]',
  answer       jsonb not null default '{}',
  explanation  text check (length(explanation) <= 3000),
  difficulty   smallint not null default 2 check (difficulty between 1 and 3),
  seconds      smallint not null default 60 check (seconds between 5 and 1800),
  practice     boolean not null default true,   -- may appear in free practice
  archived_at  timestamptz,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint question_answer_ok check (app.question_ok(type, options, answer))
);
create index questions_lesson_idx on public.questions (lesson_id) where archived_at is null;
create index questions_topic_idx on public.questions (topic_id);
create index questions_style_idx on public.questions (style_id);

create table public.terms (
  id             uuid primary key default gen_random_uuid(),
  lesson_id      uuid not null references public.lessons (id) on delete cascade,
  term_en        text not null check (length(trim(term_en)) between 1 and 200),
  term_ar        text check (length(term_ar) <= 200),
  definition_en  text check (length(definition_en) <= 1000),
  definition_ar  text check (length(definition_ar) <= 1000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (lesson_id, term_en),
  check (coalesce(trim(term_ar), '') || coalesce(trim(definition_en), '') || coalesce(trim(definition_ar), '') <> '')
);

create table public.quizzes (
  id                   uuid primary key default gen_random_uuid(),
  kind                 public.quiz_kind not null default 'quiz',
  title                text not null check (length(trim(title)) between 1 and 200),
  grade_level_id       uuid not null references public.grade_levels (id) on delete cascade,
  edition              public.edition,                 -- null = both editions
  opens_at             timestamptz not null default now(),
  closes_at            timestamptz check (closes_at > opens_at),
  duration_minutes     smallint check (duration_minutes between 1 and 300),
  shuffle              boolean not null default true,
  published_at         timestamptz,                    -- null = draft, only teachers see it
  results_released_at  timestamptz,                    -- null = nobody but teachers sees a score or an answer
  created_by           uuid references auth.users (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index quizzes_grade_idx on public.quizzes (grade_level_id, opens_at desc);

-- Empty = every group of the grade; rows = only those groups (same rule as material_groups).
create table public.quiz_groups (
  quiz_id   uuid not null references public.quizzes (id) on delete cascade,
  group_id  uuid not null references public.groups (id) on delete cascade,
  primary key (quiz_id, group_id)
);
create index quiz_groups_group_idx on public.quiz_groups (group_id);

create table public.quiz_questions (
  quiz_id      uuid not null references public.quizzes (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete restrict,
  position     smallint not null default 0,
  points       numeric(5, 2) not null default 1 check (points > 0 and points <= 100),
  primary key (quiz_id, question_id)
);
create index quiz_questions_question_idx on public.quiz_questions (question_id);

create table public.attempts (
  id            uuid primary key default gen_random_uuid(),
  quiz_id       uuid not null references public.quizzes (id) on delete restrict,
  student_id    uuid not null references public.students (id) on delete cascade,
  started_at    timestamptz not null default now(),
  deadline_at   timestamptz,
  submitted_at  timestamptz,
  score         numeric(7, 2),
  max_score     numeric(7, 2),
  to_review     smallint not null default 0,          -- written answers still waiting for the teacher
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (quiz_id, student_id)
);
create index attempts_student_idx on public.attempts (student_id);

create table public.attempt_answers (
  id           uuid primary key default gen_random_uuid(),
  attempt_id   uuid not null references public.attempts (id) on delete cascade,
  question_id  uuid not null references public.questions (id) on delete restrict,
  response     jsonb,
  max_points   numeric(5, 2) not null,
  points       numeric(5, 2) check (points >= 0 and points <= max_points),
  correct      boolean,
  by_teacher   boolean not null default false,
  note         text check (length(note) <= 500),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (attempt_id, question_id)
);
create index attempt_answers_question_idx on public.attempt_answers (question_id);

-- The mistakes notebook and the mastery map share one row per student and question.
-- box 0 → 1 → 2 → 3: a mistake returns after 1 day, then 3, then 7, then leaves the notebook (due_on null).
create table public.practice_cards (
  student_id    uuid not null references public.students (id) on delete cascade,
  question_id   uuid not null references public.questions (id) on delete cascade,
  box           smallint not null check (box between 0 and 3),
  due_on        date,
  last_correct  boolean not null,
  seen          int not null default 1,
  wrong         int not null default 0,
  updated_at    timestamptz not null default now(),
  primary key (student_id, question_id)
);
create index practice_cards_question_idx on public.practice_cards (question_id);

create table public.term_cards (
  student_id  uuid not null references public.students (id) on delete cascade,
  term_id     uuid not null references public.terms (id) on delete cascade,
  box         smallint not null check (box between 0 and 4),
  due_on      date not null,
  updated_at  timestamptz not null default now(),
  primary key (student_id, term_id)
);
create index term_cards_term_idx on public.term_cards (term_id);

create table public.practice_days (
  student_id  uuid not null references public.students (id) on delete cascade,
  day         date not null,
  answered    int not null default 0,
  correct     int not null default 0,
  primary key (student_id, day)
);

do $$
declare t text;
begin
  foreach t in array array['questions', 'terms', 'quizzes', 'attempts', 'attempt_answers'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function app.touch_updated_at()', t);
  end loop;
  foreach t in array array['questions', 'terms', 'quizzes', 'quiz_groups', 'quiz_questions', 'attempts', 'attempt_answers',
    'practice_cards', 'term_cards', 'practice_days'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using (app.is_teacher()) with check (app.is_teacher())', t);
  end loop;
end $$;

-- What a family may read directly. No answer key, no unreleased score.
create policy member_read on public.terms for select to authenticated
  using (exists (
    select 1 from public.lessons l join public.units u on u.id = l.unit_id
    where l.id = lesson_id and u.grade_level_id in (select app.my_grade_ids())));
create policy family_read on public.practice_cards for select to authenticated using (student_id in (select app.my_student_ids()));
create policy family_read on public.term_cards for select to authenticated using (student_id in (select app.my_student_ids()));
create policy family_read on public.practice_days for select to authenticated using (student_id in (select app.my_student_ids()));

-- ───────────────────────────── guards ─────────────────────────────
-- Stored answers are option positions, so a question somebody answered keeps its type and number of options.
create or replace function app.guard_question() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.type <> old.type or jsonb_array_length(new.options) <> jsonb_array_length(old.options))
     and exists (select 1 from public.attempt_answers a where a.question_id = old.id) then
    raise exception 'question_in_use' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger guard_question before update of type, options on public.questions for each row execute function app.guard_question();

-- Once a student has started, everyone gets the same paper.
create or replace function app.guard_quiz_questions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Both sides count: moving a question from a started quiz to another one is a removal too.
  if exists (select 1 from public.attempts a where a.quiz_id in (new.quiz_id, old.quiz_id)) then
    raise exception 'quiz_started' using errcode = '22023';
  end if;
  return coalesce(new, old);
end $$;
create trigger guard_quiz_questions before insert or update or delete on public.quiz_questions
  for each row execute function app.guard_quiz_questions();

create or replace function app.attempt_deadline(p_started timestamptz, p_closes timestamptz, p_minutes smallint) returns timestamptz
language sql immutable set search_path = '' as $$ select least(p_closes, p_started + make_interval(mins => p_minutes)) $$;
-- least() ignores nulls: no closing time and no duration means no deadline.

create or replace function app.move_deadlines() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.attempts set deadline_at = app.attempt_deadline(started_at, new.closes_at, new.duration_minutes)
  where quiz_id = new.id and submitted_at is null;
  return null;
end $$;
create trigger move_deadlines after update of closes_at, duration_minutes on public.quizzes
  for each row execute function app.move_deadlines();

-- ───────────────────────────── grading ─────────────────────────────
create or replace function app.total_attempt(p_attempt uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Two teachers grading the same paper take turns, so the second total counts the first grade too.
  perform 1 from public.attempts where id = p_attempt for update;
  update public.attempts a set score = t.score, max_score = t.max_score, to_review = t.waiting
  from (select coalesce(sum(points), 0) score, sum(max_points) max_score, count(*) filter (where points is null) waiting
        from public.attempt_answers where attempt_id = p_attempt) t
  where a.id = p_attempt;
end $$;

create or replace function app.finish_attempt(p_attempt uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.attempts;
begin
  select * into a from public.attempts where id = p_attempt for update;
  if not found or a.submitted_at is not null then return; end if;

  insert into public.attempt_answers (attempt_id, question_id, max_points)
  select a.id, qq.question_id, qq.points from public.quiz_questions qq where qq.quiz_id = a.quiz_id
  on conflict (attempt_id, question_id) do nothing;

  update public.attempt_answers x
  set correct = case when q.type = 'open' and x.response is not null then null else app.is_right(q.type, q.answer, x.response) end,
      points = case when q.type = 'open' and x.response is not null then null
                    when app.is_right(q.type, q.answer, x.response) then x.max_points else 0 end
  from public.questions q where q.id = x.question_id and x.attempt_id = a.id;

  update public.attempts set submitted_at = least(now(), coalesce(deadline_at, now())) where id = a.id;
  perform app.total_attempt(a.id);
end $$;

-- A corrected answer key corrects every grade that used it, except those a teacher set by hand.
create or replace function app.regrade_question() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if new.type = 'open' or new.answer = old.answer then return null; end if;
  for r in
    update public.attempt_answers x
    set correct = app.is_right(new.type, new.answer, x.response),
        points = case when app.is_right(new.type, new.answer, x.response) then x.max_points else 0 end
    from public.attempts a
    where a.id = x.attempt_id and a.submitted_at is not null and x.question_id = new.id and not x.by_teacher
    returning x.attempt_id, a.student_id, a.quiz_id, x.correct
  loop
    perform app.total_attempt(r.attempt_id);
    -- The notebook follows, once the results are out: a mistake that was none leaves it, a lucky one enters it.
    update public.practice_cards c
    set last_correct = r.correct, box = case when r.correct then 3 else 0 end, due_on = case when r.correct then null else app.today() + 1 end, updated_at = now()
    where c.student_id = r.student_id and c.question_id = new.id and c.last_correct <> r.correct
      and exists (select 1 from public.quizzes z where z.id = r.quiz_id and z.results_released_at is not null);
  end loop;
  return null;
end $$;
create trigger regrade_question after update of answer on public.questions for each row execute function app.regrade_question();

create trigger audit_teacher_grade after update of points on public.attempt_answers
  for each row when (new.by_teacher) execute function app.audit_row();

create or replace function app.grade_answer(p_answer uuid, p_points numeric, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_attempt uuid;
begin
  if not app.is_teacher() then raise exception 'only the teacher can grade' using errcode = '42501'; end if;
  if p_points is null then raise exception 'points missing' using errcode = '22023'; end if;
  update public.attempt_answers x
  set points = p_points, correct = (p_points = x.max_points), by_teacher = true, note = nullif(trim(p_note), '')
  from public.attempts a
  where x.id = p_answer and a.id = x.attempt_id and a.submitted_at is not null
  returning x.attempt_id into v_attempt;
  if v_attempt is null then raise exception 'answer not found' using errcode = '22023'; end if;
  perform app.total_attempt(v_attempt);
end $$;

-- ───────────────────────────── practice cards ─────────────────────────────
create or replace function app.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Africa/Cairo')::date $$;

create or replace function app.record_card(p_student uuid, p_question uuid, p_right boolean) returns public.practice_cards
language sql security definer set search_path = '' as $$
  insert into public.practice_cards as c (student_id, question_id, box, due_on, last_correct, wrong)
  values (p_student, p_question, case when p_right then 3 else 0 end, case when p_right then null else app.today() + 1 end,
          p_right, case when p_right then 0 else 1 end)
  on conflict (student_id, question_id) do update set
    box = case when not p_right then 0 when c.due_on is null then 3 when c.due_on <= app.today() then c.box + 1 else c.box end,
    due_on = case when not p_right then app.today() + 1
                  when c.due_on is null then null
                  when c.due_on > app.today() then c.due_on           -- early practice does not skip the wait
                  when c.box = 0 then app.today() + 3
                  when c.box = 1 then app.today() + 7 end,
    last_correct = p_right, seen = c.seen + 1, wrong = c.wrong + case when p_right then 0 else 1 end, updated_at = now()
  returning *;
$$;

create or replace function app.count_day(p_student uuid, p_right boolean) returns void
language sql security definer set search_path = '' as $$
  insert into public.practice_days as d (student_id, day, answered, correct) values (p_student, app.today(), 1, p_right::int)
  on conflict (student_id, day) do update set answered = d.answered + 1, correct = d.correct + excluded.correct;
$$;

-- A question inside a quiz whose results are not out yet never shows up in practice: that would hand out its answer.
create or replace function app.can_practice(p_student uuid, p_question uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.questions q
    join public.lessons l on l.id = q.lesson_id
    join public.units u on u.id = l.unit_id
    join public.students s on s.id = p_student and s.grade_level_id = u.grade_level_id and s.edition = q.edition
    where q.id = p_question and q.practice and q.archived_at is null and q.type <> 'open'
      and not exists (
        select 1 from public.quiz_questions qq join public.quizzes z on z.id = qq.quiz_id
        where qq.question_id = q.id and z.results_released_at is null));
$$;

-- The public face of a question. `p_seed` fixes the option order for one paper; null keeps the teacher's order.
create or replace function app.question_face(q public.questions, p_seed text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', q.id, 'type', q.type, 'stem', q.stem, 'lessonId', q.lesson_id, 'dir', case q.edition when 'ar' then 'rtl' else 'ltr' end,
    'options', coalesce((
      select jsonb_agg(jsonb_build_object('i', o.n - 1, 'text', o.v)
        order by case when p_seed is not null and jsonb_array_length(q.options) > 2 then md5(p_seed || q.id::text || o.n::text) end, o.n)
      from jsonb_array_elements_text(q.options) with ordinality o(v, n)), '[]'::jsonb));
$$;

create or replace function app.practice_batch(p_lessons uuid[], p_due boolean, p_limit int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id();
begin
  if v_student is null then raise exception 'only students can practise' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(app.question_face(b.q, null) order by b.rank, b.r)
    from (
      select q, case when c.question_id is null then 1 when c.last_correct then 2 else 0 end as rank, random() as r
      from public.questions q
      left join public.practice_cards c on c.question_id = q.id and c.student_id = v_student
      where (p_lessons is null or q.lesson_id = any (p_lessons))
        and (not p_due or c.due_on <= app.today())
        and app.can_practice(v_student, q.id)
      order by rank, r limit least(greatest(p_limit, 1), 30)
    ) b), '[]'::jsonb);
end $$;

create or replace function app.answer_practice(p_question uuid, p_response jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := app.current_student_id();
  q public.questions;
  v_response jsonb;
  v_right boolean;
  c public.practice_cards;
begin
  if v_student is null or not app.can_practice(v_student, p_question) then
    raise exception 'question not available' using errcode = '42501';
  end if;
  select * into q from public.questions where id = p_question;
  v_response := app.clean_response(q.type, q.options, p_response);
  if v_response is null then raise exception 'empty response' using errcode = '22023'; end if;
  v_right := app.is_right(q.type, q.answer, v_response);
  c := app.record_card(v_student, q.id, v_right);
  perform app.count_day(v_student, v_right);
  return jsonb_build_object('right', v_right, 'answer', q.answer, 'explanation', q.explanation, 'dueOn', c.due_on);
end $$;

-- "I was guessing": a lucky answer goes to the notebook too. Only for a question already answered.
create or replace function app.flag_guess(p_question uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.practice_cards set box = 0, due_on = app.today() + 1, last_correct = false, updated_at = now()
  where student_id = app.current_student_id() and question_id = p_question;
  if not found then raise exception 'question not answered' using errcode = '22023'; end if;
end $$;

create or replace function app.rate_term(p_term uuid, p_knew boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id();
begin
  if v_student is null or not exists (
    select 1 from public.terms t join public.lessons l on l.id = t.lesson_id join public.units u on u.id = l.unit_id
    where t.id = p_term and u.grade_level_id in (select app.my_grade_ids())) then
    raise exception 'term not available' using errcode = '42501';
  end if;
  insert into public.term_cards as c (student_id, term_id, box, due_on)
  values (v_student, p_term, p_knew::int, app.today() + case when p_knew then 3 else 1 end)
  on conflict (student_id, term_id) do update set
    box = case when not p_knew then 0 when c.due_on <= app.today() then least(c.box + 1, 4) else c.box end,
    due_on = case when not p_knew then app.today() + 1
                  when c.due_on > app.today() then c.due_on
                  else app.today() + (array[3, 7, 14, 30, 30])[c.box + 1] end,
    updated_at = now();
  perform app.count_day(v_student, p_knew);
end $$;

-- The notebook: every mistake that has not come right three times yet. The student has already seen these answers.
create or replace function app.my_mistakes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id();
begin
  if v_student is null then raise exception 'only students have a notebook' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(app.question_face(q, null) || jsonb_build_object('answer', q.answer, 'explanation', q.explanation, 'box', c.box, 'dueOn', c.due_on, 'wrong', c.wrong)
      order by c.due_on, c.updated_at)
    from public.practice_cards c join public.questions q on q.id = c.question_id
    where c.student_id = v_student and c.due_on is not null and app.can_practice(v_student, q.id)), '[]'::jsonb);
end $$;

-- Known questions out of all questions, per lesson. Real answers only.
create or replace function app.lesson_progress(p_student uuid) returns table (lesson_id uuid, total int, known int, seen int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (app.is_teacher() or p_student in (select app.my_student_ids())) then
    raise exception 'student not found' using errcode = '42501';
  end if;
  return query
    select q.lesson_id, count(*)::int, count(*) filter (where c.last_correct)::int, count(c.question_id)::int
    from public.questions q
    left join public.practice_cards c on c.question_id = q.id and c.student_id = p_student
    where app.can_practice(p_student, q.id)
    group by q.lesson_id;
end $$;

-- ───────────────────────────── taking a quiz ─────────────────────────────
create or replace function app.quiz_for(p_quiz uuid, p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.quizzes z join public.students s on s.id = p_student
    where z.id = p_quiz and z.published_at is not null
      and (exists (select 1 from public.attempts a where a.quiz_id = z.id and a.student_id = s.id)
        or (z.grade_level_id = s.grade_level_id and (z.edition is null or z.edition = s.edition)
          and (not exists (select 1 from public.quiz_groups g where g.quiz_id = z.id)
            or exists (select 1 from public.quiz_groups g where g.quiz_id = z.id and g.group_id = s.group_id)))));
$$;

create or replace function app.my_quizzes(p_student uuid)
returns table (id uuid, kind public.quiz_kind, title text, opens_at timestamptz, closes_at timestamptz, duration_minutes smallint,
  questions int, state text, deadline_at timestamptz, submitted_at timestamptz, score numeric, max_score numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (app.is_teacher() or p_student in (select app.my_student_ids())) then
    raise exception 'student not found' using errcode = '42501';
  end if;
  return query
    select z.id, z.kind, z.title, z.opens_at, z.closes_at, z.duration_minutes,
      (select count(*)::int from public.quiz_questions qq where qq.quiz_id = z.id),
      case
        when a.submitted_at is not null and z.results_released_at is not null then 'released'
        when a.submitted_at is not null or a.deadline_at <= now() then 'waiting'
        when a.id is not null then 'started'
        when z.opens_at > now() then 'upcoming'
        when z.results_released_at is not null or z.closes_at <= now() then 'missed'
        else 'open' end,
      a.deadline_at, a.submitted_at,
      case when z.results_released_at is not null then a.score end,
      case when z.results_released_at is not null then a.max_score end
    from public.quizzes z left join public.attempts a on a.quiz_id = z.id and a.student_id = p_student
    where app.quiz_for(z.id, p_student)
    order by coalesce(z.closes_at, z.opens_at) desc limit 60;
end $$;

create or replace function app.start_quiz(p_quiz uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id(); z public.quizzes; v_attempt uuid;
begin
  if v_student is null or not app.quiz_for(p_quiz, v_student) then raise exception 'quiz not found' using errcode = '42501'; end if;
  select a.id into v_attempt from public.attempts a where a.quiz_id = p_quiz and a.student_id = v_student;
  if v_attempt is not null then return v_attempt; end if;
  -- Shares a lock with release_quiz(), so nobody can start while the results are going out.
  select * into z from public.quizzes where id = p_quiz for share;
  if z.results_released_at is not null or now() < z.opens_at or now() >= z.closes_at then
    raise exception 'quiz_closed' using errcode = '22023';
  end if;
  insert into public.attempts (quiz_id, student_id, deadline_at)
  values (p_quiz, v_student, app.attempt_deadline(now(), z.closes_at, z.duration_minutes))
  on conflict (quiz_id, student_id) do nothing;
  select a.id into v_attempt from public.attempts a where a.quiz_id = p_quiz and a.student_id = v_student;
  return v_attempt;
end $$;

-- Saves any number of answers at once: {"<question id>": {"pick":[1]} | {"text":"…"} | null}. 15 seconds of grace for a slow phone.
-- False means the paper is in, but without some of these answers: they came after the time was up.
create or replace function app.save_answers(p_quiz uuid, p_answers jsonb, p_submit boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a public.attempts;
begin
  select * into a from public.attempts where quiz_id = p_quiz and student_id = app.current_student_id() for update;
  if not found then raise exception 'quiz not started' using errcode = '42501'; end if;
  if a.submitted_at is not null then
    -- A repeated submit from a bad connection is not an error.
    if not p_submit then raise exception 'quiz_submitted' using errcode = '22023'; end if;
  elsif a.deadline_at is null or now() <= a.deadline_at + interval '15 seconds' then
    insert into public.attempt_answers as x (attempt_id, question_id, max_points, response)
    select a.id, q.id, qq.points, app.clean_response(q.type, q.options, p_answers -> q.id::text)
    from public.quiz_questions qq join public.questions q on q.id = qq.question_id
    where qq.quiz_id = p_quiz and coalesce(p_answers, '{}'::jsonb) ? q.id::text
    on conflict (attempt_id, question_id) do update set response = excluded.response;
  elsif not p_submit then
    raise exception 'quiz_closed' using errcode = '22023';
  end if;
  if p_submit then perform app.finish_attempt(a.id); end if;
  return not exists (
    select 1 from public.quiz_questions qq join public.questions q on q.id = qq.question_id
    left join public.attempt_answers x on x.attempt_id = a.id and x.question_id = q.id
    where qq.quiz_id = p_quiz and coalesce(p_answers, '{}'::jsonb) ? q.id::text
      and app.clean_response(q.type, q.options, p_answers -> q.id::text) is distinct from x.response);
end $$;

-- What the student may see of their own paper right now.
create or replace function app.my_paper(p_quiz uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare a public.attempts; z public.quizzes; v_released boolean;
begin
  select * into a from public.attempts where quiz_id = p_quiz and student_id = app.current_student_id();
  if not found then return null; end if;
  if a.submitted_at is null and a.deadline_at + interval '15 seconds' < now() then
    perform app.finish_attempt(a.id);
    select * into a from public.attempts where id = a.id;
  end if;
  select * into z from public.quizzes where id = p_quiz;
  v_released := z.results_released_at is not null and a.submitted_at is not null;
  if a.submitted_at is not null and not v_released then
    return jsonb_build_object('state', 'waiting', 'submittedAt', a.submitted_at);
  end if;
  return jsonb_build_object(
    'state', case when v_released then 'released' else 'open' end, 'now', now(), 'deadlineAt', a.deadline_at, 'submittedAt', a.submitted_at,
    'score', case when v_released then a.score end, 'maxScore', case when v_released then a.max_score end,
    'questions', coalesce((
      select jsonb_agg(
        app.question_face(q, case when z.shuffle then a.id::text end) || jsonb_build_object('points', qq.points, 'response', x.response)
        || case when not v_released then '{}'::jsonb
                -- The same question is waiting in another quiz: its answer stays back until that one is out too.
                when exists (select 1 from public.quiz_questions o join public.quizzes oz on oz.id = o.quiz_id
                             where o.question_id = q.id and oz.results_released_at is null) then jsonb_build_object('held', true)
                else jsonb_build_object('answer', q.answer, 'explanation', q.explanation, 'earned', x.points, 'right', x.correct, 'note', x.note) end
        order by case when z.shuffle then md5(a.id::text || q.id::text) end, qq.position)
      from public.quiz_questions qq join public.questions q on q.id = qq.question_id
      left join public.attempt_answers x on x.attempt_id = a.id and x.question_id = q.id
      where qq.quiz_id = p_quiz), '[]'::jsonb));
end $$;

-- ───────────────────────────── teacher steps ─────────────────────────────
-- Hands in papers whose time ran out while the phone was closed.
create or replace function app.collect_quiz(p_quiz uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_teacher() then raise exception 'only the teacher can collect papers' using errcode = '42501'; end if;
  perform app.finish_attempt(a.id) from public.attempts a
  where a.quiz_id = p_quiz and a.submitted_at is null and a.deadline_at + interval '15 seconds' < now();
end $$;

-- Closes the quiz, collects every open paper, then shows scores and answers to students and parents together.
-- False means the quiz is closed and collected, but written answers still wait for a grade, so nothing was shown.
create or replace function app.release_quiz(p_quiz uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare z public.quizzes;
begin
  if not app.is_teacher() then raise exception 'only the teacher can release results' using errcode = '42501'; end if;
  select * into z from public.quizzes where id = p_quiz for update;
  if not found or z.published_at is null or z.opens_at > now() then raise exception 'quiz not open yet' using errcode = '22023'; end if;
  if z.results_released_at is not null then return true; end if;
  perform app.finish_attempt(a.id) from public.attempts a where a.quiz_id = p_quiz and a.submitted_at is null;
  update public.quizzes set closes_at = greatest(least(closes_at, now()), opens_at + interval '1 microsecond') where id = p_quiz;
  if exists (select 1 from public.attempts a where a.quiz_id = p_quiz and a.to_review > 0) then return false; end if;
  update public.quizzes set results_released_at = now() where id = p_quiz;
  -- Quiz mistakes join the notebook now, not earlier: a filling map would give the results away.
  perform app.record_card(a.student_id, x.question_id, x.correct)
  from public.attempts a join public.attempt_answers x on x.attempt_id = a.id join public.questions q on q.id = x.question_id
  where a.quiz_id = p_quiz and q.type <> 'open' and x.correct is not null;
  return true;
end $$;

-- ───────────────────────────── who may call what ─────────────────────────────
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' and p.proname in ('fold_text', 'question_ok', 'clean_response', 'is_right', 'guard_question', 'guard_quiz_questions',
      'attempt_deadline', 'move_deadlines', 'total_attempt', 'finish_attempt', 'regrade_question', 'grade_answer', 'today', 'record_card', 'count_day',
      'can_practice', 'question_face', 'practice_batch', 'answer_practice', 'flag_guess', 'rate_term', 'my_mistakes', 'lesson_progress', 'quiz_for',
      'my_quizzes', 'start_quiz', 'save_answers', 'my_paper', 'collect_quiz', 'release_quiz')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    -- The check constraint on `questions` runs as the teacher, so its helpers stay callable; they read no data.
    if f.proname in ('fold_text', 'question_ok', 'grade_answer', 'practice_batch', 'answer_practice', 'flag_guess', 'rate_term', 'my_mistakes',
      'lesson_progress', 'my_quizzes', 'start_quiz', 'save_answers', 'my_paper', 'collect_quiz', 'release_quiz') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
grant execute on function app.fold_text(text), app.question_ok(public.question_type, jsonb, jsonb) to service_role;

create or replace function public.grade_answer(p_answer uuid, p_points numeric, p_note text) returns void
language sql security invoker set search_path = '' as $$ select app.grade_answer(p_answer, p_points, p_note) $$;
create or replace function public.practice_batch(p_lessons uuid[], p_due boolean, p_limit int) returns jsonb
language sql security invoker set search_path = '' as $$ select app.practice_batch(p_lessons, p_due, p_limit) $$;
create or replace function public.answer_practice(p_question uuid, p_response jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select app.answer_practice(p_question, p_response) $$;
create or replace function public.flag_guess(p_question uuid) returns void
language sql security invoker set search_path = '' as $$ select app.flag_guess(p_question) $$;
create or replace function public.rate_term(p_term uuid, p_knew boolean) returns void
language sql security invoker set search_path = '' as $$ select app.rate_term(p_term, p_knew) $$;
create or replace function public.my_mistakes() returns jsonb
language sql security invoker set search_path = '' as $$ select app.my_mistakes() $$;
create or replace function public.lesson_progress(p_student uuid) returns table (lesson_id uuid, total int, known int, seen int)
language sql security invoker set search_path = '' as $$ select * from app.lesson_progress(p_student) $$;
create or replace function public.my_quizzes(p_student uuid)
returns table (id uuid, kind public.quiz_kind, title text, opens_at timestamptz, closes_at timestamptz, duration_minutes smallint,
  questions int, state text, deadline_at timestamptz, submitted_at timestamptz, score numeric, max_score numeric)
language sql security invoker set search_path = '' as $$ select * from app.my_quizzes(p_student) $$;
create or replace function public.start_quiz(p_quiz uuid) returns uuid
language sql security invoker set search_path = '' as $$ select app.start_quiz(p_quiz) $$;
create or replace function public.save_answers(p_quiz uuid, p_answers jsonb, p_submit boolean) returns boolean
language sql security invoker set search_path = '' as $$ select app.save_answers(p_quiz, p_answers, p_submit) $$;
create or replace function public.my_paper(p_quiz uuid) returns jsonb
language sql security invoker set search_path = '' as $$ select app.my_paper(p_quiz) $$;
create or replace function public.collect_quiz(p_quiz uuid) returns void
language sql security invoker set search_path = '' as $$ select app.collect_quiz(p_quiz) $$;
create or replace function public.release_quiz(p_quiz uuid) returns boolean
language sql security invoker set search_path = '' as $$ select app.release_quiz(p_quiz) $$;

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('grade_answer', 'practice_batch', 'answer_practice', 'flag_guess', 'rate_term', 'my_mistakes',
      'lesson_progress', 'my_quizzes', 'start_quiz', 'save_answers', 'my_paper', 'collect_quiz', 'release_quiz')
  loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;

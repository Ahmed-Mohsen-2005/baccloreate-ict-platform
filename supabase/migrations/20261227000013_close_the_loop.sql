-- Closing the loop after every class (docs/V5-BUILD-PROMPT.md, release A): the weekly report a parent opens without
-- signing in, a student's private question, live rounds during a class, and a parent's absence notice.

-- ───────────────────────── tables ─────────────────────────
-- One report per student and week (starting Saturday). `facts` is a snapshot of numbers from the register and the quizzes.
-- The link's key is never stored, only its hash, and it expires.
create table public.weekly_reports (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.students (id) on delete cascade,
  week_start      date not null check (extract(dow from week_start) = 6),
  facts           jsonb not null default '{}'::jsonb,
  strength        text check (length(strength) <= 500),
  improve         text check (length(improve) <= 500),
  home_action     text check (length(home_action) <= 500),
  edited          boolean not null default false,
  key_hash        text unique check (key_hash ~ '^[0-9a-f]{64}$'),
  key_expires_at  timestamptz,
  sent_at         timestamptz,
  opened_at       timestamptz,
  seen_at         timestamptz,
  reply           text check (length(reply) <= 500),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (student_id, week_start)
);
create index weekly_reports_week_idx on public.weekly_reports (week_start);

-- A shared answer carries no trace of who asked.
create table public.shared_answers (
  id              uuid primary key default gen_random_uuid(),
  grade_level_id  uuid not null references public.grade_levels (id) on delete cascade,
  lesson_id       uuid references public.lessons (id) on delete set null,
  question        text not null check (length(trim(question)) between 1 and 1000),
  answer          text not null check (length(trim(answer)) between 1 and 2000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index shared_answers_lesson_idx on public.shared_answers (lesson_id);
create index shared_answers_grade_idx on public.shared_answers (grade_level_id);

create table public.student_questions (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.students (id) on delete cascade,
  lesson_id    uuid references public.lessons (id) on delete set null,
  body         text not null check (length(trim(body)) between 1 and 1000),
  answer       text check (length(answer) <= 2000),
  answered_at  timestamptz,
  seen_at      timestamptz,
  shared_id    uuid references public.shared_answers (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index student_questions_student_idx on public.student_questions (student_id, created_at desc);
create index student_questions_lesson_idx on public.student_questions (lesson_id);
create index student_questions_shared_idx on public.student_questions (shared_id);
create index student_questions_waiting_idx on public.student_questions (created_at) where answered_at is null;

-- A round during a class: how clear is it, a multiple-choice question, or a written question on the way out.
create table public.live_rounds (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.class_sessions (id) on delete cascade,
  kind        text not null check (kind in ('pulse', 'question', 'exit')),
  prompt      text check (length(prompt) <= 500),
  options     jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) <= 6),
  answer      smallint,
  closed_at   timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (kind = 'pulse' or length(trim(prompt)) > 0),
  check (kind <> 'question' or jsonb_array_length(options) >= 2),
  check (answer is null or (answer >= 0 and answer < jsonb_array_length(options)))
);
create index live_rounds_session_idx on public.live_rounds (session_id, created_at desc);
create unique index live_rounds_one_open on public.live_rounds (session_id) where closed_at is null;

create table public.live_answers (
  round_id    uuid not null references public.live_rounds (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  choice      smallint,
  text        text check (length(text) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (round_id, student_id)
);
create index live_answers_student_idx on public.live_answers (student_id);

-- Class rows are only created on the day, so a notice points at the time the class starts.
create table public.absence_notices (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  starts_at   timestamptz not null,
  reason      text check (length(reason) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (student_id, starts_at)
);
create index absence_notices_starts_idx on public.absence_notices (starts_at);

do $$
declare t text;
begin
  foreach t in array array['weekly_reports', 'shared_answers', 'student_questions', 'live_rounds', 'live_answers', 'absence_notices'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function app.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using (app.is_teacher()) with check (app.is_teacher())', t);
  end loop;
end $$;

-- A question is between the student and the teachers: parents do not see it. Live answers have no reader but the teachers.
create policy own_read on public.student_questions for select to authenticated using (student_id = (select app.current_student_id()));
create policy member_read on public.shared_answers for select to authenticated
  using ((select app.current_student_id()) is not null and grade_level_id in (select app.my_grade_ids()));
create policy parent_read on public.absence_notices for select to authenticated
  using ((select app.current_parent_id()) is not null and student_id in (select app.my_student_ids()));

-- ───────────────────────── the report link (server only) ─────────────────────────
create function app.open_report(p_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'student', split_part(trim(s.display_name), ' ', 1), 'gender', s.gender, 'week', r.week_start, 'facts', r.facts,
    'strength', r.strength, 'improve', r.improve, 'homeAction', r.home_action, 'seen', r.seen_at is not null, 'reply', r.reply)
  from public.weekly_reports r join public.students s on s.id = r.student_id and s.deleted_at is null and s.status = 'active'
  where r.key_hash = p_hash and r.key_expires_at > now();
$$;
-- p_seen false: the page was opened in a real browser. True: the parent pressed "I read it", with or without a reply.
create function app.mark_report(p_hash text, p_seen boolean, p_reply text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.weekly_reports set
    opened_at = coalesce(opened_at, now()),
    seen_at = case when p_seen then coalesce(seen_at, now()) else seen_at end,
    reply = case when p_seen then coalesce(nullif(left(trim(p_reply), 500), ''), reply) else reply end
  where key_hash = p_hash and key_expires_at > now();
  return found;
end $$;
create function public.open_report(p_hash text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select app.open_report(p_hash) $$;
create function public.mark_report(p_hash text, p_seen boolean, p_reply text) returns boolean
language sql security invoker set search_path = '' as $$ select app.mark_report(p_hash, p_seen, p_reply) $$;
revoke all on function app.open_report(text), public.open_report(text), app.mark_report(text, boolean, text), public.mark_report(text, boolean, text)
  from public, anon, authenticated;
grant execute on function app.open_report(text), public.open_report(text), app.mark_report(text, boolean, text), public.mark_report(text, boolean, text)
  to service_role;

-- ───────────────────────── what students and parents may write ─────────────────────────
create function app.ask_question(p_body text, p_lesson uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id();
begin
  if v_student is null then raise exception 'only students can ask' using errcode = '42501'; end if;
  if p_lesson is not null and not exists (
    select 1 from public.lessons l join public.units u on u.id = l.unit_id
    where l.id = p_lesson and u.grade_level_id in (select app.my_grade_ids())) then
    raise exception 'lesson not available' using errcode = '42501';
  end if;
  if not app.hit_rate_limit('ask:' || v_student, 86400, 15) then return 'limited'; end if;
  insert into public.student_questions (student_id, lesson_id, body) values (v_student, p_lesson, trim(p_body));
  return 'ok';
end $$;

create function app.see_answers() returns void
language sql security definer set search_path = '' as $$
  update public.student_questions set seen_at = now()
  where student_id = app.current_student_id() and answered_at is not null and seen_at is null;
$$;

-- The latest round of the student's own class. The right answer is included only after the round is closed.
create function app.my_live() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'kind', r.kind, 'prompt', r.prompt, 'options', r.options, 'open', r.closed_at is null,
    'answer', case when r.closed_at is not null then r.answer end,
    'mine', (select jsonb_build_object('choice', a.choice, 'text', a.text) from public.live_answers a where a.round_id = r.id and a.student_id = s.id))
  from public.students s
  join public.class_sessions c on c.group_id = s.group_id and now() between c.starts_at - interval '30 minutes' and c.ends_at + interval '30 minutes'
  join public.live_rounds r on r.session_id = c.id and (r.closed_at is null or r.closed_at > now() - interval '10 minutes')
  where s.id = app.current_student_id()
  order by r.created_at desc limit 1;
$$;

create function app.answer_live(p_round uuid, p_choice int, p_text text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id(); r public.live_rounds;
begin
  if v_student is null then raise exception 'only students can answer' using errcode = '42501'; end if;
  select x.* into r from public.live_rounds x
  join public.class_sessions c on c.id = x.session_id
  join public.students s on s.id = v_student and s.group_id = c.group_id
  where x.id = p_round and x.closed_at is null and now() <= c.ends_at + interval '30 minutes'
  for share of x;
  if not found then return false; end if;
  if r.kind = 'exit' then
    if coalesce(trim(p_text), '') = '' then return false; end if;
  elsif p_choice is null or p_choice < 0 or p_choice >= (case when r.kind = 'pulse' then 3 else jsonb_array_length(r.options) end) then
    return false;
  end if;
  insert into public.live_answers (round_id, student_id, choice, text)
  values (r.id, v_student, case when r.kind <> 'exit' then p_choice end, case when r.kind = 'exit' then left(trim(p_text), 500) end)
  on conflict (round_id, student_id) do update set choice = excluded.choice, text = excluded.text;
  return true;
end $$;

create function app.notify_absence(p_student uuid, p_starts_at timestamptz, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if app.current_parent_id() is null or p_student not in (select app.my_student_ids()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  if p_starts_at is null or p_starts_at < now() or p_starts_at > now() + interval '30 days' then
    raise exception 'choose a coming class' using errcode = '22023';
  end if;
  insert into public.absence_notices (student_id, starts_at, reason) values (p_student, p_starts_at, nullif(left(trim(p_reason), 300), ''))
  on conflict (student_id, starts_at) do update set reason = excluded.reason;
end $$;

create function app.withdraw_absence(p_student uuid, p_starts_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if app.current_parent_id() is null or p_student not in (select app.my_student_ids()) then
    raise exception 'not your child' using errcode = '42501';
  end if;
  delete from public.absence_notices where student_id = p_student and starts_at = p_starts_at and starts_at > now();
end $$;

create function public.ask_question(p_body text, p_lesson uuid) returns text
language sql security invoker set search_path = '' as $$ select app.ask_question(p_body, p_lesson) $$;
create function public.see_answers() returns void
language sql security invoker set search_path = '' as $$ select app.see_answers() $$;
create function public.my_live() returns jsonb
language sql stable security invoker set search_path = '' as $$ select app.my_live() $$;
create function public.answer_live(p_round uuid, p_choice int, p_text text) returns boolean
language sql security invoker set search_path = '' as $$ select app.answer_live(p_round, p_choice, p_text) $$;
create function public.notify_absence(p_student uuid, p_starts_at timestamptz, p_reason text) returns void
language sql security invoker set search_path = '' as $$ select app.notify_absence(p_student, p_starts_at, p_reason) $$;
create function public.withdraw_absence(p_student uuid, p_starts_at timestamptz) returns void
language sql security invoker set search_path = '' as $$ select app.withdraw_absence(p_student, p_starts_at) $$;

do $$
declare f text;
begin
  foreach f in array array['ask_question(text, uuid)', 'see_answers()', 'my_live()', 'answer_live(uuid, int, text)',
    'notify_absence(uuid, timestamptz, text)', 'withdraw_absence(uuid, timestamptz)'] loop
    execute format('revoke all on function app.%s, public.%s from public, anon', f, f);
    execute format('grant execute on function app.%s, public.%s to authenticated', f, f);
  end loop;
end $$;

-- ───────────────────────── teacher: share an answer without the name ─────────────────────────
create function public.share_answer(p_id uuid, p_question text, p_answer text) returns void
language plpgsql security invoker set search_path = '' as $$
declare v_shared uuid;
begin
  if not app.is_teacher() then raise exception 'only the teacher can share' using errcode = '42501'; end if;
  if exists (select 1 from public.student_questions where id = p_id and shared_id is not null) then return; end if;
  insert into public.shared_answers (grade_level_id, lesson_id, question, answer)
  select s.grade_level_id, q.lesson_id, trim(p_question), trim(p_answer)
  from public.student_questions q join public.students s on s.id = q.student_id where q.id = p_id
  returning id into v_shared;
  if v_shared is null then raise exception 'question not found' using errcode = '22023'; end if;
  update public.student_questions set shared_id = v_shared where id = p_id;
end $$;
revoke all on function public.share_answer(uuid, text, text) from public, anon;
grant execute on function public.share_answer(uuid, text, text) to authenticated;

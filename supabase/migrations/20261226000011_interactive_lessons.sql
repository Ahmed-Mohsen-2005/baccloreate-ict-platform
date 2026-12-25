-- Interactive lessons. Their content lives in the code (content/lessons); the database holds only what the teacher
-- approved and who finished. A student sees a lesson only when the published version is the one in the code, so
-- changed content goes back to the teacher first.

create table public.interactive_lessons (
  lesson_id     uuid primary key references public.lessons (id) on delete cascade,
  version       text not null check (version ~ '^[0-9a-z]{1,16}$'),
  published_at  timestamptz not null default now(),
  published_by  uuid default auth.uid() references auth.users (id) on delete set null
);
create index interactive_lessons_published_by_idx on public.interactive_lessons (published_by);

-- `best` is right answers on the first try in the lesson's quick questions. It is not a grade.
create table public.lesson_runs (
  student_id    uuid not null references public.students (id) on delete cascade,
  lesson_id     uuid not null references public.lessons (id) on delete cascade,
  runs          int not null default 1,
  best          smallint not null check (best >= 0),
  total         smallint not null check (total between 1 and 20),
  first_done_at timestamptz not null default now(),
  last_done_at  timestamptz not null default now(),
  primary key (student_id, lesson_id),
  check (best <= total)
);
create index lesson_runs_lesson_idx on public.lesson_runs (lesson_id);

do $$
declare t text;
begin
  foreach t in array array['interactive_lessons', 'lesson_runs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using (app.is_teacher()) with check (app.is_teacher())', t);
  end loop;
end $$;

create policy member_read on public.interactive_lessons for select to authenticated
  using (exists (
    select 1 from public.lessons l join public.units u on u.id = l.unit_id
    where l.id = lesson_id and u.grade_level_id in (select app.my_grade_ids())));
create policy family_read on public.lesson_runs for select to authenticated using (student_id in (select app.my_student_ids()));

-- The only way a student writes a run: their own, for a published lesson of their grade.
create or replace function app.finish_lesson(p_lesson uuid, p_right int, p_total int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_student uuid := app.current_student_id();
begin
  if v_student is null or not exists (
    select 1 from public.interactive_lessons i
    join public.lessons l on l.id = i.lesson_id join public.units u on u.id = l.unit_id
    join public.students s on s.id = v_student and s.grade_level_id = u.grade_level_id
    where i.lesson_id = p_lesson) then
    raise exception 'lesson not available' using errcode = '42501';
  end if;
  if p_total is null or p_right is null or p_total not between 1 and 20 or p_right not between 0 and p_total then
    raise exception 'invalid result' using errcode = '22023';
  end if;
  insert into public.lesson_runs as r (student_id, lesson_id, best, total) values (v_student, p_lesson, p_right, p_total)
  on conflict (student_id, lesson_id) do update set
    runs = r.runs + 1,
    best = case when r.total = excluded.total then greatest(r.best, excluded.best) else excluded.best end,
    total = excluded.total, last_done_at = now();
end $$;
create or replace function public.finish_lesson(p_lesson uuid, p_right int, p_total int) returns void
language sql security invoker set search_path = '' as $$ select app.finish_lesson(p_lesson, p_right, p_total) $$;

revoke all on function app.finish_lesson(uuid, int, int), public.finish_lesson(uuid, int, int) from public, anon;
grant execute on function app.finish_lesson(uuid, int, int), public.finish_lesson(uuid, int, int) to authenticated;

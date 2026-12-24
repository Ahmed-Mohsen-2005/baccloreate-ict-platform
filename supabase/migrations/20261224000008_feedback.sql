-- Follow-up feedback: a teacher's note about one student in a fixed shape (one strength, one thing
-- to improve, one action at home, three quick ratings), and the parent's "read it" receipt with an optional reply.
--   private = teachers only · parent = the student's parents · family = parents and the student

create type public.feedback_audience as enum ('private', 'parent', 'family');

create table public.feedback (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students (id) on delete cascade,
  audience       public.feedback_audience not null default 'parent',
  strength       text check (length(strength) <= 500),
  improve        text check (length(improve) <= 500),
  home_action    text check (length(home_action) <= 500),
  understanding  smallint check (understanding between 1 and 4),
  participation  smallint check (participation between 1 and 4),
  homework       smallint check (homework between 1 and 4),
  created_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (coalesce(length(trim(strength)), 0) + coalesce(length(trim(improve)), 0) + coalesce(length(trim(home_action)), 0) > 0)
);
create index feedback_student_idx on public.feedback (student_id, created_at desc);

create table public.feedback_receipts (
  id           uuid primary key default gen_random_uuid(),
  feedback_id  uuid not null references public.feedback (id) on delete cascade,
  parent_id    uuid not null references public.parents (id) on delete cascade,
  reply        text check (length(reply) <= 500),
  seen_at      timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (feedback_id, parent_id)
);

do $$
declare t text;
begin
  foreach t in array array['feedback', 'feedback_receipts'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function app.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using (app.is_teacher()) with check (app.is_teacher())', t);
  end loop;
end $$;

create policy parent_read on public.feedback for select to authenticated
  using (
    audience in ('parent', 'family')
    and app.current_parent_id() is not null
    and student_id in (select app.my_student_ids())
  );

create policy student_read on public.feedback for select to authenticated
  using (audience = 'family' and student_id = app.current_student_id());

create policy own_read on public.feedback_receipts for select to authenticated
  using (parent_id = app.current_parent_id());

-- The only way a parent writes: acknowledge feedback about their own child, once or again to change the reply.
create or replace function app.acknowledge_feedback(p_feedback_id uuid, p_reply text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_parent uuid := app.current_parent_id();
begin
  if v_parent is null or not exists (
    select 1 from public.feedback f
    where f.id = p_feedback_id
      and f.audience in ('parent', 'family')
      and f.student_id in (select app.my_student_ids())
  ) then
    raise exception 'feedback not found' using errcode = '42501';
  end if;

  insert into public.feedback_receipts (feedback_id, parent_id, reply)
  values (p_feedback_id, v_parent, nullif(trim(p_reply), ''))
  on conflict (feedback_id, parent_id) do update
    set reply = coalesce(excluded.reply, public.feedback_receipts.reply);
end $$;
revoke all on function app.acknowledge_feedback(uuid, text) from public, anon;
grant execute on function app.acknowledge_feedback(uuid, text) to authenticated;

create or replace function public.acknowledge_feedback(p_feedback_id uuid, p_reply text) returns void
language sql security invoker set search_path = '' as $$ select app.acknowledge_feedback(p_feedback_id, p_reply) $$;
revoke all on function public.acknowledge_feedback(uuid, text) from public, anon;
grant execute on function public.acknowledge_feedback(uuid, text) to authenticated;

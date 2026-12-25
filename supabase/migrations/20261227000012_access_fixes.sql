-- Who can reach a child's data, and for how long. From the review of 25 December 2026:
-- new codes and changed emails now sign the previous holder out, a wrong parent can be unlinked, a removed teacher
-- loses access at once, a join request can never attach an email to a family that already exists, and guessing
-- check-in codes is limited in the database itself.

-- Signs a person out everywhere. Their data stays; they come back with a valid code or email.
create or replace function app.sign_out_person(p_type public.subject_type, p_id uuid, p_method text) returns void
language sql security definer set search_path = '' as $$
  delete from auth.users u using public.account_links l
  where l.user_id = u.id and l.subject_type = p_type and l.subject_id = p_id and (p_method is null or l.method = p_method);
$$;
revoke all on function app.sign_out_person(public.subject_type, uuid, text) from public, anon, authenticated;

create or replace function app.issue_access_code(p_subject_type public.subject_type, p_subject_id uuid, p_code_hmac text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_teacher() then
    raise exception 'only the teacher can issue codes' using errcode = '42501';
  end if;
  if p_subject_type = 'student' and not exists (select 1 from public.students where id = p_subject_id and deleted_at is null) then
    raise exception 'student not found' using errcode = '22023';
  end if;
  if p_subject_type = 'parent' and not exists (select 1 from public.parents where id = p_subject_id and deleted_at is null) then
    raise exception 'parent not found' using errcode = '22023';
  end if;

  update public.access_codes set revoked_at = now()
  where subject_type = p_subject_type and subject_id = p_subject_id and revoked_at is null;
  perform app.sign_out_person(p_subject_type, p_subject_id, 'code');

  insert into public.access_codes (subject_type, subject_id, code_hmac) values (p_subject_type, p_subject_id, p_code_hmac);
end $$;

-- A whole family at once: either every new code works, or the old ones all stay.
create or replace function public.issue_access_codes(p_codes jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare c jsonb;
begin
  for c in select * from jsonb_array_elements(p_codes) loop
    perform app.issue_access_code((c->>'type')::public.subject_type, (c->>'id')::uuid, c->>'hmac');
  end loop;
end $$;
revoke all on function public.issue_access_codes(jsonb) from public, anon;
grant execute on function public.issue_access_codes(jsonb) to authenticated;

-- A corrected Gmail: whoever signed in with the previous one is signed out.
create or replace function app.on_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'students' then
    if new.google_email is distinct from old.google_email then perform app.sign_out_person('student', new.id, 'google'); end if;
  elsif new.email is distinct from old.email then
    perform app.sign_out_person('parent', new.id, 'google');
  end if;
  return new;
end $$;
create trigger email_change after update on public.students for each row execute function app.on_email_change();
create trigger email_change after update on public.parents for each row execute function app.on_email_change();

-- A teacher taken off the list stops being a teacher now, not when their session ends.
create or replace function app.on_teacher_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.profiles p using auth.users u where u.id = p.user_id and p.role = 'teacher' and lower(u.email) = old.email;
  return old;
end $$;
create trigger teacher_removed after delete on public.teacher_allowlist for each row execute function app.on_teacher_removed();
revoke all on function app.on_email_change(), app.on_teacher_removed() from public, anon, authenticated;

-- Links a parent by phone. The email is kept only when the parent is new here.
create or replace function app.link_parent(p_student uuid, p_phone text, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_parent uuid;
begin
  if not app.is_teacher() then raise exception 'only the teacher can link parents' using errcode = '42501'; end if;
  insert into public.parents as p (phone_e164, email) values (p_phone, nullif(p_email, ''))
  on conflict (phone_e164) do update set deleted_at = null
  returning id into v_parent;
  insert into public.guardianships (parent_id, student_id) values (v_parent, p_student) on conflict do nothing;
end $$;

-- Unlinks a parent. One with no other child here also loses their code and is signed out.
create or replace function app.unlink_parent(p_student uuid, p_parent uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.is_teacher() then raise exception 'only the teacher can unlink parents' using errcode = '42501'; end if;
  delete from public.guardianships where student_id = p_student and parent_id = p_parent;
  if not found then raise exception 'parent not linked' using errcode = '22023'; end if;
  if not exists (select 1 from public.guardianships where parent_id = p_parent) then
    update public.access_codes set revoked_at = now() where subject_type = 'parent' and subject_id = p_parent and revoked_at is null;
    perform app.sign_out_person('parent', p_parent, null);
    update public.parents set deleted_at = now(), email = null where id = p_parent;
  end if;
end $$;
create or replace function public.link_parent(p_student uuid, p_phone text, p_email text) returns void
language sql security invoker set search_path = '' as $$ select app.link_parent(p_student, p_phone, p_email) $$;
create or replace function public.unlink_parent(p_student uuid, p_parent uuid) returns void
language sql security invoker set search_path = '' as $$ select app.unlink_parent(p_student, p_parent) $$;
revoke all on function app.link_parent(uuid, text, text), public.link_parent(uuid, text, text),
  app.unlink_parent(uuid, uuid), public.unlink_parent(uuid, uuid) from public, anon;
grant execute on function app.link_parent(uuid, text, text), public.link_parent(uuid, text, text),
  app.unlink_parent(uuid, uuid), public.unlink_parent(uuid, uuid) to authenticated;

-- Approval: the sign-up form is filled in by a stranger, so its email never touches a parent who is already here.
create or replace function app.approve_join_request(p_request_id uuid, p_group_id uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  j public.join_requests;
  v_student uuid;
  v_parent uuid;
begin
  if not app.is_teacher() then
    raise exception 'only the teacher can approve requests' using errcode = '42501';
  end if;

  select * into j from public.join_requests where id = p_request_id and status = 'pending' for update;
  if not found then
    raise exception 'request not found or already decided' using errcode = '22023';
  end if;

  insert into public.students (display_name, grade_level_id, group_id, edition, venue, gender, phone_e164, google_email)
  values (j.student_name, j.grade_level_id, p_group_id, j.edition, j.venue, j.gender, j.student_phone, j.student_email)
  returning id into v_student;

  insert into public.parents as p (phone_e164, email) values (j.parent_phone, j.parent_email)
  on conflict (phone_e164) do update set deleted_at = null
  returning id into v_parent;

  insert into public.guardianships (parent_id, student_id) values (v_parent, v_student)
  on conflict do nothing;

  insert into public.consents (student_id, parent_id, kind, policy_version, method, given_at)
  values (v_student, v_parent, 'guardian_data', j.consent_version, 'signup_checkbox', j.consent_given_at);

  update public.join_requests set status = 'approved', decided_at = now(), student_id = v_student where id = j.id;
  return v_student;
end $$;

-- Import: an empty cell means "not in this file", never "erase it". The book edition stays as it was set by hand.
create or replace function app.import_students(p_rows jsonb, p_attested boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
  v_grade uuid;
  v_student uuid;
  v_parent uuid;
  v_existing boolean;
  v_version text;
  created int := 0;
  updated int := 0;
  parents_created int := 0;
begin
  if not app.is_teacher() then
    raise exception 'only the teacher can import students' using errcode = '42501';
  end if;
  if not p_attested then
    raise exception 'guardian consent must be attested before import' using errcode = '22023';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'no rows to import' using errcode = '22023';
  end if;

  select consent_policy_version into v_version from public.site_settings where id;

  for r in select * from jsonb_array_elements(p_rows) loop
    select id into v_grade from public.grade_levels where code = r->>'grade_code';
    if v_grade is null then
      raise exception 'unknown grade % for student %', r->>'grade_code', r->>'external_id' using errcode = '22023';
    end if;

    select exists (select 1 from public.students where external_id = r->>'external_id') into v_existing;

    insert into public.students as s (external_id, display_name, grade_level_id, group_id, edition, venue, gender, phone_e164, google_email)
    values (
      r->>'external_id', r->>'display_name', v_grade, nullif(r->>'group_id', '')::uuid,
      (r->>'edition')::public.edition, (r->>'venue')::public.venue, nullif(r->>'gender', '')::public.gender,
      nullif(r->>'phone_e164', ''), nullif(r->>'google_email', '')
    )
    on conflict (external_id) do update set
      display_name   = excluded.display_name,
      grade_level_id = excluded.grade_level_id,
      group_id       = coalesce(excluded.group_id, s.group_id),
      edition        = case when s.grade_level_id = excluded.grade_level_id then s.edition else excluded.edition end,
      venue          = excluded.venue,
      gender         = coalesce(excluded.gender, s.gender),
      phone_e164     = coalesce(excluded.phone_e164, s.phone_e164),
      google_email   = coalesce(excluded.google_email, s.google_email),
      deleted_at     = null
    returning id into v_student;

    if v_existing then updated := updated + 1; else created := created + 1; end if;

    insert into public.parents as p (phone_e164, email)
    values (r->>'parent_phone_e164', nullif(r->>'parent_email', ''))
    on conflict (phone_e164) do update set email = coalesce(p.email, excluded.email), deleted_at = null
    returning id, (xmax = 0) into v_parent, v_existing;
    if v_existing then parents_created := parents_created + 1; end if;

    insert into public.guardianships (parent_id, student_id) values (v_parent, v_student)
    on conflict (parent_id, student_id) do nothing;

    if not exists (
      select 1 from public.consents
      where student_id = v_student and kind = 'guardian_data' and withdrawn_at is null
    ) then
      insert into public.consents (student_id, parent_id, kind, policy_version, method)
      values (v_student, v_parent, 'guardian_data', v_version, 'import_attested');
    end if;
  end loop;

  return jsonb_build_object('created', created, 'updated', updated, 'parents_created', parents_created);
end $$;

-- Check-in answers with what is on the register: 'present', 'late', 'absent' (the teacher had already marked it),
-- or 'invalid' / 'limited'. It does not raise for a wrong code, because that would undo the attempt counter.
drop function public.check_in(text);
drop function app.check_in(text);
create function app.check_in(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_student uuid := app.current_student_id();
  s public.class_sessions;
  v_status public.attendance_status;
begin
  if v_student is null then
    raise exception 'only students can check in' using errcode = '42501';
  end if;
  if not app.hit_rate_limit('checkin:' || v_student, 600, 10) then return 'limited'; end if;

  select cs.* into s
  from public.class_sessions cs
  join public.students st on st.id = v_student and st.group_id = cs.group_id
  where cs.checkin_code = p_code
    and cs.checkin_expires_at > now()
    and now() between cs.starts_at - interval '30 minutes' and cs.ends_at + interval '30 minutes'
  order by cs.starts_at
  limit 1;
  if not found then return 'invalid'; end if;

  v_status := case when now() > s.starts_at + interval '15 minutes' then 'late' else 'present' end;
  insert into public.attendance (session_id, student_id, status, method, marked_by)
  values (s.id, v_student, v_status, 'code', auth.uid())
  on conflict (session_id, student_id) do nothing;
  select a.status into v_status from public.attendance a where a.session_id = s.id and a.student_id = v_student;
  return v_status::text;
end $$;
create function public.check_in(p_code text) returns text
language sql security invoker set search_path = '' as $$ select app.check_in(p_code) $$;
revoke all on function app.check_in(text), public.check_in(text) from public, anon;
grant execute on function app.check_in(text), public.check_in(text) to authenticated;

-- The teacher list has no id column, so recording a change to it failed and took the change down with it.
create or replace function app.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.audit_log (actor, action, entity, entity_id, before, after)
  values (
    auth.uid(), lower(tg_op), tg_table_name, coalesce(v->>'id', v->>'email'),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) - 'code_hmac' end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) - 'code_hmac' end
  );
  return coalesce(new, old);
end $$;
create trigger audit_guardianships after insert or delete on public.guardianships for each row execute function app.audit_row();

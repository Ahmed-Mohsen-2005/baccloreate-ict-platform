-- The live check-in code must not be readable through the API: a student could otherwise check in without
-- being in class. check_in() is security definer and still compares it; the teacher's page gets the code from
-- the server action that creates it. Nobody signed in needs to select the column.
revoke select on public.class_sessions from anon, authenticated;
grant select (id, group_id, starts_at, ends_at, lesson_id, checkin_expires_at, created_at, updated_at)
  on public.class_sessions to authenticated;

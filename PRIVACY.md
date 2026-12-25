# PRIVACY.md

What this platform stores about minors (15–17) and their parents, why, and where. Written with Egypt's Personal Data Protection Law (Law 151 of 2020) in mind; this is an engineering record, not legal advice. The student-facing policy is at `/privacy` (text in `messages/*.json` → `privacy`).

## Roles

Teachers (the platform's partners, each with full admin access), students, parents. No other staff role exists. Enforced by Postgres Row-Level Security on every table (`supabase/migrations/*`), tested in `tests/rls/`.

## What is stored, and why

| Data | Table | Why |
| --- | --- | --- |
| Student name, grade, group, book edition, online/offline | `students` | Teaching and grouping |
| Teacher's own student ID | `students.external_id` | So re-importing the teacher's file updates instead of duplicating |
| Gender (optional) | `students.gender` | Only for gendered Arabic copy (جاهز/جاهزة, ابنك/بنتك). Never shown to other students |
| Student mobile, Gmail (optional) | `students` | Contact; Google sign-in when the Gmail matches |
| Parent mobile (required), email (optional) | `parents` | Sending codes and reports on WhatsApp; sibling linking; parent login check (last 4 digits) |
| Family links | `guardianships` | A parent sees only their own children |
| Consent: kind, policy version, method, timestamp, withdrawal | `consents` | Proof of guardian consent (import attestation, sign-up checkbox, or parent portal) |
| Access codes | `access_codes.code_hmac` | **HMAC-SHA256 only**; plaintext exists only in the teacher's browser at send time |
| Join requests | `join_requests` | Self-registration awaiting approval, with the consent timestamp |
| WhatsApp outbox | `messages` | Which family got which message when. **Never contains codes** |
| Attendance | `attendance` | Follow-up with the family; shown to the teachers, the student and their own parents |
| Teacher feedback (text, three 1–4 ratings) | `feedback` | Follow-up. Each note is teachers-only, for the parent, or for the parent and the student |
| When a parent read a note, and their optional reply | `feedback_receipts` | So the teacher knows the message arrived |
| Quiz answers, scores, teacher's marks and notes | `attempts`, `attempt_answers` | Marking and follow-up. The student sees their own paper after release; parents see scores only, never answers |
| Practice schedule: which questions and terms are due, how often answered wrongly | `practice_cards`, `term_cards` | Bringing mistakes back after 1, 3 and 7 days |
| Interactive lessons finished: how many times, best result in the quick questions, first and last date | `lesson_runs` | The student sees what is done, the teacher sees who finished. Not a grade |
| Number of practice questions answered per day | `practice_days` | The student's and family's weekly view. No ranking or comparison between students |
| Weekly report: numbers, the teacher's words, when sent, opened and read, the parent's reply | `weekly_reports` | The parent's weekly summary. Opens from a private link for 14 days without a sign-in, showing the first name only. The link's key is never stored, only its SHA-256 hash. The page is not indexed and its preview names nobody |
| Questions to the teachers and their answers | `student_questions` | Help between classes. Seen by the student and the teachers, not by parents or classmates |
| Questions published to a grade | `shared_answers` | Written by the teacher from a student's question, without the name |
| Answers during a class (understanding, multiple choice, exit question) | `live_rounds`, `live_answers` | The teacher sees who is lost. Names are never on the shared screen. Not a grade |
| Absence notice and optional reason | `absence_notices` | The parent tells the teachers beforehand. The student does not see it |
| Audit trail | `audit_log` | Code issuing, student edits/deletions, allow-list changes. Code hashes are stripped |

**Never stored:** national ID, address, full birth date, payment data (the platform has no payments). Unknown Google accounts that match no student or parent are deleted immediately at sign-in.

## Where it lives

- **Supabase** (Postgres + Auth), region Central EU (Frankfurt).
- **Vercel** hosting the web app.
- **Anthropic** (Claude API, US), from M4, only through server routes in `lib/ai/`. Names are removed when not needed; data is not used for training. The teacher reviews AI output before it is used, except the labelled AI tutor.
- **WhatsApp**: messages are sent by the teacher from their own phone through `wa.me` links; the platform has no WhatsApp API access in v1.

Cross-border transfer (Egypt → EU/US) is disclosed in the consent text and the `/privacy` page.

## On the student's own device

Lesson pages a student opens (at most 40) are saved in the browser for reading offline (`public/sw.js`). Marks, attendance, and teacher and parent pages are never saved. The copies are removed at sign-out and whenever the sign-in page is shown.

## Data minimisation in code

- Import validation rejects nothing it doesn't need; unknown spreadsheet columns are ignored and never stored.
- Uploaded spreadsheets are parsed in memory and discarded.
- No third-party analytics, fonts loaded from our own domain (`next/font` self-hosting).
- The service-role key is used only in `lib/auth/code-login.ts`, `lib/auth/google.ts`, the public join-request action and the weekly report page (`app/[locale]/r/[key]`), which can call only `open_report` and `mark_report`.

## Rights and deletion

Parents ask the teacher for export, correction or deletion. Deletion is a soft delete (`deleted_at`) followed by permanent purge after 30 days (purge job: M2). Consent can be withdrawn (`consents.withdrawn_at`).

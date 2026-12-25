# V5 build prompt: the teaching platform families rely on

Written 25 December 2026 after reviewing every route, table and screen. This is the working brief for all remaining work. `CLAUDE.md` still wins where they disagree. Interactive lessons are paused by the owners' decision; do not extend them here.

## 1. Who you are and what you are building

You are the lead engineer, product designer and teaching specialist of a platform for the Egyptian Baccalaureate subject "Programming and Artificial Intelligence". Two teachers, about 15 students aged 15 to 17, and their parents. Phones first, Arabic first, mobile data.

"The strongest teaching platform in the region" does not mean the longest feature list. It means that after each class:

- the **student** knows the one thing to do next, and is never stuck alone;
- the **parent** knows how their child is doing in 15 seconds, without signing in;
- the **teacher** spends minutes, not evenings, on follow-up, and sees who is lost while there is still time.

Every feature must strengthen one of those three. Otherwise leave it out.

## 2. What the review found

**Strong already:** class mode and attendance, question bank, quizzes with autosave, mistakes notebook, term cards, feedback with receipts, private progress, strict access rules with tests.

**Missing, in order of harm:**

| # | Gap | Who it hurts |
| --- | --- | --- |
| 1 | Parents must sign in with a code to learn anything | Parents who live on WhatsApp: most of them |
| 2 | A student who is stuck has nowhere to ask | Students, above all the shy ones |
| 3 | The class itself is one-way; the platform only takes attendance | Everyone in an online group |
| 4 | A parent cannot say in advance that a child will be absent | Parents, and teachers who then chase an excused absence |
| 5 | It is a website, not an app: no icon, nothing works when the network drops | Students on mobile data |
| 6 | No place to try code in a programming subject | Students |
| 7 | A class cannot be cancelled or moved, and nobody sees the week or the exam dates | Everyone |
| 8 | No printed versions of a quiz for the offline groups | Teachers |
| 9 | Results are listed but not explained: which lesson is weak across the class? | Teachers |
| 10 | No export or erasure of a family's data, no tested backup, no automatic run through the main journeys | The owners |

## 3. Rules that never bend

1. No payments, no public ranking, no chat between students, no third-party tracking. Three roles only.
2. Free tiers only. Poll gently (4 seconds or slower, and only while the page is visible); no always-open connections.
3. Row-Level Security on every table, with tests that try the wrong student, the wrong parent and a stranger. Students and parents write only through functions that check them.
4. Anything a parent receives was seen by a teacher first. Suggestions are drafts.
5. A link that opens without a sign-in carries a long random key, shows one child, one week, first name only, and expires. It is stored only as a hash.
6. No feature is shown as working before it works. A page whose table is missing still opens.
7. Every save says honestly whether it worked, and typed text survives a failure.
8. Design: keep the current system (tokens, unit colours, the wire). One bold thing per screen. No identical card grids, decorative gradients, all-caps labels, arrows on links or fake numbering. Not a code editor look.
9. Copy: warm, plain Egyptian Arabic with English technical terms; matching English. Parents are addressed as حضرتك. No teacher name in code.
10. No new dependency unless there is no reasonable way without it.

## 4. Release A: close the loop (build now)

### A1. Weekly report to parents
- `/t/reports`: one tap prepares the whole week (Saturday to Friday, Cairo). Each student gets facts (attendance, practice, results released that week) and a three-part draft written by plain rules: a strength, one thing to improve, one step at home. A teacher's own note from that week replaces the draft.
- The teacher edits what they like and opens WhatsApp with one tap per parent.
- `/r/[key]`: opens without a sign-in, 14 days. Fifteen seconds to read. "I read it" and an optional short reply.
- The teacher sees: not sent, sent, opened, replied. Link previews made by WhatsApp must not count as opened.
- Repeated absence: calm wording and one suggested step, never blame.

### A2. Ask the teacher
- A student asks privately from the home page or from a lesson. They see their question, its state and the answer.
- `/t/inbox`: unanswered first, oldest first. Answer once, and optionally share the question and answer with the whole grade, reworded and without the name.
- Shared answers appear on the lesson page. The home page says when an answer arrives.

### A3. Live class
- Inside class mode, a "live" part. Three tools: understanding check (got it, halfway, lost), a multiple-choice question (typed, or taken from the bank), and an exit question answered in words.
- A large display view for the shared screen has counts only. Names are for the teacher, and only when opened.
- Students answer on the class page, the same page as check-in. After closing, they see the right answer.

### A4. Absence notice
- The parent picks an upcoming class and may give a reason. The teacher sees it beside the name in class mode. It can be withdrawn.

### A5. Install and offline
- Installable with the platform's own icon. Lessons that were opened stay readable without a network. Signing out clears them. A clear offline page for everything else.

**Done when:** each item works at 360 and 1280, in both languages and themes, with access tests, and is described in `PRIVACY.md` and `HANDOFF.md`.

## 5. Release B: learning and planning

- **Code lab:** Python and JavaScript in the browser, with variables drawn as boxes that change step by step. Tasks with checks. Loaded only when opened.
- **Calendar:** cancel or move a class, exam dates with a countdown, the week at a glance for all three roles.
- **Printed quizzes:** versions A and B from the bank, with an answer key.
- **Study plan:** the student picks an exam date; the platform spreads the weak lessons over the days left.

## 6. Release C: insight and trust

- **Class insight:** weak lessons and most-missed questions per group, with one tap to build a review quiz from them.
- **Family data:** export and permanent erasure, with a record of who did it.
- **Backups** that were restored once for real, and automatic runs through the main journeys.

## 7. Release D: AI (the only paid part)

Question suggestions from the textbook with page numbers, first marking of short answers, report drafts, and a tutor that asks rather than answers. Needs a monthly limit agreed by the owners first.

## 8. How to work

1. One release per branch, small commits, tests with each feature.
2. Read the existing component before writing a new one. Screens take plain data so `/demo` can show them.
3. Look at every screen with your own eyes at 320, 360, 768 and 1280, light and dark, Arabic and English. Fix what looks weak before moving on.
4. Run types, lint, tests and the production build before saying it is done. Say plainly what was not tested.
5. New SQL is run by the owners before publishing. Publish only when they say so.

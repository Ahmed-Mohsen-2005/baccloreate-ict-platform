"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/app/toast";
import { LessonSelect } from "@/components/practice/lesson-select";
import { Button, Input } from "@/components/ui";
import type { QuestionType } from "@/lib/db/types";
import type { GradeOption } from "@/lib/lesson-options";
import { matchesSearch } from "@/lib/search";
import { saveQuizQuestions } from "../actions";

export type PickerQuestion = { id: string; stem: string; type: QuestionType; lesson_id: string; difficulty: number; edition: "ar" | "en"; /** already asked in another quiz */ used: boolean };
type Item = { id: string; points: number };

/** Two lists: what is in the quiz (with marks), and the bank to add from. */
export function QuestionPicker({ quizId, grades, questions, initial, publish }: { quizId: string; grades: GradeOption[]; questions: PickerQuestion[]; initial: Item[]; /** Takes the place of "save" once everything is saved, so a quiz never goes out without its last changes. */ publish?: React.ReactNode }) {
  const t = useTranslations("teacher.quizzes.picker");
  const tq = useTranslations("teacher.questions");
  const tc = useTranslations("common");
  const toast = useToast();
  const [items, setItems] = useState<Item[]>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [lesson, setLesson] = useState("");
  const [search, setSearch] = useState("");
  const [random, setRandom] = useState(10);
  const [saving, start] = useTransition();
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const inQuiz = new Set(items.map((i) => i.id));
  const bank = questions.filter((q) => !inQuiz.has(q.id) && (!lesson || q.lesson_id === lesson) && (!search.trim() || matchesSearch(search, [q.stem])));
  const dirty = JSON.stringify(items) !== saved;
  // Leaving with unsaved picks asks first: closing the tab, and any link on the page.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest?.("a[href]") || window.confirm(t("leave"))) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, t]);
  const total = items.reduce((n, i) => n + i.points, 0);
  const add = (ids: string[]) => setItems((all) => [...all, ...ids.map((id) => ({ id, points: 1 }))]);

  const pickRandom = () => {
    // Questions no quiz has used yet come first.
    const shuffled = bank.map((q) => ({ q, r: Number(q.used) + Math.random() })).sort((a, b) => a.r - b.r);
    add(shuffled.slice(0, random).map((x) => x.q.id));
  };
  const save = () => start(async () => {
    const sent = JSON.stringify(items);
    const { ok } = await saveQuizQuestions({ id: quizId, items }).catch(() => ({ ok: false }));
    if (ok) setSaved(sent);
    toast(ok ? { text: tc("saved") } : { text: tc("notSaved"), tone: "error" });
  });

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <section aria-labelledby="in-quiz">
        <h2 id="in-quiz" className="text-lg font-extrabold">{t("inQuiz", { count: items.length, points: total })}</h2>
        {items.length === 0 && <p className="text-pencil">{t("none")}</p>}
        <ol className="mt-2 divide-y divide-ruling">
          {items.map((item, n) => (
            <li key={item.id} className="flex items-start gap-3 py-3">
              <span className="w-6 shrink-0 pt-2 font-semibold text-pencil">{n + 1}</span>
              <p dir="auto" className="line-clamp-3 min-w-0 flex-1 pt-2 text-start">{byId.get(item.id)?.stem}</p>
              <label className="shrink-0"><span className="sr-only">{t("points", { n: n + 1 })}</span>
                <Input type="number" inputMode="decimal" min={0.25} max={100} step={0.25} value={item.points} onChange={(e) => setItems((all) => all.map((x) => (x.id === item.id ? { ...x, points: Number(e.target.value) } : x)))} className="w-20! shrink-0 text-center" />
              </label>
              <button type="button" onClick={() => setItems((all) => all.filter((x) => x.id !== item.id))} aria-label={t("removeNamed", { n: n + 1 })} className="grid size-11 shrink-0 place-items-center text-margin">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          ))}
        </ol>
        <div className="sticky bottom-24 mt-4 flex items-center gap-3 md:bottom-4">
          {!dirty && !saving && items.length > 0 && publish ? publish : <Button type="button" disabled={!dirty || saving} onClick={save}>{saving ? tc("loading") : t("save")}</Button>}
          {dirty && <span className="rounded-[var(--radius-chip)] bg-surface px-2 font-semibold text-margin">{t("unsaved")}</span>}
        </div>
      </section>

      <section aria-labelledby="bank">
        <h2 id="bank" className="text-lg font-extrabold">{t("bank")}</h2>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <LessonSelect aria-label={tq("lesson")} grades={grades} empty={tq("allLessons")} value={lesson} onChange={(e) => setLesson(e.target.value)} />
          <Input type="search" dir="auto" aria-label={tq("search")} placeholder={tq("search")} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" disabled={bank.length === 0} onClick={pickRandom}>{t("random")}</Button>
          <Input type="number" inputMode="numeric" min={1} max={50} value={random} onChange={(e) => setRandom(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} aria-label={t("randomCount")} className="w-20! shrink-0 text-center" />
          <span className="text-pencil">{t("available", { count: bank.length })}</span>
        </div>
        <ul className="mt-3 max-h-[32rem] divide-y divide-ruling overflow-y-auto pe-4">
          {bank.slice(0, 100).map((q) => (
            <li key={q.id}>
              <button type="button" onClick={() => add([q.id])} className="flex w-full items-start gap-3 py-3 text-start hover:text-accent">
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-lg leading-none text-paper">+</span>
                <span className="min-w-0"><span className="sr-only">{tc("add")}: </span><span dir="auto" className="line-clamp-2 text-start">{q.stem}</span><span className="flex gap-4 text-sm text-pencil"><span>{tq(`types.${q.type}`)}</span><span>{tq(`levels.${q.difficulty as 1 | 2 | 3}`)}</span>{q.used && <span>{t("used")}</span>}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

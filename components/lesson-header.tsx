import { LessonCode } from "@/components/lesson-code";
import { LocalizedTitle } from "@/components/localized-title";
import { UnitObject } from "@/components/unit-object";
import type { Domain } from "@/lib/db/domain";

/** On a phone the title takes the full width under the drawing and the code; from tablets up they sit side by side. */
export function LessonHeader({ domain, code, title, mastery, page }: { domain: Domain; code: string; title: { text: string; lang: "ar" | "en" }; mastery: number; page?: string | null }) {
  return (
    <header className="tile object-panel mt-2 grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-[var(--radius-sheet)] p-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-6 sm:gap-y-1">
      <div className="sm:row-span-2"><UnitObject domain={domain} /></div>
      <div className="self-end max-sm:self-center"><LessonCode code={code} size="xl" mastery={mastery} /></div>
      <div className="min-w-0 max-sm:col-span-2 sm:self-start">
        <h1 className="text-xl font-extrabold sm:text-2xl"><LocalizedTitle {...title} /></h1>
        {page ? <p className="mt-1 text-pencil">{page}</p> : null}
      </div>
    </header>
  );
}

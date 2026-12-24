"use client";

/** Where I am in a set of questions: a wire that lights up, with a break wherever an answer was wrong. */
export function Wire({ total, marks, label }: { total: number; marks: (boolean | null)[]; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex h-3 items-center gap-1">
      {Array.from({ length: total }, (_, i) => {
        const m = marks[i];
        return <span key={i} className={`flex-1 rounded-full transition-all duration-300 ${m === undefined ? "h-1 bg-ink/15" : m === false ? "h-2.5 bg-margin" : "h-2.5 bg-accent"}`} />;
      })}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui";
import type { FinderData } from "@/app/[locale]/t/find-actions";
import { Link } from "@/i18n/navigation";
import { matchesSearch } from "@/lib/search";

const LIMIT = 8;

/** Type a few letters, open the student or the group. Filtering happens on the device, so it keeps up with typing. */
export function Finder({ load }: { load: () => Promise<FinderData | null> }) {
  const t = useTranslations("teacher.finder");
  const [data, setData] = useState<FinderData | null | "loading">("loading");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let live = true;
    load().catch(() => null).then((d) => live && setData(d));
    return () => { live = false; };
  }, [load]);

  const ready = data !== "loading" && data !== null ? data : null;
  const students = ready?.students.filter((s) => matchesSearch(query, [s.name, s.group, ...s.keys])).slice(0, LIMIT) ?? [];
  const groups = ready?.groups.filter((g) => matchesSearch(query, [g.name])).slice(0, 4) ?? [];
  const row = "flex min-h-12 flex-wrap items-center justify-between gap-x-3 rounded-2xl px-3 py-2 no-underline hover:bg-accent/12 focus-visible:bg-accent/12";

  return (
    <div className="mt-3">
      <Input type="search" autoFocus enterKeyHint="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("label")} placeholder={t("placeholder")} />
      <div aria-live="polite" className="mt-3 min-h-40">
        {data === "loading" && <p className="px-3 text-pencil">{t("loading")}</p>}
        {data === null && <p role="alert" className="px-3 font-semibold text-margin">{t("failed")}</p>}
        {ready && students.length + groups.length === 0 && <p className="px-3 text-pencil">{t("none")}</p>}
        {students.length > 0 && (
          <ul aria-label={t("students")}>
            {students.map((s) => (
              <li key={s.id}><Link href={`/t/students/${s.id}`} className={row}><span className="font-semibold">{s.name}</span><span className="text-sm text-pencil">{s.group}</span></Link></li>
            ))}
          </ul>
        )}
        {groups.length > 0 && (
          <>
            <h3 className="mt-3 px-3 text-sm font-semibold text-pencil">{t("groups")}</h3>
            <ul>{groups.map((g) => <li key={g.id}><Link href={`/t/groups/${g.id}`} className={row}><span className="font-semibold">{g.name}</span></Link></li>)}</ul>
          </>
        )}
      </div>
    </div>
  );
}

import { useTranslations } from "next-intl";
import type { AttendanceStatus } from "@/lib/db/types";
import { SIGNAL_LENGTH } from "@/lib/follow-up";

const W = 22;
const BASE = 34;
const PEAK = { present: 5, late: 21 } as const;

/**
 * A student's last classes drawn as a pulse, oldest to newest in reading direction:
 * attended = full beat, late = half beat, absent = the line breaks. Slots with no class yet stay dotted.
 */
export function Signal({ marks, className = "w-full" }: { marks: AttendanceStatus[]; className?: string }) {
  const t = useTranslations("follow.signal");
  const recent = marks.slice(-SIGNAL_LENGTH);
  const tally = { present: 0, late: 0, absent: 0 };
  for (const m of recent) tally[m] += 1;
  const lead = SIGNAL_LENGTH - recent.length;

  let live = "";
  let broken = "";
  recent.forEach((m, i) => {
    const x = (lead + i) * W;
    if (m === "absent") broken += `M${x + 7} ${BASE - 4}l8 8M${x + 15} ${BASE - 4}l-8 8`;
    else live += `M${x} ${BASE}h5L${x + 10} ${PEAK[m]}L${x + 15} ${BASE + 6}L${x + 18} ${BASE}h4`;
  });

  return (
    <svg
      viewBox={`-2 0 ${SIGNAL_LENGTH * W + 4} 44`}
      role="img"
      aria-label={recent.length ? t("label", { total: recent.length, ...tally }) : t("empty")}
      className={`h-auto rtl:-scale-x-100 ${className}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
    >
      {lead > 0 && <path d={`M0 ${BASE}H${lead * W}`} stroke="var(--ink)" opacity={0.3} strokeDasharray="0.1 7" />}
      <path d={live} stroke="var(--accent)" className="v2-beat" pathLength={1} />
      <path d={broken} stroke="var(--margin)" />
    </svg>
  );
}

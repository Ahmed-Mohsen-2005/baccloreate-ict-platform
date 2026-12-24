import type { ComponentProps } from "react";
import { Select } from "@/components/ui";
import type { GradeOption } from "@/lib/lesson-options";

export function LessonSelect({ grades, empty, ...props }: ComponentProps<"select"> & { grades: GradeOption[]; /** Label of the "no lesson" choice; leave out to require one. */ empty?: string }) {
  return (
    <Select {...props}>
      {empty !== undefined && <option value="">{empty}</option>}
      {grades.flatMap((g) => g.units.map((u) => (
        <optgroup key={u.id} label={grades.length > 1 ? `${g.label}: ${u.label}` : u.label}>
          {u.lessons.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </optgroup>
      )))}
    </Select>
  );
}

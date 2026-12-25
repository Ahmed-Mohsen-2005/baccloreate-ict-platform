"use client";

import { useTranslations } from "next-intl";
import { saveMastery } from "@/components/v2/progress";
import type { InteractiveLesson } from "@/content/lessons/types";
import { LessonPlayer } from "./player";

/** The sample keeps its result in this browser only. */
export function DemoPlayer({ lesson, edition, start }: { lesson: InteractiveLesson; edition: "ar" | "en"; start: number }) {
  const t = useTranslations("v2.finish");
  return (
    <div className="px-5">
      <LessonPlayer lesson={lesson} edition={edition} start={start} exitHref="/demo" after={[{ href: "/demo/map", label: t("map") }, { href: "/demo", label: t("today") }]} save={async (right, total) => { if (lesson.code === "2-1") saveMastery(right / total); return true; }} />
    </div>
  );
}

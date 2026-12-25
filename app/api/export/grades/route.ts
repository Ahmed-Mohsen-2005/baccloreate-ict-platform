import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { getViewer } from "@/lib/auth/viewer";
import { loadGradeBook } from "@/lib/grade-book";
import { tidy } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import { xlsxResponse } from "@/lib/xlsx";

/** The grade book of a group, or the results of one quiz. */
export async function GET(req: Request) {
  const viewer = await getViewer();
  if (viewer?.role !== "teacher") return new Response("Unauthorized", { status: 401 });
  const query = new URL(req.url).searchParams;
  const locale = query.get("lang") === "ar" ? "ar" : "en"; // API addresses carry no language of their own
  const t = await getTranslations({ locale, namespace: "teacher.grades" });
  const supabase = await createClient();

  const quiz = z.uuid().safeParse(query.get("quiz"));
  if (quiz.success) {
    const [{ data: row }, { data: papers }] = await Promise.all([
      supabase.from("quizzes").select("title").eq("id", quiz.data).maybeSingle(),
      supabase.from("attempts").select("student_id, score, max_score, submitted_at").eq("quiz_id", quiz.data).not("submitted_at", "is", null),
    ]);
    if (!row) return new Response("Not found", { status: 404 });
    const { data: students } = await supabase.from("students").select("id, external_id, display_name").in("id", (papers ?? []).map((p) => p.student_id)).order("display_name");
    const paper = new Map((papers ?? []).map((p) => [p.student_id, p]));
    return xlsxResponse(row.title, row.title, [
      [t("student"), t("studentId"), t("score"), t("outOf"), "%"],
      ...(students ?? []).map((s) => {
        const p = paper.get(s.id)!;
        return [s.display_name, s.external_id, tidy(p.score), tidy(p.max_score), Number(p.max_score) ? Math.round((Number(p.score) / Number(p.max_score)) * 100) : null];
      }),
    ], locale === "ar");
  }

  const groupId = z.uuid().safeParse(query.get("group"));
  if (!groupId.success) return new Response("Not found", { status: 404 });
  const [{ data: group }, book] = await Promise.all([supabase.from("groups").select("name").eq("id", groupId.data).maybeSingle(), loadGradeBook(supabase, groupId.data)]);
  return xlsxResponse(group?.name ?? "grades", group?.name ?? "Grades", [
    [t("student"), ...book.quizzes.map((q) => q.title), `${t("average")} %`],
    ...book.students.map((s) => [s.name, ...s.cells.map((c) => (c ? tidy(c.score) : null)), s.average === null ? null : Math.round(s.average * 100)]),
  ], locale === "ar");
}

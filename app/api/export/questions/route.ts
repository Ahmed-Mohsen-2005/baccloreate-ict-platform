import { z } from "zod";
import { getViewer } from "@/lib/auth/viewer";
import { FILE_COLUMNS, readKey, readOptions, toFileRow } from "@/lib/questions";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { xlsxResponse } from "@/lib/xlsx";

/** The bank, or one lesson of it, in the same Excel format it is imported from. */
export async function GET(req: Request) {
  const viewer = await getViewer();
  if (viewer?.role !== "teacher") return new Response("Unauthorized", { status: 401 });
  const lesson = z.uuid().safeParse(new URL(req.url).searchParams.get("lesson"));
  const supabase = await createClient();
  const rows = await allRows((from, to) => {
    const query = supabase.from("questions").select("*").is("archived_at", null).order("created_at").order("id").range(from, to);
    return lesson.success ? query.eq("lesson_id", lesson.data) : query;
  });
  return xlsxResponse("questions", "Questions", [[...FILE_COLUMNS], ...rows.map((r) => toFileRow({ ...r, options: readOptions(r.options), answer: readKey(r.answer) }))]);
}

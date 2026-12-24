import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Daily Vercel Cron: reads one public row so Supabase's free plan sees activity and does not pause the project.
 * Uses the publishable key (RLS applies), writes nothing and returns no data.
 */
export async function GET(request: NextRequest) {
  const env = serverEnv();
  if (!env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { error } = await supabase.from("site_settings").select("id").limit(1);
  if (error) {
    console.error("[keepalive] database not reachable:", error.message);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}

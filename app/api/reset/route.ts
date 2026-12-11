import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";

export async function POST() {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  try {
    await supabase.from("transactions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("loans").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("accounts").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    return NextResponse.json({ ok: true, mode: "supabase" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to clear Supabase data";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

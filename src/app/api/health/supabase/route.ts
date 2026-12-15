import { NextResponse } from "next/server";

import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const client = createSupabaseServiceClient();
    const { error } = await client.from("admin_users").select("id").limit(1);

    if (error) {
      console.error("Supabase health check failed", { code: error.code });
      return NextResponse.json(
        { status: "unavailable", service: "supabase" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { status: "ok", service: "supabase" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Supabase health check could not be completed");
    return NextResponse.json(
      { status: "unavailable", service: "supabase" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

import { NextResponse } from "next/server";

import { siteVisitTimeSlots } from "@/features/projects/plot-lead-schema";
import { isBookableDate, isBookableTime } from "@/lib/leads/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function jsonResponse(body: { error: string }, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!isBookableDate(date)) {
    return jsonResponse({ error: "Choose today or a future date" }, 400);
  }

  try {
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from("site_visits")
      .select("visit_time")
      .eq("visit_date", date)
      .in("status", ["requested", "confirmed"]);

    if (error) {
      console.error("Site visit availability lookup failed", { code: error.code });
      return jsonResponse({ error: "Availability is temporarily unavailable" }, 503);
    }

    const bookedSlots = new Set(data.map((visit) => visit.visit_time.slice(0, 5)));
    const availableSlots = siteVisitTimeSlots.filter(
      (slot) => !bookedSlots.has(slot) && isBookableTime(date, slot),
    );
    return NextResponse.json({ availableSlots }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(
      "Site visit availability lookup failed",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return jsonResponse({ error: "Availability is temporarily unavailable" }, 503);
  }
}

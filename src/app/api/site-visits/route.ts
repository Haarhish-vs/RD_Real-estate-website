import { NextResponse } from "next/server";

import { momithaPlots, momithaProject } from "@/features/projects/momitha-data";
import { siteVisitSchema } from "@/features/projects/plot-lead-schema";
import { createWhatsAppUrl, isBookableTime } from "@/lib/leads/server";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function jsonResponse(body: Record<string, string>, status: number) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: "Request origin is not allowed" }, 403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) {
    return jsonResponse({ error: "Request is too large" }, 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request body" }, 400);
  }

  const parsed = siteVisitSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Check the site visit details and try again" }, 400);
  }

  const values = parsed.data;
  if (!isBookableTime(values.visitDate, values.visitTime)) {
    return jsonResponse({ error: "Choose an available future visit time" }, 400);
  }

  const plot = momithaPlots.find((candidate) => candidate.id === values.plotId);
  if (!plot) {
    return jsonResponse({ error: "The selected plot could not be found" }, 400);
  }

  let whatsappUrl: string | null = null;
  try {
    const message = [
      "Hello RD HOMES, I would like to schedule a site visit.",
      `Project: ${momithaProject.name}`,
      `Plot: ${plot.id}`,
      `Brochure area: ${plot.brochureArea.toLocaleString("en-IN")} (unit not specified)`,
      `Name: ${values.fullName}`,
      `Mobile: ${values.mobileNumber}`,
      `Visit date: ${values.visitDate}`,
      `Preferred time: ${values.visitTime}`,
      `Visitors: ${values.visitorCount}`,
      `Additional requirements: ${values.requirements || "None"}`,
    ].join("\n");
    whatsappUrl = createWhatsAppUrl(message);
    const client = createSupabaseServiceClient();
    const { error } = await client.from("site_visits").insert({
      plot_id: plot.id,
      plot_area: plot.brochureArea,
      project_name: momithaProject.name,
      full_name: values.fullName,
      mobile_number: values.mobileNumber,
      visit_date: values.visitDate,
      visit_time: values.visitTime,
      visitor_count: values.visitorCount,
      requirements: values.requirements || null,
    });

    if (error?.code === "23505") {
      return jsonResponse(
        { error: "That time was just booked. Choose another available time." },
        409,
      );
    }
    if (error) {
      console.error("Site visit could not be saved", { code: error.code });
      return NextResponse.json(
        {
          error: "We could not save your visit request. Continue on WhatsApp to send it directly.",
          whatsappUrl,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { success: "Site visit request saved", whatsappUrl },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Site visit submission failed",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return NextResponse.json(
      {
        error: "Site visit service is unavailable. Continue on WhatsApp to send it directly.",
        ...(whatsappUrl ? { whatsappUrl } : {}),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

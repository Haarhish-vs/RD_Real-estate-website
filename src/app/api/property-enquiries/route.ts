import { NextResponse } from "next/server";

import { momithaPlots, momithaProject } from "@/features/projects/momitha-data";
import { propertyEnquirySchema } from "@/features/projects/plot-lead-schema";
import { createWhatsAppUrl } from "@/lib/leads/server";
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

  const parsed = propertyEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Check the enquiry details and try again" }, 400);
  }

  const values = parsed.data;
  const plot = momithaPlots.find((candidate) => candidate.id === values.plotId);
  if (!plot) {
    return jsonResponse({ error: "The selected plot could not be found" }, 400);
  }

  let whatsappUrl: string | null = null;
  try {
    const message = [
      "Hello RD HOMES, I would like to enquire about a plot.",
      `Project: ${momithaProject.name}`,
      `Plot: ${plot.id}`,
      `Brochure area: ${plot.brochureArea.toLocaleString("en-IN")} (unit not specified)`,
      `Name: ${values.fullName}`,
      `Mobile: ${values.mobileNumber}`,
      `Email: ${values.email || "Not provided"}`,
      `Enquiry: ${values.enquiryType.replaceAll("_", " ")}`,
      `Message: ${values.message || "Not provided"}`,
    ].join("\n");
    whatsappUrl = createWhatsAppUrl(message);
    const client = createSupabaseServiceClient();
    const { error } = await client.from("property_enquiries").insert({
      plot_id: plot.id,
      plot_area: plot.brochureArea,
      project_name: momithaProject.name,
      full_name: values.fullName,
      mobile_number: values.mobileNumber,
      email: values.email || null,
      enquiry_type: values.enquiryType,
      message: values.message || null,
    });

    if (error) {
      console.error("Property enquiry could not be saved", { code: error.code });
      return NextResponse.json(
        {
          error: "We could not save your enquiry. Continue on WhatsApp to send it directly.",
          whatsappUrl,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { success: "Enquiry saved", whatsappUrl },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Property enquiry submission failed",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return NextResponse.json(
      {
        error: "Enquiry service is unavailable. Continue on WhatsApp to send it directly.",
        ...(whatsappUrl ? { whatsappUrl } : {}),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

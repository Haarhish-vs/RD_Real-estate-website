import { NextResponse } from "next/server";

import { houseEnquirySchema } from "@/features/construction/house-enquiry-schema";
import { createWhatsAppUrl } from "@/lib/leads/server";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  if (Number(request.headers.get("content-length") ?? 0) > 4000) {
    return NextResponse.json({ error: "Request is too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = houseEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your details and try again" }, { status: 400 });
  }

  const { fullName, phoneNumber, interest } = parsed.data;
  const interestLabels = {
    site_visit: "Schedule Site Visit — Mohitha Avenue, Okai, Kudavasal",
    floor_plan: "Request Floor Plan & Pricing Brochure",
    construction: "Custom Turnkey House Construction Enquiry",
  };
  const message = [
    "Hello RD HOMES, I would like to enquire about the Mohitha Avenue home.",
    "Property: Independent contemporary 2 BHK villa",
    "Location: Mohitha Avenue, Okai, Kudavasal",
    "Built-up area: 1,150 Sq.Ft.",
    "Plot area: 1,495 Sq.Ft.",
    `Name: ${fullName}`,
    `Phone: ${phoneNumber}`,
    `Interest: ${interestLabels[interest]}`,
  ].join("\n");

  let whatsappUrl: string | null = null;
  try {
    whatsappUrl = createWhatsAppUrl(message);
    const client = createSupabaseServiceClient();
    const { error } = await client.from("enquiries").insert({
      full_name: fullName,
      phone: phoneNumber,
      enquiry_type: interest,
      status: "new",
      source: "website",
      message: `House experience enquiry: ${interestLabels[interest]}`,
    });

    if (error) {
      console.error("House enquiry could not be saved", { code: error.code });
      return NextResponse.json(
        {
          error: "We could not save your enquiry. Continue on WhatsApp to send it directly.",
          whatsappUrl,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { whatsappUrl },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "House enquiry WhatsApp handoff could not be prepared",
      error instanceof Error ? error.message : "Unknown server error",
    );
    return NextResponse.json(
      { error: "Enquiry service is temporarily unavailable", ...(whatsappUrl ? { whatsappUrl } : {}) },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

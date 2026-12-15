import { NextResponse } from "next/server";
import { z } from "zod";

import { isSameOriginRequest } from "@/lib/admin/origin";
import { requireAdminApi } from "@/lib/admin/session";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const sourceSchema = z.enum(["enquiries", "property_enquiries", "site_visits"]);
const enquiryStatuses = z.enum(["new", "contacted", "qualified", "closed"]);
const visitStatuses = z.enum(["requested", "confirmed", "cancelled"]);
const updateSchema = z.object({
  id: z.string().uuid(),
  source: sourceSchema,
  status: z.string().trim().min(2).max(40),
  admin_notes: z.string().trim().max(4000),
});

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }
    const client = createSupabaseServiceClient();
    const [enquiries, propertyEnquiries, siteVisits] = await Promise.all([
      client.from("enquiries").select("*").order("created_at", { ascending: false }).limit(200),
      client.from("property_enquiries").select("*").order("created_at", { ascending: false }).limit(200),
      client.from("site_visits").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    const failed = [enquiries, propertyEnquiries, siteVisits].find((result) => result.error);
    if (failed?.error) {
      console.error("Admin enquiries could not be loaded", { code: failed.error.code });
      return response({ error: "Enquiries are temporarily unavailable" }, 503);
    }

    const items = [
      ...(enquiries.data ?? []).map((item) => ({
        id: item.id,
        source: "enquiries" as const,
        name: item.full_name,
        phone: item.phone,
        email: item.email,
        enquiry_type: item.enquiry_type,
        message: item.message,
        status: item.status,
        admin_notes: item.admin_notes,
        created_at: item.created_at,
      })),
      ...(propertyEnquiries.data ?? []).map((item) => ({
        id: item.id,
        source: "property_enquiries" as const,
        name: item.full_name,
        phone: item.mobile_number,
        email: item.email,
        enquiry_type: item.enquiry_type,
        message: item.message,
        status: item.status,
        admin_notes: item.admin_notes,
        created_at: item.created_at,
      })),
      ...(siteVisits.data ?? []).map((item) => ({
        id: item.id,
        source: "site_visits" as const,
        name: item.full_name,
        phone: item.mobile_number,
        email: null,
        enquiry_type: "site_visit",
        message: item.requirements,
        status: item.status,
        admin_notes: item.admin_notes,
        created_at: item.created_at,
      })),
    ].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

    return response({ items });
  } catch {
    console.error("Admin enquiries request could not be completed");
    return response({ error: "Enquiries are temporarily unavailable" }, 503);
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return response({ error: "Request origin is not allowed" }, 403);
  }

  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return response({ error: "Invalid request body" }, 400);
    }
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return response({ error: "Check the enquiry status and notes and try again" }, 400);
    }
    const { id, source, status, admin_notes } = parsed.data;
    const allowedStatus = source === "site_visits"
      ? visitStatuses.safeParse(status)
      : enquiryStatuses.safeParse(status);
    if (!allowedStatus.success) {
      return response({ error: "Choose a valid status for this enquiry type" }, 400);
    }

    const client = createSupabaseServiceClient();
    const result = source === "enquiries"
      ? await client.from("enquiries").update({ status, admin_notes }).eq("id", id).select("id").maybeSingle()
      : source === "property_enquiries"
        ? await client.from("property_enquiries").update({ status, admin_notes }).eq("id", id).select("id").maybeSingle()
        : await client.from("site_visits").update({ status, admin_notes }).eq("id", id).select("id").maybeSingle();

    if (result.error || !result.data) {
      console.error("Admin enquiry could not be updated", {
        source,
        code: result.error?.code,
      });
      return response({ error: "The enquiry could not be updated" }, 503);
    }
    return response({ success: true });
  } catch {
    console.error("Admin enquiry update could not be completed");
    return response({ error: "The enquiry could not be updated" }, 503);
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return response({ error: "Request origin is not allowed" }, 403);
  }

  try {
    if (!(await requireAdminApi())) {
      return response({ error: "Authentication required" }, 401);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return response({ error: "Invalid request body" }, 400);
    }
    const parsed = z.object({ id: z.string().uuid(), source: sourceSchema }).safeParse(body);
    if (!parsed.success) {
      return response({ error: "A valid enquiry is required" }, 400);
    }

    const client = createSupabaseServiceClient();
    const result = parsed.data.source === "enquiries"
      ? await client.from("enquiries").delete().eq("id", parsed.data.id)
      : parsed.data.source === "property_enquiries"
        ? await client.from("property_enquiries").delete().eq("id", parsed.data.id)
        : await client.from("site_visits").delete().eq("id", parsed.data.id);
    if (result.error) {
      console.error("Admin enquiry could not be deleted", {
        source: parsed.data.source,
        code: result.error.code,
      });
      return response({ error: "The enquiry could not be deleted" }, 503);
    }
    return response({ success: true });
  } catch {
    console.error("Admin enquiry deletion could not be completed");
    return response({ error: "The enquiry could not be deleted" }, 503);
  }
}

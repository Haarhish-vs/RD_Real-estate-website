import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    if (!(await requireAdminApi())) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    const client = createSupabaseServiceClient();
    const counts = await Promise.all([
      client.from("projects").select("id", { count: "exact", head: true }),
      client.from("enquiries").select("id", { count: "exact", head: true }),
      client.from("property_enquiries").select("id", { count: "exact", head: true }),
      client.from("site_visits").select("id", { count: "exact", head: true }),
      client.from("services").select("id", { count: "exact", head: true }),
      client.from("project_gallery").select("id", { count: "exact", head: true }),
    ]);

    const errorIndex = counts.findIndex((result) => result.error);
    if (errorIndex !== -1) {
      console.error("Admin overview counts could not be loaded", {
        code: counts[errorIndex].error?.code,
      });
      return NextResponse.json(
        { error: "Dashboard statistics are temporarily unavailable" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const [projects, enquiries, propertyEnquiries, siteVisits, services, gallery] = counts;
    return NextResponse.json(
      {
        stats: {
          projects: projects.count ?? 0,
          enquiries: (enquiries.count ?? 0) + (propertyEnquiries.count ?? 0),
          siteVisits: siteVisits.count ?? 0,
          services: services.count ?? 0,
          gallery: gallery.count ?? 0,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Admin overview request could not be completed");
    return NextResponse.json(
      { error: "Dashboard statistics are temporarily unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

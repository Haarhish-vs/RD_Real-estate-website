import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApi } from "@/lib/admin/session";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { createMediaUploadSignature } from "@/lib/cloudinary/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  try {
    const admin = await requireAdminApi();
    if (!admin) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    const parsed = z.object({ resourceType: z.enum(["image", "video"]) }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Choose an image or video upload" }, { status: 400 });
    }

    const signature = createMediaUploadSignature(
      Math.floor(Date.now() / 1000),
      parsed.data.resourceType,
    );
    return NextResponse.json(signature, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    console.error("Cloudinary upload signature could not be created");
    return NextResponse.json(
      { error: "Upload signing is temporarily unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

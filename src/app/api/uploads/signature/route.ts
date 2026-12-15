import { NextResponse } from "next/server";

import { requireAdminApi } from "@/lib/admin/session";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { createImageUploadSignature } from "@/lib/cloudinary/server";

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

    const signature = createImageUploadSignature(Math.floor(Date.now() / 1000));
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

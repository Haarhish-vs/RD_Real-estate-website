import { NextResponse } from "next/server";

import { isSameOriginRequest } from "@/lib/admin/origin";
import { revokeCurrentAdminSession } from "@/lib/admin/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin is not allowed" }, { status: 403 });
  }

  try {
    await revokeCurrentAdminSession();
    return NextResponse.json({ success: "Signed out" }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    console.error("Admin logout could not revoke the session");
    return NextResponse.json(
      { error: "Sign-out could not be confirmed" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

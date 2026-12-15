import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  clearLoginRateLimit,
  consumeLoginRateLimit,
  createLoginRateLimitKeys,
} from "@/lib/admin/rate-limit";
import { createAdminSession } from "@/lib/admin/session";
import {
  performDummyPasswordWork,
  verifyAdminPassword,
} from "@/lib/admin/password";
import { isSameOriginRequest } from "@/lib/admin/origin";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(256),
});

function getClientIp(request: Request): string | null {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) {
    return realIp;
  }

  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedIp && isIP(forwardedIp) ? forwardedIp : null;
}

function jsonResponse(
  body: Record<string, string>,
  status: number,
  headers?: HeadersInit,
) {
  const response = NextResponse.json(body, { status, headers });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: "Request origin is not allowed" }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid request body" }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Enter a valid email and password" }, 400);
  }

  try {
    const { email, password } = parsed.data;
    const rateLimitKeys = createLoginRateLimitKeys(email, getClientIp(request));
    const rateLimit = await consumeLoginRateLimit(rateLimitKeys);
    if (!rateLimit.allowed) {
      return jsonResponse(
        { error: "Too many sign-in attempts. Try again later." },
        429,
        { "Retry-After": String(rateLimit.retryAfterSeconds) },
      );
    }

    const client = createSupabaseServiceClient();
    const escapedEmail = email.replace(/[\\%_]/g, "\\$&");
    const { data: admin, error: lookupError } = await client
      .from("admin_users")
      .select("id, password_hash, is_active")
      .ilike("email", escapedEmail)
      .maybeSingle();

    if (lookupError) {
      console.error("Admin login account lookup failed", { code: lookupError.code });
      return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
    }

    const passwordMatches = admin
      ? await verifyAdminPassword(admin.password_hash, password)
      : await performDummyPasswordWork(password).then(() => false);

    if (!admin || !admin.is_active || !passwordMatches) {
      return jsonResponse({ error: "Invalid email or password" }, 401);
    }

    const { error: updateError } = await client
      .from("admin_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", admin.id);
    if (updateError) {
      console.error("Admin login timestamp update failed", { code: updateError.code });
      return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
    }

    await clearLoginRateLimit(rateLimitKeys);
    await createAdminSession(admin.id);
    return jsonResponse({ success: "Signed in" }, 200);
  } catch {
    console.error("Admin login could not be completed");
    return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
  }
}

import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  clearLoginRateLimit,
  consumeLoginRateLimit,
  createLoginRateLimitKeys,
} from "@/lib/admin/rate-limit";
import { isSameOriginRequest } from "@/lib/admin/origin";
import {
  createSupabaseAuthServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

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

    const client = await createSupabaseAuthServerClient();
    const { data: authData, error: signInError } = await client.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError || !authData.user) {
      return jsonResponse({ error: "Invalid email or password" }, 401);
    }

    const serviceClient = createSupabaseServiceClient();
    const { data: admin, error: lookupError } = await serviceClient
      .from("admin_users")
      .select("id, auth_user_id, email, is_active")
      .eq("auth_user_id", authData.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (lookupError) {
      console.error("Admin login account lookup failed", { code: lookupError.code });
      await client.auth.signOut({ scope: "local" });
      return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
    }

    if (
      !admin ||
      admin.email.toLowerCase() !== authData.user.email?.toLowerCase()
    ) {
      await client.auth.signOut({ scope: "local" });
      return jsonResponse({ error: "Invalid email or password" }, 401);
    }

    const { error: updateError } = await serviceClient
      .from("admin_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", admin.id);
    if (updateError) {
      console.error("Admin login timestamp update failed", { code: updateError.code });
      await client.auth.signOut({ scope: "local" });
      return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
    }

    await clearLoginRateLimit(rateLimitKeys, rateLimit.fallbackToSupabaseAuth);
    return jsonResponse({ success: "Signed in" }, 200);
  } catch (error) {
    console.error("Admin login could not be completed", {
      reason: error instanceof Error ? error.message : "Unknown server error",
    });
    return jsonResponse({ error: "Sign-in is temporarily unavailable" }, 503);
  }
}

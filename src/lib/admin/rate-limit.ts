import "server-only";

import { createHmac } from "node:crypto";

import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getSupabaseEnvironment } from "@/lib/supabase/env";

const WINDOW_SECONDS = 15 * 60;
const BLOCK_SECONDS = 15 * 60;
const EMAIL_MAX_ATTEMPTS = 8;
const IP_MAX_ATTEMPTS = 30;

let rateLimitFallbackLogged = false;

export type LoginRateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
  fallbackToSupabaseAuth: boolean;
};

export type LoginRateLimitKeys = {
  emailKey: string;
  ipKey: string | null;
};

export function createLoginRateLimitKeys(email: string, ip: string | null): LoginRateLimitKeys {
  const { serviceRoleKey } = getSupabaseEnvironment();
  const hash = (value: string) =>
    createHmac("sha256", serviceRoleKey).update(value).digest("hex");

  return {
    emailKey: hash(`admin-login:email:${email}`),
    ipKey: ip ? hash(`admin-login:ip:${ip}`) : null,
  };
}

async function consumeKey(keyHash: string, maxAttempts: number): Promise<LoginRateLimitResult> {
  const client = createSupabaseServiceClient();
  const { data, error } = await client.rpc("consume_admin_login_attempt", {
    p_key_hash: keyHash,
    p_max_attempts: maxAttempts,
    p_window_seconds: WINDOW_SECONDS,
    p_block_seconds: BLOCK_SECONDS,
  });

  if (error?.code === "PGRST202") {
    if (!rateLimitFallbackLogged) {
      rateLimitFallbackLogged = true;
      console.error(
        "Admin login rate-limit migration is missing; relying on Supabase Auth rate limits",
        { code: error.code },
      );
    }
    return {
      allowed: true,
      retryAfterSeconds: 0,
      fallbackToSupabaseAuth: true,
    };
  }
  if (error) {
    console.error("Admin login rate-limit check failed", { code: error.code });
    throw new Error("Unable to check admin login rate limit");
  }
  if (!data?.[0]) {
    console.error("Admin login rate-limit check returned no result");
    throw new Error("Unable to check admin login rate limit");
  }

  return {
    allowed: data[0].allowed,
    retryAfterSeconds: data[0].retry_after_seconds,
    fallbackToSupabaseAuth: false,
  };
}

export async function consumeLoginRateLimit(
  keys: LoginRateLimitKeys,
): Promise<LoginRateLimitResult> {
  const results = await Promise.all([
    consumeKey(keys.emailKey, EMAIL_MAX_ATTEMPTS),
    ...(keys.ipKey ? [consumeKey(keys.ipKey, IP_MAX_ATTEMPTS)] : []),
  ]);
  const blocked = results.filter((result) => !result.allowed);

  return {
    allowed: blocked.length === 0,
    retryAfterSeconds: blocked.reduce(
      (longest, result) => Math.max(longest, result.retryAfterSeconds),
      0,
    ),
    fallbackToSupabaseAuth: results.some((result) => result.fallbackToSupabaseAuth),
  };
}

export async function clearLoginRateLimit(
  keys: LoginRateLimitKeys,
  fallbackToSupabaseAuth: boolean,
): Promise<void> {
  if (fallbackToSupabaseAuth) return;

  const client = createSupabaseServiceClient();
  const { error } = await client.rpc("clear_admin_login_attempt", {
    p_key_hash: keys.emailKey,
  });
  if (error?.code === "PGRST202") {
    if (!rateLimitFallbackLogged) {
      rateLimitFallbackLogged = true;
      console.error(
        "Admin login rate-limit migration is missing; relying on Supabase Auth rate limits",
        { code: error.code },
      );
    }
    return;
  }
  if (error) {
    throw new Error("Unable to reset admin login rate limit");
  }
}

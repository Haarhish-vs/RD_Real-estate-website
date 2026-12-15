import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseServiceClient } from "@/lib/supabase/server";

const SESSION_TTL_SECONDS = 8 * 60 * 60;
const COOKIE_NAME =
  process.env.NODE_ENV === "production" ? "__Host-rd_admin_session" : "rd_admin_session";

export type AdminIdentity = {
  id: string;
  email: string;
  fullName: string;
};

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAdminSession(adminId: string): Promise<void> {
  const client = createSupabaseServiceClient();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const { error } = await client.from("admin_sessions").insert({
    admin_user_id: adminId,
    token_hash: hashSessionToken(token),
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    throw new Error("Unable to create admin session");
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

async function findCurrentAdmin(): Promise<AdminIdentity | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const client = createSupabaseServiceClient();
  const { data: session, error: sessionError } = await client
    .from("admin_sessions")
    .select("admin_user_id, expires_at, revoked_at")
    .eq("token_hash", hashSessionToken(token))
    .maybeSingle();

  if (sessionError) {
    throw new Error("Admin session lookup failed");
  }

  if (
    !session ||
    session.revoked_at !== null ||
    new Date(session.expires_at).getTime() <= Date.now()
  ) {
    return null;
  }

  const { data: admin, error: adminError } = await client
    .from("admin_users")
    .select("id, email, full_name, is_active")
    .eq("id", session.admin_user_id)
    .maybeSingle();

  if (adminError) {
    throw new Error("Admin account lookup failed");
  }

  if (!admin || !admin.is_active) {
    return null;
  }

  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.full_name,
  };
}

export async function getCurrentAdmin(): Promise<AdminIdentity | null> {
  try {
    return await findCurrentAdmin();
  } catch {
    console.error("Admin session verification could not be completed");
    return null;
  }
}

export async function requireAdminPage(): Promise<AdminIdentity> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}

export async function requireAdminApi(): Promise<AdminIdentity | null> {
  return findCurrentAdmin();
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  let revokeError: string | null = null;

  try {
    if (token) {
      const client = createSupabaseServiceClient();
      const { error } = await client
        .from("admin_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", hashSessionToken(token))
        .is("revoked_at", null);

      if (error) {
        revokeError = error.code || "database_error";
      }
    }
  } finally {
    cookieStore.delete(COOKIE_NAME);
  }

  if (revokeError) {
    throw new Error("Unable to revoke admin session");
  }
}

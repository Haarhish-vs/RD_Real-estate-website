import "server-only";

import { redirect } from "next/navigation";

import {
  createSupabaseAuthServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

export type AdminIdentity = {
  id: string;
  email: string;
  fullName: string;
};

async function findCurrentAdmin(): Promise<AdminIdentity | null> {
  const client = await createSupabaseAuthServerClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError?.name === "AuthSessionMissingError") {
    return null;
  }
  if (authError) {
    throw new Error("Admin authentication could not be verified");
  }
  if (!authData.user) {
    return null;
  }

  const serviceClient = createSupabaseServiceClient();
  const { data: admin, error: adminError } = await serviceClient
    .from("admin_users")
    .select("id, auth_user_id, email, full_name, is_active")
    .eq("auth_user_id", authData.user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminError) {
    throw new Error("Admin account lookup failed");
  }

  if (!admin || admin.email.toLowerCase() !== authData.user.email?.toLowerCase()) {
    return null;
  }

  return {
    id: admin.id,
    email: admin.email,
    fullName: admin.full_name,
  };
}

export async function getCurrentAdmin(): Promise<AdminIdentity | null> {
  return findCurrentAdmin();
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
  const client = await createSupabaseAuthServerClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) {
    throw new Error("Unable to revoke admin session");
  }
}

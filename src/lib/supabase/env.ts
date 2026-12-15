import "server-only";

export type SupabaseEnvironment = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
};

function requiredServerEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }
  return value;
}

export function getSupabaseEnvironment(): SupabaseEnvironment {
  const url = requiredServerEnvironmentVariable("SUPABASE_URL");
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
      throw new Error();
    }
  } catch {
    throw new Error("SUPABASE_URL must be a valid HTTPS URL or localhost URL");
  }

  return {
    url,
    anonKey: requiredServerEnvironmentVariable("SUPABASE_ANON_KEY"),
    serviceRoleKey: requiredServerEnvironmentVariable("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

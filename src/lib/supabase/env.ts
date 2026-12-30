import "server-only";

export type SupabaseEnvironment = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
};

export type SupabasePublicEnvironment = {
  url: string;
  anonKey: string;
};

function requiredServerEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required server environment variable: ${name}`);
  }
  return value;
}

function getSupabaseUrl(): string {
  const url = requiredServerEnvironmentVariable("SUPABASE_URL");
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
      throw new Error();
    }
  } catch {
    throw new Error("SUPABASE_URL must be a valid HTTPS URL or localhost URL");
  }
  return url;
}

export function getSupabasePublicEnvironment(): SupabasePublicEnvironment {
  return {
    url: getSupabaseUrl(),
    anonKey: requiredServerEnvironmentVariable("SUPABASE_ANON_KEY"),
  };
}

export function getSupabaseEnvironment(): SupabaseEnvironment {
  return {
    ...getSupabasePublicEnvironment(),
    serviceRoleKey: requiredServerEnvironmentVariable("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

export function getWhatsAppNumber(): string {
  // Accept "+91 98765 43210" or a bare 10-digit Indian mobile number as well as digits only.
  const digits = requiredServerEnvironmentVariable("WHATSAPP_NUMBER").replace(/\D/g, "");
  const whatsappNumber = digits.length === 10 ? `91${digits}` : digits;
  if (!/^[1-9]\d{7,14}$/.test(whatsappNumber)) {
    throw new Error("WHATSAPP_NUMBER must use international format with digits only");
  }
  return whatsappNumber;
}

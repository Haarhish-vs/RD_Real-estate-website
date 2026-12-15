import { createClient } from "@supabase/supabase-js";
import * as argon2 from "argon2";
import { readFile, writeFile } from "node:fs/promises";

const bootstrapVariableNames = [
  "BOOTSTRAP_ADMIN_EMAIL",
  "BOOTSTRAP_ADMIN_FULL_NAME",
  "BOOTSTRAP_ADMIN_PASSWORD",
];
const envFilePath = new URL("../.env.local", import.meta.url);

function requiredEnvironmentVariable(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function removeBootstrapVariablesFromEnvFile() {
  try {
    const currentEnv = await readFile(envFilePath, "utf8");
    const namesPattern = bootstrapVariableNames.join("|");
    const sanitizedEnv = currentEnv
      .split(/\r?\n/)
      .filter((line) => !new RegExp(`^\\s*(?:${namesPattern})\\s*=`).test(line))
      .join("\n");
    await writeFile(envFilePath, sanitizedEnv, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new Error("Could not remove temporary bootstrap variables");
    }
  }

  for (const name of bootstrapVariableNames) {
    delete process.env[name];
  }
}

const email = requiredEnvironmentVariable("BOOTSTRAP_ADMIN_EMAIL").toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("BOOTSTRAP_ADMIN_EMAIL must be a valid email address");
}

const supabaseUrl = requiredEnvironmentVariable("SUPABASE_URL");
const serviceRoleKey = requiredEnvironmentVariable("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

const escapedEmail = email.replace(/[\\%_]/g, "\\$&");
const { data: existingAdmin, error: lookupError } = await supabase
  .from("admin_users")
  .select("id")
  .ilike("email", escapedEmail)
  .maybeSingle();

if (lookupError) {
  throw new Error("Could not safely check for an existing admin account");
}

if (existingAdmin) {
  await removeBootstrapVariablesFromEnvFile();
  console.log("An admin account already exists; no account changes were made.");
} else {
  const fullName = requiredEnvironmentVariable("BOOTSTRAP_ADMIN_FULL_NAME");
  const password = requiredEnvironmentVariable("BOOTSTRAP_ADMIN_PASSWORD");
  if (password.length < 16 || password.length > 256) {
    throw new Error("BOOTSTRAP_ADMIN_PASSWORD must be between 16 and 256 characters");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  });
  const { error: insertError } = await supabase.from("admin_users").insert({
    email,
    full_name: fullName,
    password_hash: passwordHash,
    is_active: true,
  });

  if (insertError) {
    throw new Error("Could not create the initial admin account");
  }

  await removeBootstrapVariablesFromEnvFile();
  console.log("Initial admin account created; temporary bootstrap variables were removed.");
}

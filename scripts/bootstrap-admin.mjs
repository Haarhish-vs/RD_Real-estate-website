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

const { data: adminRows, error: lookupError } = await supabase
  .from("admin_users")
  .select("id, auth_user_id, email, full_name, is_active")
  .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
  .limit(2);

if (lookupError) {
  throw new Error("Could not safely check for an existing admin account");
}

if (adminRows.length > 1) {
  throw new Error("Multiple admin profiles match the bootstrap email");
}

const fullName = requiredEnvironmentVariable("BOOTSTRAP_ADMIN_FULL_NAME");
const password = requiredEnvironmentVariable("BOOTSTRAP_ADMIN_PASSWORD");
if (password.length < 16 || password.length > 256) {
  throw new Error("BOOTSTRAP_ADMIN_PASSWORD must be between 16 and 256 characters");
}

const { data: profiles, error: profilesError } = await supabase
  .from("admin_users")
  .select("id, auth_user_id")
  .limit(2);

if (profilesError) {
  throw new Error("Could not safely verify the existing admin profiles");
}
if (!adminRows[0] && profiles.length > 1) {
  throw new Error("Multiple admin profiles exist; refusing to choose one automatically");
}
if (!adminRows[0] && profiles[0]?.auth_user_id) {
  throw new Error("The existing admin profile is linked to another Auth account");
}

const { data: userPage, error: usersError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (usersError) {
  throw new Error("Could not check Supabase Auth for the bootstrap account");
}

const existingAuthUser = userPage.users.find(
  (user) => user.email?.toLowerCase() === email,
);
let authUser = existingAuthUser;

if (adminRows[0]?.auth_user_id && adminRows[0].auth_user_id !== existingAuthUser?.id) {
  throw new Error("The existing admin profile is linked to a different Auth user");
}

if (authUser) {
  const { data, error } = await supabase.auth.admin.updateUserById(authUser.id, {
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    throw new Error("Could not update the existing Supabase Auth account");
  }
  authUser = data.user;
} else {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    throw new Error("Could not create the Supabase Auth admin account");
  }
  authUser = data.user;
}

const passwordHash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
});
const profile = adminRows[0] ?? profiles[0];
const profileResult = profile
  ? await supabase
      .from("admin_users")
      .update({
        auth_user_id: authUser.id,
        email,
        full_name: fullName,
        password_hash: passwordHash,
        is_active: true,
      })
      .eq("id", profile.id)
  : await supabase.from("admin_users").insert({
      id: authUser.id,
      auth_user_id: authUser.id,
      email,
      full_name: fullName,
      password_hash: passwordHash,
      is_active: true,
    });

if (profileResult.error) {
  throw new Error("Could not link the Supabase Auth account to the admin profile");
}

await removeBootstrapVariablesFromEnvFile();
console.log("Supabase Auth admin account created and linked; temporary bootstrap variables were removed.");

import "server-only";

import * as argon2 from "argon2";
import * as bcrypt from "bcryptjs";

const ARGON2_OPTIONS: argon2.HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
};

export function hashAdminPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyAdminPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  if (passwordHash.startsWith("$argon2id$")) {
    return argon2.verify(passwordHash, password);
  }

  if (/^\$2[aby]\$/.test(passwordHash)) {
    return bcrypt.compare(password, passwordHash);
  }

  await performDummyPasswordWork("invalid-stored-password-hash");
  return false;
}

export async function performDummyPasswordWork(password: string): Promise<void> {
  await hashAdminPassword(password);
}

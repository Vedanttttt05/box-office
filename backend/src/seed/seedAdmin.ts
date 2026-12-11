import { z } from "zod";
import { hashPassword } from "../lib/password";
import { userRepository } from "../repositories/userRepository";
import { MIN_PASSWORD_LENGTH, normalizedEmail } from "../validation/authSchemas";

const DEFAULT_ADMIN_NAME = "Admin";

/** The admin's details come from the environment, never from source code. */
const adminEnvSchema = z.object({
  ADMIN_EMAIL: normalizedEmail("ADMIN_EMAIL is required").pipe(
    z.email({ error: "ADMIN_EMAIL must be a valid email address" }),
  ),
  ADMIN_PASSWORD: z
    .string({ error: "ADMIN_PASSWORD is required" })
    .min(MIN_PASSWORD_LENGTH, `ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`),
  // Blank counts as unset, since .env files often carry `ADMIN_NAME=`.
  ADMIN_NAME: z
    .string()
    .optional()
    .transform((name) => name?.trim() || DEFAULT_ADMIN_NAME),
});

/**
 * Ensures exactly one ADMIN account exists for ADMIN_EMAIL. Safe to re-run:
 * an existing user with that email is promoted and their password is reset
 * to ADMIN_PASSWORD.
 * @param env Usually process.env; passed in so tests need not mutate it.
 * @throws Error naming the offending variable when the configuration is invalid.
 */
export async function seedAdmin(env: Record<string, string | undefined>): Promise<{ email: string }> {
  const parsed = adminEnvSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0].message);
  }

  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name } = parsed.data;
  const passwordHash = await hashPassword(password);
  const admin = await userRepository.upsertAdmin({ name, email, passwordHash });
  return { email: admin.email };
}

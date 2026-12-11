import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;

/**
 * Body of POST /api/auth/register. Fields are checked in order,
 * so the first failing one (name, then email, then password) is reported.
 */
export const registerSchema = z.object({
  name: z.string({ error: "Name is required" }).trim().min(1, "Name is required"),
  email: z.email({ error: "Email must be a valid email address" }),
  password: z
    .string({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` })
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Body of POST /api/auth/login. Only checks presence: format and length rules
 * belong to registration, and a wrong value should simply fail as bad credentials.
 */
export const loginSchema = z.object({
  email: z.string({ error: "Email is required" }).min(1, "Email is required"),
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

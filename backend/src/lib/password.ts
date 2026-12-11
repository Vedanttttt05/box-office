import bcrypt from "bcryptjs";

/** bcrypt cost factor: each +1 doubles the work to compute (and to brute-force) a hash. */
const SALT_ROUNDS = 10;

/** The single place passwords are hashed, so every account uses the same algorithm and cost. */
export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** Checks a plain-text password against a stored hash. */
export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

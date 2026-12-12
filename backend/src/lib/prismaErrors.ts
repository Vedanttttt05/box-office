import { Prisma } from "../generated/prisma/client";

/** Prisma's error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "P2002";

/** True when a Prisma write failed because it would break a unique index. */
export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === UNIQUE_VIOLATION;
}

import { Prisma } from "../generated/prisma/client";

/** Prisma's error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "P2002";

/** Prisma's error code for an update or delete whose target row does not exist. */
const RECORD_NOT_FOUND = "P2025";

const hasPrismaCode = (err: unknown, code: string): boolean =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;

/** True when a Prisma write failed because it would break a unique index. */
export function isUniqueViolation(err: unknown): boolean {
  return hasPrismaCode(err, UNIQUE_VIOLATION);
}

/** True when a Prisma update or delete found no row to act on. */
export function isRecordNotFound(err: unknown): boolean {
  return hasPrismaCode(err, RECORD_NOT_FOUND);
}

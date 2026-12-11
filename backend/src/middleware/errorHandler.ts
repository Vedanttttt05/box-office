import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { MalformedJsonError } from "../errors/requestErrors";

/** express.json() tags errors from unparseable bodies with this type. */
function isBodyParseError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { type?: unknown }).type === "entity.parse.failed";
}

/**
 * Last middleware in the chain: renders every error as `{ error: { code, message } }`.
 * Unexpected errors become a generic 500 so internals never reach the client.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  const error = isBodyParseError(err) ? new MalformedJsonError() : err;

  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }

  console.error(error);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
}

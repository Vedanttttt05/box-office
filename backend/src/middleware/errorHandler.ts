import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";

/**
 * Last middleware in the chain: renders every error as `{ error: { code, message } }`.
 * Unexpected errors become a generic 500 so internals never reach the client.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
}

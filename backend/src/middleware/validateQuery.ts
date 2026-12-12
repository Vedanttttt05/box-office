import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../errors/requestErrors";

/**
 * Validates `req.query` against a Zod schema before the controller runs.
 * Express 5 makes `req.query` read-only, so the parsed (converted) value is
 * put on `res.locals.query` instead; on failure the first issue becomes a
 * 400 VALIDATION_ERROR.
 */
export function validateQuery(schema: ZodType) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    res.locals.query = result.data;
    next();
  };
}

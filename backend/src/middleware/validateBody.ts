import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../errors/requestErrors";

/**
 * Validates `req.body` against a Zod schema before the controller runs.
 * On success the body is replaced with the parsed (e.g. trimmed) value;
 * on failure the first issue becomes a 400 VALIDATION_ERROR.
 */
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // With no body at all express.json() leaves req.body undefined; treat it as empty.
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    req.body = result.data;
    next();
  };
}

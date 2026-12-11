import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/client";
import { AuthRequiredError, ForbiddenError } from "../errors/authErrors";

/**
 * Guards a route to the given roles. Mount after requireAuth:
 * `router.post("/", requireAuth, requireRole("ADMIN"), handler)`.
 * @throws AuthRequiredError when there is no signed-in user (requireAuth missing).
 * @throws ForbiddenError when the user's role is not allowed.
 */
export function requireRole(...allowed: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthRequiredError();
    }
    if (!allowed.includes(req.user.role)) {
      throw new ForbiddenError();
    }
    next();
  };
}

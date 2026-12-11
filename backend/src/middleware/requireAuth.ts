import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "../generated/prisma/client";
import { AuthRequiredError, InvalidTokenError } from "../errors/authErrors";

/** The signed-in user, as recovered from a verified token. */
export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth on protected routes. */
      user?: AuthUser;
    }
  }
}

/** Claims the auth service puts in every token. */
type TokenClaims = jwt.JwtPayload & { sub: string; role: Role };

/** "Bearer <token>", scheme case-insensitive as HTTP allows. */
const BEARER = /^Bearer\s+(\S+)$/i;

/**
 * Guards a route: requires `Authorization: Bearer <token>` with a token signed
 * by this API and not expired, then exposes its owner as `req.user`.
 * @throws AuthRequiredError when no Bearer token is sent.
 * @throws InvalidTokenError when the token fails verification.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.headers.authorization?.match(BEARER)?.[1];
  if (!token) {
    throw new AuthRequiredError();
  }

  let claims: TokenClaims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET!) as TokenClaims;
  } catch {
    throw new InvalidTokenError();
  }

  req.user = { id: claims.sub, role: claims.role };
  next();
}

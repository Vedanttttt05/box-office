import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { User } from "../generated/prisma/client";
import { userRepository } from "../repositories/userRepository";

const SALT_ROUNDS = 10;
const TOKEN_TTL = "1d";

/** The user as the API exposes it: never includes the password hash. */
export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

/** What a successful register or login hands back to the client. */
export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Thrown when an email/password pair does not match a stored user. */
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
  }
}

/** Signs a token identifying the user and their role. */
function issueToken(user: User): string {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET!, {
    expiresIn: TOKEN_TTL,
  });
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function toAuthResult(user: User): AuthResult {
  return { token: issueToken(user), user: toPublicUser(user) };
}

/** Business rules for creating accounts and signing users in. */
export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await userRepository.create({ name, email, passwordHash });
    return toAuthResult(user);
  },

  /** @throws InvalidCredentialsError when the email is unknown or the password is wrong. */
  async login(email: string, password: string): Promise<AuthResult> {
    const user = await userRepository.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }
    return toAuthResult(user);
  },
};

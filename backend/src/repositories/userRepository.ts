import { prisma } from "../lib/prisma";
import type { User } from "../generated/prisma/client";

/** Data needed to persist a new user; the password must already be hashed. */
export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
}

/** Persistence access for users. The only auth module that talks to Prisma. */
export const userRepository = {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  create(data: NewUser): Promise<User> {
    return prisma.user.create({ data });
  },
};

import { prisma } from "../lib/prisma";
import { Prisma, type User } from "../generated/prisma/client";
import { EmailTakenError } from "../errors/authErrors";

/** Prisma's error code for a unique constraint violation. */
const UNIQUE_VIOLATION = "P2002";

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

  /**
   * Creates the user as an ADMIN, or promotes the existing user with that email
   * and replaces their password. The existing user's name is left as it was.
   */
  upsertAdmin(data: NewUser): Promise<User> {
    return prisma.user.upsert({
      where: { email: data.email },
      create: { ...data, role: "ADMIN" },
      update: { role: "ADMIN", passwordHash: data.passwordHash },
    });
  },

  /**
   * Relies on the database's unique index on email, so two simultaneous
   * registrations with the same address cannot both succeed.
   * @throws EmailTakenError when the email is already in use.
   */
  async create(data: NewUser): Promise<User> {
    try {
      return await prisma.user.create({ data });
    } catch (err) {
      // email is the only unique column a caller supplies (id is generated).
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === UNIQUE_VIOLATION) {
        throw new EmailTakenError();
      }
      throw err;
    }
  },
};

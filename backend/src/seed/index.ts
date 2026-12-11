// CLI entry point: `npm run db:seed`. Loads .env before the Prisma client is created.
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { seedAdmin } from "./seedAdmin";

seedAdmin(process.env)
  .then(({ email }) => console.log(`Admin account ready: ${email}`))
  .catch((err: Error) => {
    console.error(`Seeding failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

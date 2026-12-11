// Loads .env.test before any test module imports the Prisma client.
require("dotenv").config({ path: require("path").join(__dirname, ".env.test"), override: true, quiet: true });

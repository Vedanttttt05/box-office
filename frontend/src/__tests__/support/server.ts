import { setupServer } from "msw/node";

/**
 * The mock backend API. It starts with no routes: each test installs the
 * responses it needs with `server.use(...)`, and they are reset after every test.
 */
export const server = setupServer();

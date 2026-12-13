import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** Where the backend API listens in development (`npm run dev` in backend/). */
const API_TARGET = "http://127.0.0.1:4000";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Same-origin /api calls in the browser, so the backend needs no CORS setup for development.
    proxy: { "/api": API_TARGET },
  },
  preview: {
    proxy: { "/api": API_TARGET },
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change less often than the app, so they get chunks of their own that stay cached.
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
            { name: "vendor", test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    // Dates are shown in the viewer's time zone; tests pin it so they read the same everywhere.
    env: { TZ: "UTC" },
    // Node 25+ ships its own localStorage global, which hides jsdom's browser one.
    execArgv: ["--no-experimental-webstorage"],
    setupFiles: ["src/__tests__/support/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // Tests type whole forms key by key, as a person would: filling in a new event takes
    // 3.5–5 s in jsdom, too close to Vitest's 5 s default, so it timed out now and then.
    testTimeout: 15_000,
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/__tests__/**", "src/main.tsx"],
    },
  },
});

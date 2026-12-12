import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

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
});

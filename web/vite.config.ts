import { defineConfig } from "vitest/config";

export default defineConfig({
  // In dev the API runs in `wrangler dev` on 8787. The proxy keeps everything same-origin, like production.
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://localhost:8787" } },
  test: { environment: "jsdom", include: ["test/**/*.test.{ts,tsx}"], css: { include: [/.+/] } },
});

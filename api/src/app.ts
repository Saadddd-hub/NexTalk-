import { BlazeError, createApp, type BlazeApp, type Handler } from "blazefw";
import { cors } from "blazefw/middleware/cors";
import { secureHdrs } from "blazefw/middleware/secure-headers";
import { rateLimit } from "blazefw/middleware/rate-limit";
import { registerChat } from "./routes/chat.js";
import { registerAdmin } from "./routes/admin.js";
import { registerLeads } from "./routes/leads.js";
import type { Env } from "./types/env.js";

const DEFAULT_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173";

export function parseOrigins(raw: string | undefined): string[] {
  return (raw ?? DEFAULT_ORIGINS)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== "*");
}

// Blaze ships its built-in middleware typed for BlazeRequest<never>; this narrows them to our Env.
export const asHandler = (mw: unknown) => mw as Handler<Env>;

export function createNexTalkApp(): BlazeApp<Env> {
  const app = createApp<Env>();

  app.use(asHandler(cors({
    origins: (req) => parseOrigins((req.env as unknown as Env | undefined)?.ALLOWED_ORIGINS),
    methods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    maxAge: 600,
  })));
  app.use(asHandler(secureHdrs()));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // 20 requests per 60 s per IP on the two routes that call the AI.
  const limiter = asHandler(rateLimit<Env>({ kvBinding: "RATE_KV", limit: 20, window: 60 }));
  registerChat(app, limiter);
  registerLeads(app, limiter);
  // Login attempts get their own, much tighter budget (5 per minute per IP).
  registerAdmin(app, asHandler(rateLimit<Env>({ kvBinding: "RATE_KV", limit: 5, window: 60, keyFn: (req) => `login:${req.ip}` })));

  app.notFound((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.onError((err, _req, res) => {
    // Details stay in the server log. The client only ever sees a generic message.
    console.error("request failed:", err instanceof Error ? err.message : "unknown error");
    if (err instanceof BlazeError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

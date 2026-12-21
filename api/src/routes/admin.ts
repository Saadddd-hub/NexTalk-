import { BlazeError, type BlazeApp, type Handler } from "blazefw";
import { LIMITS, type Lead } from "../contract.js";
import { COOKIE_NAME, SESSION_SECONDS, makeToken, passwordMatches, readCookie, verifyToken } from "../lib/admin-auth.js";
import { readJsonBody } from "../lib/validate.js";
import type { Env } from "../types/env.js";

const LIST_LEADS =
  "SELECT id, created_at, name, need, budget, timeline, label, reason FROM leads ORDER BY created_at DESC LIMIT ?";

/** Default deny: no configured password means no admin access at all. */
const requireAdmin: Handler<Env> = async (req, _res, next) => {
    const secret = req.env.ADMIN_PASSWORD;
  if (!secret) throw new BlazeError(503, "Admin is not configured");
  const token = readCookie(req.header("cookie"), COOKIE_NAME);
  if (!(await verifyToken(secret, token))) throw new BlazeError(401, "Unauthorized");
  next();
};

export function registerAdmin(app: BlazeApp<Env>, loginLimiter: Handler<Env>): void {
  app.post("/api/admin/login", loginLimiter, async (req, res) => {
    const secret = req.env.ADMIN_PASSWORD;
    if (!secret) throw new BlazeError(503, "Admin is not configured");
    const body = (await readJsonBody(req)) as { password?: unknown } | null;
    if (typeof body?.password !== "string" || body.password.length > 200) throw new BlazeError(422, "password must be a string");
    if (!(await passwordMatches(body.password, secret))) throw new BlazeError(401, "Wrong password");
    res
      .cookie(COOKIE_NAME, await makeToken(secret), {
        httpOnly: true,
        sameSite: "Strict",
        secure: req.url.startsWith("https:"),
        path: "/api/admin",
        maxAge: SESSION_SECONDS,
      })
      .json({ ok: true });
  });

  app.post("/api/admin/logout", (req, res) => {
    res
      .cookie(COOKIE_NAME, "", { httpOnly: true, sameSite: "Strict", secure: req.url.startsWith("https:"), path: "/api/admin", maxAge: 0 })
      .json({ ok: true });
  });

  app.get("/api/admin/session", requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/admin/leads", requireAdmin, async (req, res) => {
    const { results } = await req.env.DB.prepare(LIST_LEADS).bind(LIMITS.maxLeads).all<Lead>();
    res.json({ leads: results });
  });
}

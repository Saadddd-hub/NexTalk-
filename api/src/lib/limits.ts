import { BlazeError, type Handler } from "blazefw";
import type { Env } from "../types/env.js";

/** Rough price of each AI route. The label model is about 20 times dearer than one chat reply. */
export const COST = { chat: 1, label: 20 } as const;
const DEFAULT_DAILY_UNITS = 2000;

export const BUSY = "The demo has reached its limit for today. Please try again tomorrow.";

/** Per visitor limit, using Cloudflare's rate limiting binding. */
export const limiter: Handler<Env> = async (req, res, next) => {
  const { success } = await req.env.RATE_LIMITER.limit({ key: req.ip || "unknown" });
  if (!success) {
    res.header("Retry-After", "60");
    res.status(429).json({ error: "Too many messages. Wait a minute and try again." });
    return;
  }
  next();
};

/**
 * Whole-site daily cap. The counter goes up in one SQL statement, so parallel requests cannot slip past it.
 * If the counter cannot be read the request fails, so the AI never runs uncounted.
 */
export async function spend(env: Pick<Env, "DB" | "DAILY_UNITS">, units: number, now = new Date()): Promise<void> {
  const cap = Number(env.DAILY_UNITS) || DEFAULT_DAILY_UNITS;
  const [, counted] = await env.DB.batch<{ units: number }>([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, units INTEGER NOT NULL)"),
    env.DB.prepare(
      "INSERT INTO usage (day, units) VALUES (?1, ?2) ON CONFLICT (day) DO UPDATE SET units = units + ?2 RETURNING units",
    ).bind(now.toISOString().slice(0, 10), units),
  ]);
  if (counted!.results[0]!.units > cap) throw new BlazeError(429, BUSY);
}

export interface Env {
  AI: Ai;
  INDEX_KV: KVNamespace;
  /** Only the daily usage counter. */
  DB: D1Database;
  RATE_LIMITER: RateLimit;
  ALLOWED_ORIGINS?: string;
  DAILY_UNITS?: string;
}

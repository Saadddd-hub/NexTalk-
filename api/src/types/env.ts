export interface Env {
  AI: Ai;
  RATE_KV: KVNamespace;
  INDEX_KV: KVNamespace;
  DB: D1Database;
  /** Secret (wrangler secret put ADMIN_PASSWORD). Without it every admin route answers 503. */
  ADMIN_PASSWORD?: string;
  ALLOWED_ORIGINS?: string;
}

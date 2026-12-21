export interface Env {
  AI: Ai;
  RATE_KV: KVNamespace;
  INDEX_KV: KVNamespace;
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
}

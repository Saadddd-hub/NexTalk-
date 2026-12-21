import type { Chunk } from "./chunk.js";
import { chunkMarkdown } from "./chunk.js";
import { embed } from "./ai.js";
import { MODELS } from "./models.js";

export interface IndexedChunk extends Chunk {
  vector: number[];
}
export interface SearchIndex {
  hash: string;
  model: string;
  chunks: IndexedChunk[];
}

const KEY = "search-index:v1";

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function isIndex(v: unknown): v is SearchIndex {
  const x = v as SearchIndex | null;
  return !!x && typeof x.hash === "string" && typeof x.model === "string" && Array.isArray(x.chunks);
}

/** Lazy index (spec A6): load from KV, or build and store it when missing or when the business file changed. */
export async function getIndex(env: { AI: Ai; INDEX_KV: KVNamespace }, md: string): Promise<SearchIndex> {
  const hash = await sha256Hex(md);
  const raw = await env.INDEX_KV.get(KEY);
  if (raw) {
    try {
      const cached: unknown = JSON.parse(raw);
      if (isIndex(cached) && cached.hash === hash && cached.model === MODELS.embed) return cached;
    } catch {
      // corrupt cache: fall through and rebuild
    }
  }
  const chunks = chunkMarkdown(md);
  const vectors = await embed(env.AI, chunks.map((c) => `${c.heading}. ${c.text}`));
  const index: SearchIndex = {
    hash,
    model: MODELS.embed,
    chunks: chunks.map((c, i) => ({ ...c, vector: vectors[i]! })),
  };
  await env.INDEX_KV.put(KEY, JSON.stringify(index));
  return index;
}

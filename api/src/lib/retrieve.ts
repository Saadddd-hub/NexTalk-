import type { Retrieval, Source } from "../contract.js";
import { embed } from "./ai.js";
import { chunkMarkdown } from "./chunk.js";
import { getIndex } from "./index-store.js";
import { keywordSearch } from "./keyword.js";
import { cosine } from "./similarity.js";
import { BUSINESS_MD } from "../generated/business.js";

// UNVERIFIED starting value for bge-base cosine scores. Tune it from the eval (T20).
export const VECTOR_MIN_SCORE = 0.5;
const TOP_K = 2;

export interface RetrieveResult {
  sources: Source[];
  retrieval: Retrieval;
}

export async function retrieve(
  env: { AI: Ai; INDEX_KV: KVNamespace },
  query: string,
  md: string = BUSINESS_MD,
): Promise<RetrieveResult> {
  try {
    const index = await getIndex(env, md);
    const [qv] = await embed(env.AI, [query]);
    const sources = index.chunks
      .map((c) => ({ id: c.id, heading: c.heading, text: c.text, score: cosine(qv!, c.vector) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_K)
      .filter((s) => s.score >= VECTOR_MIN_SCORE)
      .map((s) => ({ ...s, score: Number(s.score.toFixed(3)) }));
    if (sources.length > 0) return { sources, retrieval: "vector" };
  } catch (err) {
    console.error("vector search failed, using keyword fallback:", err instanceof Error ? err.message : "unknown");
  }
  const sources = keywordSearch(query, chunkMarkdown(md), TOP_K);
  return { sources, retrieval: sources.length > 0 ? "keyword" : "none" };
}

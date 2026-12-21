import type { Chunk } from "./chunk.js";
import type { Source } from "../contract.js";

const STOP = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "at", "for", "is", "are", "am", "be", "do", "does",
  "did", "you", "your", "yours", "we", "our", "i", "my", "me", "it", "its", "this", "that", "what", "which",
  "who", "how", "can", "could", "would", "will", "with", "about", "any", "have", "has", "there", "if", "so",
  "hello", "hi", "hey", "thanks", "thank", "please", "ok", "okay", "yes", "no",
]);

function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map(stem);
}

export const KEYWORD_MIN_SCORE = 0.25;

/**
 * Deterministic fallback search. Score = share of distinct query words found in the chunk,
 * plus a small bonus when a query word appears in the heading. Scores are in 0..1.
 */
export function keywordSearch(query: string, chunks: Chunk[], topK = 2): Source[] {
  const q = [...new Set(tokenize(query))];
  if (q.length === 0) return [];
  const scored = chunks.map((c) => {
    const body = new Set(tokenize(c.text));
    const head = new Set(tokenize(c.heading));
    let hits = 0;
    let headHits = 0;
    for (const w of q) {
      if (body.has(w) || head.has(w)) hits++;
      if (head.has(w)) headHits++;
    }
    const score = Math.min(1, (hits + 0.5 * headHits) / q.length);
    return { chunk: c, hits, score };
  });
  return scored
    .filter((s) => s.hits > 0 && s.score >= KEYWORD_MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((s) => ({ id: s.chunk.id, heading: s.chunk.heading, text: s.chunk.text, score: Number(s.score.toFixed(3)) }));
}

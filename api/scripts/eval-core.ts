// Pure helpers for the eval, kept apart from the network code so they can be unit tested.
export interface EvalRow {
  question: string;
  ok: boolean;
  chunkOk: boolean;
  latencyMs: number;
  serverMs: number | null;
  topChunk: string;
  retrieval: string;
  reply: string;
  error?: string;
}

export function passes(reply: string, facts: string[]): boolean {
  const r = reply.toLowerCase();
  return facts.every((f) => r.includes(f.toLowerCase()));
}

/** Nearest-rank percentile of an unsorted list. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1]!;
}

export function summarize(rows: EvalRow[]) {
  const lat = rows.filter((r) => !r.error).map((r) => r.latencyMs);
  return {
    count: rows.length,
    answerAccuracy: rows.filter((r) => r.ok).length,
    retrievalAccuracy: rows.filter((r) => r.chunkOk).length,
    median: percentile(lat, 50),
    p90: percentile(lat, 90),
  };
}

const cell = (s: string) => s.replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 140);

export function renderResults(rows: EvalRow[], meta: { date: string; models: string; base: string }): string {
  const s = summarize(rows);
  const lines = [
    "# NexTalk eval results",
    "",
    `Run: ${meta.date} against ${meta.base}. Models: ${meta.models}.`,
    "Latency is wall-clock time for one POST /api/chat from the eval script (local dev server, remote Workers AI). The warm-up request that builds the search index is not counted.",
    "Numbers are reported as measured, not tuned for the run.",
    "",
    `- Answer accuracy (all expected facts present in reply): **${s.answerAccuracy}/${s.count}**`,
    `- Retrieval top-1 hit (expected chunk first): **${s.retrievalAccuracy}/${s.count}**`,
    `- Latency median: **${s.median} ms**, p90: **${s.p90} ms**`,
    "",
    "| # | Question | Answer | Chunk | Top chunk | Search | Latency ms | Server ms | Reply |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map(
      (r, i) =>
        `| ${i + 1} | ${cell(r.question)} | ${r.ok ? "pass" : "FAIL"} | ${r.chunkOk ? "hit" : "miss"} | ${r.topChunk} | ${r.retrieval} | ${r.latencyMs} | ${r.serverMs ?? "-"} | ${cell(r.error ? `ERROR: ${r.error}` : r.reply)} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

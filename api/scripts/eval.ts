// Usage: npm run eval            (dev server must be running: npm run dev)
//        npm run eval -- http://localhost:8787
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { passes, renderResults, summarize, type EvalRow } from "./eval-core.ts";

const base = process.argv[2] ?? "http://localhost:8787";
const questions = JSON.parse(readFileSync(join(import.meta.dirname, "..", "..", "data", "eval", "questions.json"), "utf8")) as {
  question: string;
  expectedFacts: string[];
  expectedChunk: string;
}[];

async function ask(question: string) {
  const started = performance.now();
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: question }] }),
  });
  const latencyMs = Math.round(performance.now() - started);
  const body = (await res.json()) as any;
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${body.error ?? "unknown"}`);
  return { body, latencyMs };
}

console.log(`Warm-up request (builds the search index)...`);
try {
  await ask("hello");
} catch (e) {
  console.error(`Warm-up failed: ${(e as Error).message}\nIs the API running (npm run dev) and are you logged in (npx wrangler login)?`);
  process.exit(1);
}

const rows: EvalRow[] = [];
for (const q of questions) {
  try {
    const { body, latencyMs } = await ask(q.question);
    const top = body.sources?.[0]?.id ?? "none";
    rows.push({
      question: q.question,
      ok: passes(body.reply, q.expectedFacts),
      chunkOk: top === q.expectedChunk,
      latencyMs,
      serverMs: body.ms ?? null,
      topChunk: top,
      retrieval: body.retrieval,
      reply: body.reply,
    });
  } catch (e) {
    rows.push({ question: q.question, ok: false, chunkOk: false, latencyMs: 0, serverMs: null, topChunk: "-", retrieval: "-", reply: "", error: (e as Error).message });
  }
  const r = rows.at(-1)!;
  console.log(`${r.ok ? "pass" : "FAIL"}  ${String(r.latencyMs).padStart(5)} ms  ${r.question}`);
}

const models = (await import("../src/lib/models.ts")).MODELS;
const md = renderResults(rows, { date: new Date().toISOString(), models: `chat ${models.chat}, embed ${models.embed}`, base });
writeFileSync(join(import.meta.dirname, "..", "..", "data", "eval", "results.md"), md);
const s = summarize(rows);
console.log(`\nAnswer accuracy ${s.answerAccuracy}/${s.count}, retrieval ${s.retrievalAccuracy}/${s.count}, median ${s.median} ms, p90 ${s.p90} ms`);
console.log("Wrote data/eval/results.md");

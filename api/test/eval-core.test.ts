import { describe, expect, it } from "vitest";
import { passes, percentile, renderResults, summarize, type EvalRow } from "../scripts/eval-core.ts";

const row = (over: Partial<EvalRow> = {}): EvalRow => ({
  question: "q", ok: true, chunkOk: true, latencyMs: 100, serverMs: 90, topChunk: "hours", retrieval: "vector", reply: "r", ...over,
});

describe("eval core", () => {
  it("percentile uses nearest rank", () => {
    const v = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(percentile(v, 50)).toBe(50);
    expect(percentile(v, 90)).toBe(90);
    expect(percentile([5], 90)).toBe(5);
    expect(percentile([], 50)).toBeNaN();
  });
  it("passes needs every expected fact, ignoring case", () => {
    expect(passes("We open at 9 am to 6 pm.", ["9 AM", "6 PM"])).toBe(true);
    expect(passes("We open at 9 am.", ["9 AM", "6 PM"])).toBe(false);
  });
  it("summarize ignores errored rows for latency but counts them as failures", () => {
    const s = summarize([row({ latencyMs: 100 }), row({ latencyMs: 300 }), row({ ok: false, chunkOk: false, latencyMs: 0, error: "x" })]);
    expect(s).toMatchObject({ count: 3, answerAccuracy: 2, retrievalAccuracy: 2, median: 100, p90: 300 });
  });
  it("renderResults writes one table row per question and escapes pipes", () => {
    const md = renderResults([row({ question: "a|b" }), row()], { date: "d", models: "m", base: "b" });
    expect(md.split("\n").filter((l) => /^\| \d+ \|/.test(l))).toHaveLength(2);
    expect(md).toContain("a/b");
    expect(md).toContain("**2/2**");
  });
});

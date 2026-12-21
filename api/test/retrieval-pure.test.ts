import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chunkMarkdown } from "../src/lib/chunk.js";
import { cosine } from "../src/lib/similarity.js";
import { keywordSearch, tokenize } from "../src/lib/keyword.js";
import { BUSINESS_MD } from "../src/generated/business.js";

describe("chunkMarkdown", () => {
  const md = "# Title\nintro text\n\n## Hours\nOpen 9 to 5.\n\n## Big Section\n" +
    Array.from({ length: 30 }, (_, i) => `Sentence number ${i} has five words.`).join(" ");

  it("splits on ## headings and ignores the preamble", () => {
    const chunks = chunkMarkdown(md);
    expect(chunks[0]).toEqual({ id: "hours", heading: "Hours", text: "Open 9 to 5." });
    expect(chunks.some((c) => c.text.includes("intro"))).toBe(false);
  });

  it("splits long sections into pieces of at most maxWords with stable ids", () => {
    const chunks = chunkMarkdown(md, 40);
    const big = chunks.filter((c) => c.heading === "Big Section");
    expect(big.length).toBeGreaterThan(1);
    expect(big[0]!.id).toBe("big-section");
    expect(big[1]!.id).toBe("big-section-2");
    for (const c of big) expect(c.text.split(/\s+/).length).toBeLessThanOrEqual(40);
  });

  it("is deterministic", () => {
    expect(chunkMarkdown(md)).toEqual(chunkMarkdown(md));
  });

  it("real business file gives named chunks of at most 120 words", () => {
    const chunks = chunkMarkdown(BUSINESS_MD);
    expect(chunks.map((c) => c.id)).toEqual([
      "about", "services", "website-pricing", "social-media-pricing", "social-media-pricing-2",
      "hosting-and-cloud-pricing", "custom-quotes", "hours", "portfolio", "careers", "contact",
    ]);
    for (const c of chunks) expect(c.text.split(/\s+/).length).toBeLessThanOrEqual(120);
  });

  it("generated business.ts matches data/business.md", () => {
    const file = readFileSync(join(process.cwd(), "..", "data", "business.md"), "utf8");
    expect(BUSINESS_MD).toBe(file);
  });
});

describe("cosine", () => {
  it("is 1 for identical, 0 for orthogonal, -1 for opposite", () => {
    expect(cosine([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosine([1, 0], [-1, 0])).toBeCloseTo(-1);
  });
  it("returns 0 for a zero vector or mismatched length", () => {
    expect(cosine([0, 0], [1, 1])).toBe(0);
    expect(cosine([1], [1, 2])).toBe(0);
  });
});

describe("keywordSearch", () => {
  const chunks = chunkMarkdown(BUSINESS_MD);

  it("tokenize lowercases, stems plurals and drops stop words", () => {
    expect(tokenize("What are your Opening HOURS?")).toEqual(["open", "hour"]);
  });

  const cases = JSON.parse(readFileSync(join(process.cwd(), "..", "data", "eval", "retrieval.json"), "utf8")) as {
    question: string;
    expectedChunk: string;
  }[];
  for (const c of cases) {
    it(`maps "${c.question}" to ${c.expectedChunk}`, () => {
      expect(keywordSearch(c.question, chunks)[0]?.id).toBe(c.expectedChunk);
    });
  }

  it("returns nothing when no word matches", () => {
    expect(keywordSearch("Tell me a joke about penguins and the weather", chunks)).toEqual([]);
    expect(keywordSearch("hello", chunks)).toEqual([]);
  });

  it("returns at most 2 results, best first, with scores in 0..1", () => {
    const r = keywordSearch("online shop website price", chunks);
    expect(r.length).toBeLessThanOrEqual(2);
    for (const s of r) expect(s.score).toBeGreaterThan(0), expect(s.score).toBeLessThanOrEqual(1);
    if (r.length === 2) expect(r[0]!.score).toBeGreaterThanOrEqual(r[1]!.score);
  });
});

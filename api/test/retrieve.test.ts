import { describe, expect, it } from "vitest";
import { retrieve } from "../src/lib/retrieve.js";
import { BUSINESS_MD } from "../src/generated/business.js";
import { fakeAI, fakeKV, toyVector } from "./helpers.js";

const embedHandler = (_m: string, input: { text: string[] }) => ({ data: input.text.map(toyVector) });

describe("retrieve", () => {
  it("AC5: vector path returns the Hours chunk first for an opening-hours question", async () => {
    const ai = fakeAI(embedHandler);
    const r = await retrieve({ AI: ai, INDEX_KV: fakeKV() }, "What are your opening hours?");
    expect(r.retrieval).toBe("vector");
    expect(r.sources[0]?.heading).toBe("Hours");
    expect(r.sources[0]?.id).toBe("hours");
    expect(r.sources.length).toBeLessThanOrEqual(2);
  });

  it("builds the index once, stores it in KV and reuses it", async () => {
    const ai = fakeAI(embedHandler);
    const kv = fakeKV();
    await retrieve({ AI: ai, INDEX_KV: kv }, "opening hours");
    expect(kv.store.size).toBe(1);
    expect(ai.calls.length).toBe(2); // 1 index build + 1 query embed
    await retrieve({ AI: ai, INDEX_KV: kv }, "opening hours");
    expect(ai.calls.length).toBe(3); // only the query embed
  });

  it("rebuilds the index when the business file changes", async () => {
    const ai = fakeAI(embedHandler);
    const kv = fakeKV();
    await retrieve({ AI: ai, INDEX_KV: kv }, "opening hours");
    const before = ai.calls.length;
    await retrieve({ AI: ai, INDEX_KV: kv }, "opening hours", BUSINESS_MD + "\n## Extra\nSomething new here.\n");
    expect(ai.calls.length).toBe(before + 2);
  });

  it("AC6: embedding failure falls back to keyword search and still finds Hours", async () => {
    const ai = fakeAI(() => {
      throw new Error("boom");
    });
    const r = await retrieve({ AI: ai, INDEX_KV: fakeKV() }, "What are your opening hours?");
    expect(r.retrieval).toBe("keyword");
    expect(r.sources[0]?.heading).toBe("Hours");
  });

  it("falls back to keyword when no vector passes the threshold", async () => {
    // chunk vectors are [1,0,0]; the query vector is orthogonal, so every score is 0
    const ai = fakeAI((_m, input: { text: string[] }) => ({
      data: input.text.length > 1 ? input.text.map(() => [1, 0, 0]) : [[0, 1, 0]],
    }));
    const r = await retrieve({ AI: ai, INDEX_KV: fakeKV() }, "What are your opening hours?");
    expect(r.retrieval).toBe("keyword");
    expect(r.sources[0]?.id).toBe("hours");
  });

  it("returns none when nothing matches either way", async () => {
    const ai = fakeAI(() => {
      throw new Error("down");
    });
    const r = await retrieve({ AI: ai, INDEX_KV: fakeKV() }, "tell me a joke about penguins");
    expect(r).toEqual({ sources: [], retrieval: "none" });
  });

  it("ignores a corrupt cached index and rebuilds", async () => {
    const ai = fakeAI(embedHandler);
    const kv = fakeKV();
    kv.store.set("search-index:v1", "{not json");
    const r = await retrieve({ AI: ai, INDEX_KV: kv }, "opening hours");
    expect(r.retrieval).toBe("vector");
  });
});

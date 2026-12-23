import { describe, expect, it } from "vitest";
import { labelTranscript, validateLabel } from "../src/lib/label.js";
import { scriptedAI, validLabel } from "./helpers.js";

const msgs = [
  { role: "user" as const, content: "I need an online shop, budget 8000, launch in 4 weeks" },
];

describe("validateLabel", () => {
  it("accepts a valid object and a JSON string", () => {
    expect(validateLabel(validLabel())?.label).toBe("HOT");
    expect(validateLabel(JSON.stringify(validLabel({ label: "BROWSING" })))?.label).toBe("BROWSING");
  });
  it("drops a name even if the model returns one", () => {
    expect(validateLabel(validLabel({ name: "Sam" }))).not.toHaveProperty("name");
  });
  it("rejects bad enum, wrong types, missing fields, long strings, junk", () => {
    expect(validateLabel(validLabel({ label: "WARM" }))).toBeNull();
    expect(validateLabel(validLabel({ need: 5 }))).toBeNull();
    expect(validateLabel(validLabel({ reason: undefined }))).toBeNull();
    expect(validateLabel(validLabel({ budget: "x".repeat(201) }))).toBeNull();
    expect(validateLabel("not json")).toBeNull();
    expect(validateLabel(null)).toBeNull();
  });
});

describe("labelTranscript (AC8, AC9)", () => {
  it("returns the model label when valid, in JSON mode with the transcript as data", async () => {
    const ai = scriptedAI();
    const r = await labelTranscript(ai, msgs);
    expect(r?.label).toBe("HOT");
    const call = ai.calls[0]!;
    expect(call.input.response_format.type).toBe("json_schema");
    expect(call.input.messages[0].role).toBe("system");
    expect(call.input.messages[1].content).toContain("<transcript>");
  });
  it("retries once after invalid JSON, then accepts", async () => {
    const ai = scriptedAI({ label: (_i, n) => (n === 1 ? { label: "MAYBE" } : validLabel({ label: "BROWSING" })) });
    const r = await labelTranscript(ai, msgs);
    expect(r?.label).toBe("BROWSING");
    expect(ai.calls).toHaveLength(2);
  });
  it("invalid twice gives null, never a made-up label", async () => {
    const ai = scriptedAI({ label: () => ({ nope: true }) });
    const r = await labelTranscript(ai, msgs);
    expect(r).toBeNull();
    expect(ai.calls).toHaveLength(2);
  });
  it("treats a thrown model error (JSON mode could not be met) as a failed attempt", async () => {
    const ai = scriptedAI({
      label: () => {
        throw new Error("JSON Mode couldn't be met");
      },
    });
    const r = await labelTranscript(ai, msgs);
    expect(r).toBeNull();
    expect(ai.calls).toHaveLength(2);
  });
});

import { describe, expect, it } from "vitest";
import { labelTranscript, validateLabel, FAILED_LABEL } from "../src/lib/label.js";
import { scriptedAI, validLabel } from "./helpers.js";

const msgs = [
  { role: "user" as const, content: "I need an online shop, budget 8000, launch in 4 weeks" },
];

describe("validateLabel", () => {
  it("accepts a valid object and a JSON string", () => {
    expect(validateLabel(validLabel())?.label).toBe("HOT");
    expect(validateLabel(JSON.stringify(validLabel({ label: "BROWSING", name: null })))?.name).toBeNull();
  });
  it("rejects bad enum, wrong types, missing fields, long strings, junk", () => {
    expect(validateLabel(validLabel({ label: "WARM" }))).toBeNull();
    expect(validateLabel(validLabel({ need: 5 }))).toBeNull();
    expect(validateLabel(validLabel({ reason: undefined }))).toBeNull();
    expect(validateLabel(validLabel({ budget: "x".repeat(201) }))).toBeNull();
    expect(validateLabel(validLabel({ name: 7 }))).toBeNull();
    expect(validateLabel("not json")).toBeNull();
    expect(validateLabel(null)).toBeNull();
  });
});

describe("labelTranscript (AC8, AC9)", () => {
  it("returns the model label when valid, in JSON mode with the transcript as data", async () => {
    const ai = scriptedAI();
    const r = await labelTranscript(ai, msgs);
    expect(r.label).toBe("HOT");
    const call = ai.calls[0]!;
    expect(call.input.response_format.type).toBe("json_schema");
    expect(call.input.messages[0].role).toBe("system");
    expect(call.input.messages[1].content).toContain("<transcript>");
  });
  it("retries once after invalid JSON, then accepts", async () => {
    const ai = scriptedAI({ label: (_i, n) => (n === 1 ? { label: "MAYBE" } : validLabel({ label: "BROWSING" })) });
    const r = await labelTranscript(ai, msgs);
    expect(r.label).toBe("BROWSING");
    expect(ai.calls).toHaveLength(2);
  });
  it("AC9: invalid twice gives BROWSING with the auto reason", async () => {
    const ai = scriptedAI({ label: () => ({ nope: true }) });
    const r = await labelTranscript(ai, msgs);
    expect(r).toEqual(FAILED_LABEL);
    expect(r.label).toBe("BROWSING");
    expect(r.reason).toBe("auto: labelling failed");
    expect(ai.calls).toHaveLength(2);
  });
  it("treats a thrown model error (JSON mode could not be met) as a failed attempt", async () => {
    const ai = scriptedAI({
      label: () => {
        throw new Error("JSON Mode couldn't be met");
      },
    });
    const r = await labelTranscript(ai, msgs);
    expect(r.reason).toBe("auto: labelling failed");
    expect(ai.calls).toHaveLength(2);
  });
});

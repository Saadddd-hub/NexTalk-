import { describe, expect, it } from "vitest";
import { runModel } from "../src/lib/ai.js";
import { fakeAI } from "./helpers.js";

const turns = [{ role: "user" as const, content: "hi" }];

describe("runModel response shapes", () => {
  it("reads { response }", async () => {
    expect(await runModel(fakeAI(() => ({ response: "a" })), "m", turns)).toBe("a");
  });
  it("reads OpenAI style choices (granite)", async () => {
    const ai = fakeAI(() => ({ choices: [{ message: { role: "assistant", content: "b" } }] }));
    expect(await runModel(ai, "m", turns)).toBe("b");
  });
  it("throws on an unknown shape", async () => {
    await expect(runModel(fakeAI(() => ({ nope: 1 })), "m", turns)).rejects.toThrow(/unexpected model response/);
  });
});

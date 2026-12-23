import { PROFILE } from "../generated/profile.js";
import type { Slot } from "../contract.js";

const ORDER: Slot[] = ["need", "budget", "timeline"];

export const QUESTIONS: Record<Slot, string> = {
  need: PROFILE.question_need,
  budget: PROFILE.question_budget,
  timeline: PROFILE.question_timeline,
};

export const CLOSING = PROFILE.closing;

/** The first qualifying question not yet asked, or null when all three are done. Code, not the model, decides. */
export function nextSlot(history: { role: string; asked?: Slot | null }[]): Slot | null {
  const asked = new Set(history.filter((m) => m.role === "assistant").map((m) => m.asked));
  return ORDER.find((s) => !asked.has(s)) ?? null;
}

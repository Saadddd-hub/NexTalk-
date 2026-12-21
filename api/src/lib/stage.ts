import type { Slot } from "../contract.js";

const ORDER: Slot[] = ["need", "budget", "timeline"];

export const QUESTIONS: Record<Slot, string> = {
  need: "What kind of website or project are you looking to build?",
  budget: "Roughly what budget do you have in mind?",
  timeline: "And when would you like it to launch?",
};

export const CLOSING =
  "Thanks, that is everything I need. Someone from Lumen Lane Studio will follow up with you soon. Goodbye!";

/** The first qualifying question not yet asked, or null when all three are done. Code, not the model, decides. */
export function nextSlot(history: { role: string; asked?: Slot | null }[]): Slot | null {
  const asked = new Set(history.filter((m) => m.role === "assistant").map((m) => m.asked));
  return ORDER.find((s) => !asked.has(s)) ?? null;
}

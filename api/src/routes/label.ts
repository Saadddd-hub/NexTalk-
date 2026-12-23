import { BlazeError, type BlazeApp, type Handler } from "blazefw";
import { labelTranscript } from "../lib/label.js";
import { COST, spend } from "../lib/limits.js";
import { readJsonBody, validateMessages } from "../lib/validate.js";
import type { Env } from "../types/env.js";

/** Labels a finished call and returns the card to that caller. Nothing is stored. */
export function registerLabel(app: BlazeApp<Env>, limiter: Handler<Env>): void {
  app.post("/api/label", limiter, async (req, res) => {
    const messages = validateMessages(await readJsonBody(req));
    if (!messages.some((m) => m.role === "user")) throw new BlazeError(422, "The call needs at least one caller message");
    await spend(req.env, COST.label);
    const card = await labelTranscript(req.env.AI, messages);
    if (!card) throw new BlazeError(502, "The result could not be made. Try again.");
    res.json(card);
  });
}

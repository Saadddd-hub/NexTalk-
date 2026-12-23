import { BlazeError, type BlazeApp, type Handler } from "blazefw";
import type { ChatResponse } from "../contract.js";
import { runModel } from "../lib/ai.js";
import { COST, spend } from "../lib/limits.js";
import { MODELS } from "../lib/models.js";
import { cleanAnswer, leaksPrompt, SAFE_FALLBACK, systemPrompt, userTurn } from "../lib/prompt.js";
import { retrieve } from "../lib/retrieve.js";
import { CLOSING, nextSlot, QUESTIONS } from "../lib/stage.js";
import { readJsonBody, validateMessages } from "../lib/validate.js";
import type { Env } from "../types/env.js";

export function registerChat(app: BlazeApp<Env>, limiter: Handler<Env>): void {
  app.post("/api/chat", limiter, async (req, res) => {
    const started = Date.now();
    const messages = validateMessages(await readJsonBody(req));
    if (messages[messages.length - 1]!.role !== "user") throw new BlazeError(422, "The last message must be from the caller");

    const slot = nextSlot(messages);
    if (slot === null) {
      const done: ChatResponse = { reply: CLOSING, asked: null, done: true, sources: [], retrieval: "none", ms: Date.now() - started };
      res.json(done);
      return;
    }

    await spend(req.env, COST.chat);
    const query = messages[messages.length - 1]!.content;
    const { sources, retrieval } = await retrieve(req.env, query);
    const raw = await runModel(
      req.env.AI,
      MODELS.chat,
      [
        { role: "system", content: systemPrompt() },
        { role: "user", content: userTurn(messages, sources) },
      ],
      { max_tokens: 150, temperature: 0.3 },
    );
    const text = typeof raw === "string" ? raw : "";
    let answer = leaksPrompt(text) ? SAFE_FALLBACK : cleanAnswer(text);
    if (!answer) answer = SAFE_FALLBACK;
    const body: ChatResponse = {
      reply: `${answer} ${QUESTIONS[slot]}`,
      asked: slot,
      done: false,
      sources,
      retrieval,
      ms: Date.now() - started,
    };
    res.json(body);
  });
}

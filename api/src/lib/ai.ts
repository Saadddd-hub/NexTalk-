import { AI_TIMEOUT_MS, MODELS } from "./models.js";

export function withTimeout<T>(p: Promise<T>, ms = AI_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("AI call timed out")), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

// env.AI.run has very strict per-model typings; we validate the shapes we read ourselves.
type Runner = { run(model: string, input: unknown): Promise<unknown> };
const runner = (ai: Ai) => ai as unknown as Runner;

export async function embed(ai: Ai, texts: string[]): Promise<number[][]> {
  const out = (await withTimeout(runner(ai).run(MODELS.embed, { text: texts }))) as { data?: unknown };
  const data = out?.data;
  if (!Array.isArray(data) || data.length !== texts.length || !data.every((v) => Array.isArray(v) && v.length > 0)) {
    throw new Error("unexpected embedding response");
  }
  return data as number[][];
}

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Runs a text model and returns its text. Some models answer `{ response }`, others (for example granite)
 * answer OpenAI style `{ choices: [{ message: { content } }] }`. In JSON mode the value may already be an object.
 */
export async function runModel(
  ai: Ai,
  model: string,
  messages: ChatTurn[],
  extra: Record<string, unknown> = {},
): Promise<unknown> {
  const out = (await withTimeout(runner(ai).run(model, { messages, ...extra }))) as {
    response?: unknown;
    choices?: { message?: { content?: unknown } }[];
  };
  const value = out?.response ?? out?.choices?.[0]?.message?.content;
  if (value === undefined || value === null) throw new Error("unexpected model response shape");
  return value;
}

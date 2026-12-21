import { BlazeError, type BlazeRequest } from "blazefw";
import { LIMITS, type ChatMessage, type Slot } from "../contract.js";

const SLOTS: readonly string[] = ["need", "budget", "timeline"];

/** Reads and parses the JSON body with our own size cap (Blaze has none). 413 / 400 on failure. */
export async function readJsonBody(req: Pick<BlazeRequest<never>, "header" | "text">): Promise<unknown> {
  const declared = Number(req.header("content-length"));
  if (Number.isFinite(declared) && declared > LIMITS.maxBodyBytes) throw new BlazeError(413, "Request body too large");
  const text = await req.text();
  if (new TextEncoder().encode(text).length > LIMITS.maxBodyBytes) throw new BlazeError(413, "Request body too large");
  try {
    return JSON.parse(text);
  } catch {
    throw new BlazeError(400, "Body must be valid JSON");
  }
}

const bad = (msg: string) => new BlazeError(422, msg);

/** Whitelists and copies only the fields we know. Throws 422 on anything unexpected. */
export function validateMessages(body: unknown): ChatMessage[] {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw)) throw bad("messages must be an array");
  if (raw.length < 1 || raw.length > LIMITS.maxMessages) throw bad(`messages must have 1 to ${LIMITS.maxMessages} items`);
  return raw.map((m: unknown, i) => {
    const item = m as { role?: unknown; content?: unknown; asked?: unknown } | null;
    if (!item || typeof item !== "object") throw bad(`message ${i} is not an object`);
    if (item.role !== "user" && item.role !== "assistant") throw bad(`message ${i} has an unknown role`);
    if (typeof item.content !== "string") throw bad(`message ${i} content must be a string`);
    const content = item.content.trim();
    if (content.length < 1 || content.length > LIMITS.maxMessageChars) {
      throw bad(`message ${i} must be 1 to ${LIMITS.maxMessageChars} characters`);
    }
    const asked = item.asked ?? null;
    if (asked !== null && !(typeof asked === "string" && SLOTS.includes(asked))) throw bad(`message ${i} has a bad asked value`);
    return { role: item.role, content, asked: asked as Slot | null };
  });
}

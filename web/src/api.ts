import type { ChatMessage, ChatResponse, LabelResponse } from "../../api/src/contract";

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    // Same origin: the Worker serves both the page and /api (vite proxies /api in dev).
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export interface Api {
  chat(messages: ChatMessage[]): Promise<ChatResponse>;
  label(messages: ChatMessage[]): Promise<LabelResponse>;
}

export const api: Api = {
  chat: (messages) => post("/api/chat", { messages }),
  label: (messages) => post("/api/label", { messages }),
};

import type { ChatMessage, ChatResponse, FinishResponse, Lead, LeadsResponse } from "../../api/src/contract";

const BASE: string = import.meta.env.VITE_API_URL ?? "http://localhost:8787";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, init);
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is `npm run dev` running in api/?");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
  return data as T;
}

const json = (messages: ChatMessage[]): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ messages }),
});

export interface Api {
  chat(messages: ChatMessage[]): Promise<ChatResponse>;
  finish(messages: ChatMessage[]): Promise<Lead>;
  leads(): Promise<Lead[]>;
}

export const api: Api = {
  chat: (messages) => request<ChatResponse>("/api/chat", json(messages)),
  finish: async (messages) => (await request<FinishResponse>("/api/leads/finish", json(messages))).lead,
  leads: async () => (await request<LeadsResponse>("/api/leads")).leads,
};

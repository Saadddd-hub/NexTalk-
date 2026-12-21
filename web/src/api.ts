import type { ChatMessage, ChatResponse, Lead, LeadsResponse } from "../../api/src/contract";

// Same origin: the Worker serves both the page and /api (vite proxies /api in dev).
const BASE = "";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, { credentials: "same-origin", ...init });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
  return data as T;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** Public, used by the call page. */
export interface Api {
  chat(messages: ChatMessage[]): Promise<ChatResponse>;
  finish(messages: ChatMessage[]): Promise<void>;
}

export const api: Api = {
  chat: (messages) => request<ChatResponse>("/api/chat", post({ messages })),
  finish: async (messages) => {
    await request("/api/leads/finish", post({ messages }));
  },
};

/** Private, used by /admin. The session lives in an HttpOnly cookie that scripts cannot read. */
export interface AdminApi {
  session(): Promise<boolean>;
  login(password: string): Promise<void>;
  logout(): Promise<void>;
  leads(): Promise<Lead[]>;
}

export const adminApi: AdminApi = {
  session: async () => {
    try {
      await request("/api/admin/session");
      return true;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 503)) return false;
      throw e;
    }
  },
  login: async (password) => {
    await request("/api/admin/login", post({ password }));
  },
  logout: async () => {
    await request("/api/admin/logout", post({}));
  },
  leads: async () => (await request<LeadsResponse>("/api/admin/leads")).leads,
};

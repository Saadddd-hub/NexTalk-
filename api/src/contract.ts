// The JSON shapes shared by the API and the web app. docs/api.md mirrors this file.

export type Slot = "need" | "budget" | "timeline";
export type Role = "user" | "assistant";
export type Label = "HOT" | "BROWSING";
export type Retrieval = "vector" | "keyword" | "none";

export interface ChatMessage {
  role: Role;
  content: string;
  asked?: Slot | null;
}

export interface Source {
  id: string;
  heading: string;
  text: string;
  score: number;
}

export interface ChatRequest {
  messages: ChatMessage[];
}

export interface ChatResponse {
  reply: string;
  asked: Slot | null;
  done: boolean;
  sources: Source[];
  retrieval: Retrieval;
  ms: number;
}

export interface Lead {
  id: string;
  created_at: string;
  label: Label;
  name: string | null;
  need: string;
  budget: string;
  timeline: string;
  reason: string;
}

export type FinishRequest = ChatRequest;
export interface FinishResponse {
  id: string;
}
export interface LeadsResponse {
  leads: Lead[];
}
export interface ErrorBody {
  error: string;
}

export const LIMITS = {
  maxBodyBytes: 16 * 1024,
  maxMessageChars: 500,
  maxMessages: 20,
  maxFieldChars: 200,
  maxLeads: 50,
} as const;

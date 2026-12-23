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

/** What a business owner would see after a call. It goes back to the caller only and is never stored. */
export interface LeadCard {
  label: Label;
  need: string;
  budget: string;
  timeline: string;
  reason: string;
}

export type LabelRequest = ChatRequest;
export type LabelResponse = LeadCard;
export interface ErrorBody {
  error: string;
}

export const LIMITS = {
  maxBodyBytes: 16 * 1024,
  maxMessageChars: 500,
  maxMessages: 20,
  maxFieldChars: 200,
} as const;

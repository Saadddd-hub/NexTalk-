// Model IDs live here so they can be swapped in one place.
// Checked against developers.cloudflare.com/workers-ai/models on 2026-12-21.
// Note: @cf/meta/llama-3.1-8b-instruct(-fp8-fast) is no longer in the catalog, so the spec's choice was replaced.
export const MODELS = {
  embed: "@cf/baai/bge-base-en-v1.5",
  chat: "@cf/ibm-granite/granite-4.0-h-micro",
  label: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
} as const;

export const AI_TIMEOUT_MS = 20_000;

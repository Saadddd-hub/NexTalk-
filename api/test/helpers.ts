import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Env } from "../src/types/env.js";
import { chunkMarkdown } from "../src/lib/chunk.js";
import { keywordSearch } from "../src/lib/keyword.js";
import { BUSINESS_MD } from "../src/generated/business.js";

export function fakeKV(): KVNamespace & { store: Map<string, string> } {
  const store = new Map<string, string>();
  const kv = {
    store,
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
  return kv as unknown as KVNamespace & { store: Map<string, string> };
}

/** Real SQLite (node:sqlite) behind the small slice of the D1 API that we use. */
export function fakeD1(): D1Database {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(join(process.cwd(), "schema.sql"), { encoding: "utf8" }));
  const d1 = {
    prepare(sql: string) {
      let params: unknown[] = [];
      const stmt = {
        bind(...p: unknown[]) {
          params = p;
          return stmt;
        },
        async run() {
          db.prepare(sql).run(...(params as never[]));
          return { success: true };
        },
        async all() {
          return { results: db.prepare(sql).all(...(params as never[])) };
        },
        async first() {
          return db.prepare(sql).get(...(params as never[])) ?? null;
        },
      };
      return stmt;
    },
  };
  return d1 as unknown as D1Database;
}

export type AiHandler = (model: string, input: any) => unknown | Promise<unknown>;

export function fakeAI(handler: AiHandler): Ai & { calls: { model: string; input: any }[] } {
  const calls: { model: string; input: any }[] = [];
  const ai = {
    calls,
    async run(model: string, input: any) {
      calls.push({ model, input });
      return handler(model, input);
    },
  };
  return ai as unknown as Ai & { calls: { model: string; input: any }[] };
}

export function makeEnv(ai: Ai, overrides: Partial<Env> = {}): Env {
  return { AI: ai, RATE_KV: fakeKV(), INDEX_KV: fakeKV(), DB: fakeD1(), ...overrides };
}

export const ctx = {
  waitUntil(_p: Promise<unknown>) {},
  passThroughOnException() {},
} as unknown as ExecutionContext;

export function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost:8787" + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** AI fake that answers each model the way the real one is shaped. Override any piece. */
export function scriptedAI(opts: {
  chat?: (input: any) => string | Promise<string>;
  label?: (input: any, attempt: number) => unknown;
  embedFails?: boolean;
} = {}) {
  let labelAttempts = 0;
  return fakeAI((model, input) => {
    if (model.includes("bge")) {
      if (opts.embedFails) throw new Error("embed down");
      return { data: input.text.map(toyVector) };
    }
    if (model.includes("llama-3.3-70b")) {
      labelAttempts++;
      return { response: opts.label ? opts.label(input, labelAttempts) : validLabel() };
    }
    return Promise.resolve(opts.chat ? opts.chat(input) : "We are happy to help.").then((response) => ({ response }));
  });
}

export const validLabel = (over: Record<string, unknown> = {}) => ({
  label: "HOT",
  name: "Sam",
  need: "online shop",
  budget: "8000 dollars",
  timeline: "4 weeks",
  reason: "Clear need, stated budget, launch within 6 weeks.",
  ...over,
});

// Toy embedding: chunk text ("Heading. body") -> one-hot of its heading; a query -> one-hot of the keyword-best heading.
const HEADINGS = chunkMarkdown(BUSINESS_MD).map((c) => c.heading);
const oneHot = (heading: string) => HEADINGS.map((h) => (h === heading ? 1 : 0));
export function toyVector(text: string): number[] {
  const head = HEADINGS.find((h) => text.startsWith(h + ". "));
  if (head) return oneHot(head);
  const best = keywordSearch(text, chunkMarkdown(BUSINESS_MD))[0];
  return best ? oneHot(best.heading) : HEADINGS.map(() => 0);
}

/** Logs in through the real route and returns the cookie header value for later requests. */
export async function adminCookie(app: { fetch: (r: Request, e: Env, c: ExecutionContext) => Promise<Response> }, env: Env) {
  const res = await app.fetch(post("/api/admin/login", { password: env.ADMIN_PASSWORD }, { "CF-Connecting-IP": "3.3.3.3" }), env, ctx);
  const sc = res.headers.get("set-cookie") ?? "";
  return sc.split(";")[0] ?? "";
}

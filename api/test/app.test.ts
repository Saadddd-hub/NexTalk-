import { describe, expect, it } from "vitest";
import { createNexTalkApp } from "../src/app.js";
import { ctx, fakeAI, makeEnv } from "./helpers.js";

const app = createNexTalkApp();
const env = () => makeEnv(fakeAI(() => ({})));

describe("health, headers, CORS (AC1, AC2)", () => {
  it("AC1: GET /api/health returns ok with security headers", async () => {
    const res = await app.fetch(new Request("http://localhost:8787/api/health"), env(), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBeTruthy();
  });

  it("AC2: allowed origin gets CORS header", async () => {
    const res = await app.fetch(
      new Request("http://localhost:8787/api/health", { headers: { Origin: "http://localhost:5173" } }),
      env(),
      ctx,
    );
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
  });

  it("AC2: evil origin gets no CORS header", async () => {
    const res = await app.fetch(
      new Request("http://localhost:8787/api/health", { headers: { Origin: "http://evil.test" } }),
      env(),
      ctx,
    );
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("never answers with a wildcard origin", async () => {
    const res = await app.fetch(
      new Request("http://localhost:8787/api/health", { headers: { Origin: "http://localhost:5173" } }),
      env(),
      ctx,
    );
    expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
  });

  it("ALLOWED_ORIGINS env var overrides the default list", async () => {
    const e = { ...env(), ALLOWED_ORIGINS: "https://demo.example" };
    const ok = await app.fetch(new Request("http://x/api/health", { headers: { Origin: "https://demo.example" } }), e, ctx);
    const no = await app.fetch(new Request("http://x/api/health", { headers: { Origin: "http://localhost:5173" } }), e, ctx);
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://demo.example");
    expect(no.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("answers preflight from an allowed origin", async () => {
    const res = await app.fetch(
      new Request("http://localhost:8787/api/chat", {
        method: "OPTIONS",
        headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST" },
      }),
      env(),
      ctx,
    );
    expect(res.status).toBeLessThan(300);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
  });
});

describe("error hygiene", () => {
  it("unknown route is a JSON 404", async () => {
    const res = await app.fetch(new Request("http://localhost:8787/nope"), env(), ctx);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});

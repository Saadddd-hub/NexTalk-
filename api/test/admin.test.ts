import { describe, expect, it } from "vitest";
import { createNexTalkApp } from "../src/app.js";
import { makeToken, passwordMatches, readCookie, verifyToken } from "../src/lib/admin-auth.js";
import { adminCookie, ctx, makeEnv, post, scriptedAI } from "./helpers.js";

const app = createNexTalkApp();
const get = (env: ReturnType<typeof makeEnv>, path: string, cookie?: string) =>
  app.fetch(new Request("http://localhost:8787" + path, { headers: cookie ? { cookie } : {} }), env, ctx);

describe("admin-auth helpers", () => {
  it("a fresh token verifies; a tampered, expired or wrong-secret token does not", async () => {
    const t = await makeToken("s3cret", 1_000_000);
    expect(await verifyToken("s3cret", t, 1_000_500)).toBe(true);
    expect(await verifyToken("other", t, 1_000_500)).toBe(false);
    expect(await verifyToken("s3cret", t + "0", 1_000_500)).toBe(false);
    expect(await verifyToken("s3cret", "9999999999999.abc", 1_000_500)).toBe(false);
    expect(await verifyToken("s3cret", t, 1_000_000 + 9 * 3600 * 1000)).toBe(false);
    expect(await verifyToken("s3cret", "", 1)).toBe(false);
    expect(await verifyToken("s3cret", "garbage", 1)).toBe(false);
  });
  it("passwordMatches is exact", async () => {
    expect(await passwordMatches("abc", "abc")).toBe(true);
    expect(await passwordMatches("abd", "abc")).toBe(false);
    expect(await passwordMatches("", "abc")).toBe(false);
    expect(await passwordMatches("abc", "")).toBe(false);
  });
  it("readCookie finds one cookie among several", () => {
    expect(readCookie("a=1; nt_admin=xyz; b=2", "nt_admin")).toBe("xyz");
    expect(readCookie("a=1", "nt_admin")).toBeNull();
    expect(readCookie(null, "nt_admin")).toBeNull();
  });
});

describe("admin routes", () => {
  const env = () => makeEnv(scriptedAI(), { ADMIN_PASSWORD: "test-pass" });

  it("leads are not public: no cookie gives 401, and the old public route is gone", async () => {
    const e = env();
    expect((await get(e, "/api/admin/leads")).status).toBe(401);
    expect((await get(e, "/api/leads")).status).toBe(404);
    expect((await get(e, "/api/admin/session")).status).toBe(401);
  });

  it("wrong password is 401 and sets no cookie; right password sets an HttpOnly cookie", async () => {
    const e = env();
    const bad = await app.fetch(post("/api/admin/login", { password: "nope" }), e, ctx);
    expect(bad.status).toBe(401);
    expect(bad.headers.get("set-cookie")).toBeNull();
    const ok = await app.fetch(post("/api/admin/login", { password: "test-pass" }), e, ctx);
    expect(ok.status).toBe(200);
    const sc = ok.headers.get("set-cookie") ?? "";
    expect(sc).toMatch(/nt_admin=/);
    expect(sc).toMatch(/HttpOnly/i);
    expect(sc).toMatch(/SameSite=Strict/i);
  });

  it("with the cookie, session and leads work; a forged cookie does not", async () => {
    const e = env();
    const cookie = await adminCookie(app, e);
    expect((await get(e, "/api/admin/session", cookie)).status).toBe(200);
    const res = await get(e, "/api/admin/leads", cookie);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ leads: [] });
    expect((await get(e, "/api/admin/leads", "nt_admin=1999999999999.deadbeef")).status).toBe(401);
  });

  it("503 for everything admin when ADMIN_PASSWORD is not configured (default deny)", async () => {
    const e = makeEnv(scriptedAI());
    expect((await app.fetch(post("/api/admin/login", { password: "x" }), e, ctx)).status).toBe(503);
    expect((await get(e, "/api/admin/leads", "nt_admin=1.1")).status).toBe(503);
  });

  it("login is rate limited to 5 attempts per minute per IP, separately from chat", async () => {
    const e = env();
    for (let i = 0; i < 5; i++) {
      const r = await app.fetch(post("/api/admin/login", { password: "bad" }, { "CF-Connecting-IP": "5.5.5.5" }), e, ctx);
      expect(r.status).toBe(401);
    }
    const blocked = await app.fetch(post("/api/admin/login", { password: "test-pass" }, { "CF-Connecting-IP": "5.5.5.5" }), e, ctx);
    expect(blocked.status).toBe(429);
  });

  it("login rejects a non-string password and bad JSON", async () => {
    const e = env();
    expect((await app.fetch(post("/api/admin/login", { password: 5 }), e, ctx)).status).toBe(422);
    expect((await app.fetch(post("/api/admin/login", "{bad"), e, ctx)).status).toBe(400);
  });

  it("logout clears the cookie", async () => {
    const e = env();
    const res = await app.fetch(post("/api/admin/logout", {}), e, ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie") ?? "").toMatch(/Max-Age=0/i);
  });
});

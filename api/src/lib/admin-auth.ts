// Admin session = a signed, expiring token in an HttpOnly cookie. The signing key is ADMIN_PASSWORD itself,
// so changing the password logs everyone out. No extra secret to manage.

export const COOKIE_NAME = "nt_admin";
export const SESSION_SECONDS = 8 * 60 * 60;

const enc = new TextEncoder();

async function hmacHex(key: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two equal-length strings without stopping at the first difference. */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Hashing both sides first makes the comparison fixed-length, so the password length does not leak. */
export async function passwordMatches(input: string, expected: string): Promise<boolean> {
  if (!input || !expected) return false;
  return sameString(await hmacHex(expected, input), await hmacHex(expected, expected));
}

export async function makeToken(secret: string, now = Date.now()): Promise<string> {
  const exp = String(now + SESSION_SECONDS * 1000);
  return `${exp}.${await hmacHex(secret, exp)}`;
}

export async function verifyToken(secret: string, token: string | null, now = Date.now()): Promise<boolean> {
  if (!secret || !token) return false;
  const [exp, sig, ...rest] = token.split(".");
  if (!exp || !sig || rest.length > 0 || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < now) return false;
  return sameString(await hmacHex(secret, exp), sig);
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=") || null;
  }
  return null;
}

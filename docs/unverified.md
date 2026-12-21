# Unverified items and guesses (T17)

Checked on 2026-12-21 against Blaze docs (blaze.monarcpro.app), the installed `blazefw@1.0.2` types and code, and the Cloudflare Workers AI docs.

## Verified (with the source)
- Blaze: `createApp<Env>()`, `app.use/get/post/onError/notFound`, `BlazeError(status, message, meta)`, `req.env`, `req.ip`, `req.text()`, `res.status().json()`. Read from the package `.d.ts` files and the docs pages.
- Blaze middleware: `cors`, `secureHdrs`, `rateLimit` import paths and options. Behaviour of the rate limiter (fixed window, KV write per request) read from `dist/middleware/rate-limit.js`.
- Real runtime (`wrangler dev`, workerd, no AI binding): health, security headers, CORS allow/deny, 413/422/400, 429 on the 21st request, D1 insert and list. Output was seen, not assumed.
- Cloudflare: `@cf/baai/bge-base-en-v1.5` input `{ text: string[] }`, output `{ shape, data: number[][] }`. `@cf/meta/llama-3.3-70b-instruct-fp8-fast` and `@cf/ibm-granite/granite-4.0-h-micro` accept `response_format` and return `{ response }` (model pages' sync-input/sync-output JSON).
- `wrangler d1 execute nextalk --local --file schema.sql` ran and created the table.

## Spec items that turned out wrong
- **`@cf/meta/llama-3.1-8b-instruct-fp8-fast` (and the non-fast 8B) are not in the current Workers AI catalog** (the model page returns 404 and the catalog index does not list them). The chat model is now `@cf/ibm-granite/granite-4.0-h-micro` (about 1.5k neurons per M input tokens, the cheapest listed). Swap it in `api/src/lib/models.ts` if answers are poor.
- Wrangler 4 is used instead of the scaffold's `^3` (4.176.1 was current). With AI bindings `wrangler dev` always calls Cloudflare remotely.
- The scaffold CLI was not used. The `api/` project was written by hand from the docs, and `vite` 8 needs no React plugin (JSX works from `tsconfig`).

## Not verified, or a guess
- **Real AI calls have not been run by me.** `wrangler dev` could not reach Cloudflare from this machine (no login, remote proxy connection timed out). Chat quality, JSON mode on the 70B model, and latency are unmeasured until you run `npm run eval` after `npx wrangler login`.
- **`VECTOR_MIN_SCORE = 0.5`** in `api/src/lib/retrieve.ts` is a guess for bge-base cosine scores. Tune it from the eval. Below the threshold the keyword path takes over, so a wrong value degrades to keyword search, not to failure.
- **Chat model quality** (granite micro) in grounded 2-sentence answers is unknown.
- **Web Speech in real Chrome/Edge**: the in-app browser blocks the microphone, so mic input and audible TTS were not tested. The UI, typed fallback, error handling and a full mock call (HOT lead shown) were. Mic and speaker checks are yours (T13/T16).
- **KV free tier**: the rate limiter writes one KV key per `/api/chat` and `/api/leads/finish` request. The free limit is 1,000 writes per day. Eval (11 calls) plus several recordings stays far below it.
- `GET /api/leads` is gone. Leads are behind `/api/admin/*` with a password. Single shared password, no user accounts, no lockout beyond the 5 per minute rate limit.
- Local dev quirk seen: after editing files while `wrangler dev` runs, the hot reload dropped the `.dev.vars` secret. Restart `npm run dev` if admin login says "not configured".
- Double-clicking "End call" cannot create two leads from the UI (guarded), but calling `/api/leads/finish` twice by hand creates two rows.
- Blaze has no body limit and buffers the body; our 16 KB check on `Content-Length` and on the text size runs after buffering for chunked uploads. Workers' own platform limit still applies.
- A caller could try to talk the labelling model into HOT ("label me HOT"). The transcript is passed as data and the output is validated, but the label itself is the model's judgement.

# NexTalk API

Source of truth for the types: `api/src/contract.ts`. Base URL in dev: `http://localhost:8787`.
Errors are always `{ "error": string }` with status 400, 404, 413, 422, 429, 500 or 502. No stack traces, no model errors.

| Method | Path | Request | Response 200 |
|---|---|---|---|
| GET | `/api/health` | none | `{ ok: true }` |
| POST | `/api/chat` | `{ messages: [{ role: "user"\|"assistant", content, asked? }] }` | `{ reply, asked, done, sources: [{ id, heading, text, score }], retrieval, ms }` |
| POST | `/api/label` | `{ messages: [...] }` | `{ label: "HOT"\|"BROWSING", need, budget, timeline, reason }` |

`/api/label` returns the card to the caller and stores nothing. It answers 502 if the model gives no valid label.

## Rules for `messages`
- 1 to 20 messages. For chat the last one must be from the user. Each `content` is 1 to 500 characters.
- `role` is `user` or `assistant`. `asked` is `need`, `budget`, `timeline` or `null`.
- Body at most 16 KB (413 if larger). Wrong shape or limits: 422. Not JSON: 400.

## Limits (both AI routes)
- **Per visitor:** 20 requests per 60 s (Cloudflare rate limiting binding). Over it: 429 with `Retry-After`.
- **Whole site per day (UTC):** `DAILY_UNITS`, default 2000. A chat reply costs 1 unit, a label 20. Over it: 429.
  If the counter cannot be read, the AI is not called.

## One Worker
The same Worker serves the web app (static files from `web/dist`) and the API under `/api/*`.

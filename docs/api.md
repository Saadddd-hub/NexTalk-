# NexTalk API (V1)

Source of truth for the types: `api/src/contract.ts`. Base URL in dev: `http://localhost:8787`.
Errors are always `{ "error": string }` with status 400, 404, 413, 422, 429 or 500. No stack traces, no model errors.

| Method | Path | Request | Response 200 |
|---|---|---|---|
| GET | `/api/health` | none | `{ ok: true }` |
| POST | `/api/chat` | `{ messages: [{ role: "user"\|"assistant", content, asked? }] }` | `{ reply, asked, done, sources: [{ id, heading, text, score }], retrieval, ms }` |
| POST | `/api/leads/finish` | `{ messages: [...] }` | `{ lead: { id, created_at, label, name, need, budget, timeline, reason } }` |
| GET | `/api/leads` | none | `{ leads: [...] }` newest first, at most 50 |

## Rules for `messages`
- 1 to 20 messages. The last one must be from the user (chat). Each `content` is 1 to 500 characters.
- `role` is `user` or `assistant`. `asked` is `need`, `budget`, `timeline` or `null` (assistant messages only matter).
- Body at most 16 KB (413 if larger). Wrong shape or limits: 422. Not JSON: 400.

## Rate limit
`POST /api/chat` and `POST /api/leads/finish`: 20 requests per 60 s per IP (fixed window). Over the limit: 429 with `Retry-After`.

## Qualifying flow
The caller speaks first. Each reply is a short answer plus one fixed question, in order: need, budget, timeline.
`asked` tells the client which question was appended. After the caller answers the timeline question the reply
is a closing line with `done: true`; the client then calls `/api/leads/finish`.

## Not authenticated
`GET /api/leads` has no auth. Fine for local fake data. Add auth before any deploy.

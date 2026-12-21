# NexTalk API (V1)

Source of truth for the types: `api/src/contract.ts`. Base URL in dev: `http://localhost:8787`.
Errors are always `{ "error": string }` with status 400, 404, 413, 422, 429 or 500. No stack traces, no model errors.

| Method | Path | Request | Response 200 |
|---|---|---|---|
| GET | `/api/health` | none | `{ ok: true }` |
| POST | `/api/chat` | `{ messages: [{ role: "user"\|"assistant", content, asked? }] }` | `{ reply, asked, done, sources: [{ id, heading, text, score }], retrieval, ms }` |
| POST | `/api/leads/finish` | `{ messages: [...] }` | `{ id }` (the label is private, so it is not returned) |
| GET | `/api/admin/leads` | cookie from login | `{ leads: [...] }` newest first, at most 50. 401 without a valid session, 503 if `ADMIN_PASSWORD` is not set |
| POST | `/api/admin/login` | `{ password }` | `{ ok: true }` and an HttpOnly, SameSite=Strict session cookie (8 hours). 401 wrong password, 429 after 5 attempts per minute per IP |
| POST | `/api/admin/logout` | none | `{ ok: true }`, clears the cookie |
| GET | `/api/admin/session` | cookie | `{ ok: true }` or 401 |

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

## Admin
Leads are private. `/admin` (the page) signs in through `/api/admin/login`. The password is the Worker secret `ADMIN_PASSWORD`; without it every admin route answers 503 (default deny). Set it with `npx wrangler secret put ADMIN_PASSWORD`. The session token is signed with that password, so changing it signs everyone out.

## One Worker
The same Worker serves the web app (static files from `web/dist`) and the API under `/api/*`, so the browser uses same-origin requests and no CORS is needed in production.

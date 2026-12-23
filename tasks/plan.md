> Historical V1 plan. The admin page and saved leads described here were removed; see PRODUCT.md.

# Implementation Plan: NexTalk V1

Source spec: docs/spec.md (approved: fictional web agency, Chrome/Edge, AI calls run on Saad's laptop)

## Overview
Blaze API on Cloudflare Workers (`api/`) plus React/Vite web app (`web/`). Voice via browser Web Speech API.
Workers AI for LLM and embeddings. KV holds the search index and rate-limit counters. D1 holds leads.
All logic is built test-first with a mocked AI so it runs green anywhere. Real AI calls run on Saad's laptop.

## How the work is split
- **Claude (this session):** writes code and tests, runs mocked tests and typecheck, commits locally, gives Saad the exact files and commands.
- **Saad (laptop):** installs tools, runs `wrangler login` / `wrangler dev`, the real-AI smoke test, the eval, the mic/speaker checks and the recording. Each task below says which.

## Time budget (IST). Assumption: ~3h tonight, build day starts 09:00
| Window | Use |
|---|---|
| Mon 21 Dec, tonight (~3h) | Phase A + B: setup, API core. Stop at Checkpoint 2 |
| Tue 22 Dec 09:00-13:30 | Phase C + D: chat, leads, web app |
| Tue 22 Dec 13:30-15:30 | Phase E: hardening, review, eval, README |
| Tue 22 Dec 15:30-17:30 | Record both calls (HARD STOP for new code at 15:30) |
| Tue 22 Dec 17:30-18:00 | Buffer. Do not plan work here |

## Architecture decisions
- Tasks are vertical where possible; API logic is pure functions in `api/src/lib/*` so tests need no Workers runtime.
- Route tests call `app.fetch(req, env, ctx)` with fake AI/KV/D1. Real services only in smoke test and eval.
- Index builds lazily on first chat (spec A6). Business file bundled at build time, method chosen in T6.
- Order of qualifying questions enforced in code (`nextSlot`), not by the model.

## Task list
(Full checklist with acceptance criteria and verification: `tasks/todo.md`. Sizes: XS/S/M. Each 15-45 min.)

### Phase A: Foundation (tonight)
- T1 Saad installs Node LTS, Git, VS Code, Cloudflare account (S)
- T2 Scaffold `api/` from `blaze-worker` template + git repo + .gitignore (S)
- T3 Health route, CORS allowlist, secure headers, error handler + tests (M)
- T4 API contract: types + JSON shapes in `api/src/contract.ts` and `docs/api.md` (S)
### Checkpoint 1: `npm test` green, `wrangler dev` serves /api/health on Saad's laptop

### Phase B: Retrieval (tonight)
- T5 Write `data/business.md` (fictional agency) + 5 retrieval questions (S)
- T6 Chunker + cosine + keyword search, tested on 5 questions (M)
- T7 Embedding index in KV, lazy build, vector then keyword fallback (M)
### Checkpoint 2: retrieval tests green; Saad's laptop smoke test returns the Hours chunk

### Phase C: Agent and leads (Tue morning)
- T8 Input validation + caps + rate limit on chat (M)
- T9 `nextSlot` + chat route: retrieve, LLM reply, appended question, canary check (M)
- T10 Label prompt + JSON validation + retry + BROWSING default (M)
- T11 D1 schema, `/leads/finish`, `GET /leads` (M)
### Checkpoint 3: scripted calls A and B give HOT and BROWSING via curl on Saad's laptop

### Phase D: Web app (Tue late morning)
- T12 Vite React TS scaffold, API client, CORS works from :5173 (S)
- T13 SpeechInput/SpeechOutput interfaces + Web Speech impl + unsupported notice (M)
- T14 Call screen: live transcript, text fallback, reply, speaking indicator (M)
- T15 Sources panel (highlighted chunk) + leads list with HOT/BROWSING badges (M)
- T16 Design pass (`impeccable`), 9:16 layout, keyboard and contrast (M)
### Checkpoint 4: full call works in Chrome on Saad's laptop

### Phase E: Quality and demo (Tue afternoon)
- T17 Source check vs Blaze/Cloudflare/Web Speech docs, list unsure items (S)
- T18 Security pass + fixes (M)
- T19 Code review + simplification (M)
- T20 Eval: 10 questions, latency + accuracy, `results.md` (M)
- T21 README, demo script, shot list, push to GitHub (S)
### Checkpoint 5: all AC1-AC14 pass, then record

## CUT ORDER (cut from the top first if time runs out; never cut tests or security)
1. Live mic level meter (already deferred)
2. T16 polish beyond contrast, keyboard, 9:16 (keep basics)
3. T19 simplification pass (keep review)
4. Sources panel highlight animation (keep plain highlight)
5. T20 reduce eval from 10 to 5 questions (say so honestly in posts)
6. Leads list auto-refresh (use a manual Refresh button)
NEVER cut: T3 CORS/headers, T8 caps and rate limit, T9 canary, T10 validation, T18 security pass.

## Risks and mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Workers AI model ID `llama-3.1-8b-instruct-fp8-fast` fails | Med | Model IDs in one constant; fall back to `@cf/meta/llama-3.1-8b-instruct` (verified) |
| `wrangler 3` can't reach AI binding in dev | High | Check in T2 on laptop; upgrade to wrangler 4 if needed |
| Free Neuron cap hit during eval/recording | Med | Eval uses the cheap model; label call only at end of call; check dashboard before recording |
| Web Speech mic flaky/silent on Windows | High | Text input fallback always on; test mic in T13 early; record with typed fallback if needed |
| Bundling `business.md` into Worker | Low | Generated .ts file from script as fallback to Wrangler text rule |
| Laptop round-trips slow me down | High | Batch laptop checks at Checkpoints; each gives one paste-able block of commands |

## Open questions
- None blocking. Saad confirms his Cloudflare account exists (T1).

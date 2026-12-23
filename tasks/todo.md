> Historical V1 plan. The admin page and saved leads described here were removed; see PRODUCT.md.

# NexTalk V1 task list
Legend: [C] = Claude does it here, [S] = Saad runs it on laptop. Tests first for logic.

## Phase A: Foundation
- [ ] **T1 [S] Install tools (20 min).** Node LTS, Git, VS Code, free Cloudflare account.
  - Accept: `node -v`, `git --version` print versions; account can log in.
  - Verify: Saad pastes both outputs.
- [ ] **T2 [C+S] Scaffold api/ (25 min).** `blaze-worker` template, git init, .gitignore (`.env`, `.dev.vars`, `node_modules`, `.wrangler`), vitest added.
  - Accept: `npm run typecheck` ok; `wrangler dev` on laptop serves `/`.
  - Verify: Saad runs `npm install`, `npm run dev`, opens :8787. Also checks wrangler 3 vs AI binding.
  - Files: api/package.json, wrangler.jsonc, src/index.ts, src/types/env.ts, .gitignore
- [ ] **T3 [C] Health, CORS allowlist, secureHdrs, onError (30 min).** AC1, AC2.
  - Accept: allowed origin gets CORS header, evil.test does not; security headers present; errors are generic JSON.
  - Verify: `npm test`
  - Files: src/index.ts, src/app.ts, test/app.test.ts
- [ ] **T4 [C] API contract (15 min).** Types for the 3 endpoints and error shape.
  - Accept: `docs/api.md` matches `src/contract.ts`; Saad skims it.
  - Verify: `npm run typecheck`
### Checkpoint 1 (Saad): tests green, /api/health works in `wrangler dev`.

## Phase B: Retrieval
- [ ] **T5 [C] business.md + 5 questions (30 min).** Fictional agency: About, Services, Pricing, Hours, Process/Timelines, Payment, FAQs, Contact. `data/eval/retrieval.json`.
  - Accept: each section under ~120 words; marked fictional.
  - Verify: Saad reads it and edits anything that sounds wrong.
- [ ] **T6 [C] Chunk + cosine + keyword search (40 min).** TDD.
  - Accept: 5 questions map to expected chunk via keyword path; cosine unit-tested.
  - Verify: `npm test`
  - Files: src/lib/chunk.ts, similarity.ts, keyword.ts, tests
- [ ] **T7 [C+S] KV index, lazy build, fallback (40 min).** AC6.
  - Accept: missing/changed-hash index rebuilds; embed failure falls back to keyword with `retrieval:"keyword"`.
  - Verify: `npm test`; Saad runs smoke curl for "opening hours".
  - Files: src/lib/index-store.ts, src/lib/retrieve.ts, tests
### Checkpoint 2 (Saad): real embeddings return Hours chunk.

## Phase C: Agent and leads
- [ ] **T8 [C] Validation, caps, rate limit (30 min).** AC3, AC4.
  - Accept: 413/422/429 cases pass.
  - Verify: `npm test`
- [ ] **T9 [C] nextSlot + /api/chat (45 min).** AC5, AC7, AC10.
  - Accept: need, budget, timeline asked once each in order; then `done:true`; canary leak replaced by safe line; retrieved text passed as data.
  - Verify: `npm test` (mock AI); Saad runs scripted curl.
- [ ] **T10 [C] Label prompt + validation (35 min).** AC8, AC9.
  - Accept: valid JSON accepted; invalid once then retried; invalid twice gives BROWSING.
  - Verify: `npm test`
- [ ] **T11 [C+S] D1 schema, /leads/finish, GET /leads (40 min).**
  - Accept: parameterised insert; newest first; max 50.
  - Verify: `npm test`; Saad runs `npm run db:init`, then both scripted calls.
### Checkpoint 3 (Saad): call A gives HOT, call B gives BROWSING.

## Phase D: Web app
- [ ] **T12 [C] web/ scaffold + API client (25 min).**
  - Verify: `npm run build`; page loads and calls /api/health from :5173.
- [ ] **T13 [C+S] Speech interfaces + Web Speech impl (40 min).** AC11.
  - Accept: unsupported browser shows notice; interface mockable.
  - Verify: `npm test`; Saad checks mic in Chrome.
- [ ] **T14 [C] Call screen (45 min).** Live transcript, text fallback, reply text, speaking indicator, End Call.
  - Verify: `npm test`; manual call.
- [ ] **T15 [C] Sources panel + leads list (35 min).** Highlighted chunk; HOT/BROWSING badges; Refresh.
  - Verify: `npm test`; badge renders both labels.
- [ ] **T16 [C+S] Design and 9:16 pass (45 min).** AC12.
  - Verify: Saad screenshots at 540x960; keyboard-only run; contrast check.
### Checkpoint 4 (Saad): full call end to end in Chrome.

## Phase E: Quality and demo
- [ ] **T17 [C] Source check (25 min).** Blaze/Cloudflare/Web Speech usage vs docs; list unsure items in `docs/unverified.md`.
- [ ] **T18 [C] Security pass (40 min).** Findings listed and fixed. Greps: no `dangerouslySetInnerHTML`, no string-built SQL, no `*` CORS.
- [ ] **T19 [C] Review + simplify (35 min).**
- [ ] **T20 [S] Eval (30 min).** `npm run eval`; AC13.
- [ ] **T21 [C+S] README, demo script, GitHub push (30 min).** AC14. Repo creation and push need Saad's OK.
### Checkpoint 5 (Saad): AC1-AC14 pass. Record.

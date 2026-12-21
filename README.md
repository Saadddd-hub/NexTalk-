# NexTalk

NexTalk is a personal AI voice agent demo. You speak to a receptionist for a **fictional** web agency (Lumen Lane Studio). It transcribes your speech, answers from a small business file using retrieval (and shows which chunk it used), asks three qualifying questions in order (need, budget, timeline), speaks every reply, and when the call ends it labels the lead **HOT** or **BROWSING** and adds it to a list on the page.

All data is made up. Nothing here comes from an employer.

> Demo GIF: _placeholder, to be added after recording_

## Stack
- **Backend:** [Blaze](https://blaze.monarcpro.app) (`blazefw`) on **Cloudflare Workers**, with Workers AI (chat, embeddings, lead label), KV (search index, rate limit) and D1 (leads).
- **Frontend:** **React** + Vite + TypeScript. Voice uses the browser Web Speech API (speech-to-text and text-to-speech).

```
Browser (Chrome/Edge)  --POST /api/chat-->  Blaze Worker  -->  Workers AI
   mic + speaker        <--reply+sources--   KV (index, rate)   D1 (leads)
```

Details: [spec](docs/spec.md), [API](docs/api.md), [decisions and unverified items](docs/unverified.md), [demo script](docs/demo-script.md).

## How to run (Windows, PowerShell)
You need Node 22 or newer, Git, Chrome or Edge, and a free Cloudflare account (Workers AI has no local simulation, so `wrangler dev` calls Cloudflare remotely).

```powershell
# one time
cd api
npm install
npx wrangler login
npm run db:init

# terminal 1: API on http://localhost:8787
npm run dev
```

```powershell
# terminal 2: web on http://localhost:5173
cd web
npm install
npm run dev
```

Open http://localhost:5173 in Chrome or Edge, press **Start call**, and allow the microphone. In other browsers (for example Firefox) voice input is off and you type instead.

### Tests and checks
```powershell
cd api;  npm test; npm run typecheck
cd web;  npm test; npm run build
cd api;  npm run eval      # needs the API running; writes data/eval/results.md
```

## Privacy note
In Chrome, speech recognition audio is processed by Google's servers. This is fine for the fake data used here.

## Security
CORS allowlist (never `*`), rate limit (20 requests per minute per IP on the AI routes), input caps (16 KB body, 500 chars per message, 20 messages), secure headers, parameterised SQL only, React text rendering only, prompt-injection handling with a canary token. `GET /api/leads` has no auth, so add one before any deploy.

Rebuilt in public. Follow SAAD BUILDS.

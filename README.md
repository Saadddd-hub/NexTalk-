# NexTalk

NexTalk is a public AI voice receptionist demo. You speak (or type) to the receptionist of a **fictional** web agency (Lumen Lane Studio). It answers from one business file and shows which part it used, asks three questions (need, budget, timeline), and ends by showing the **HOT** or **BROWSING** card a business owner would see, with "Want this for your business? DM PROJECT".

**Nothing a visitor says is saved.** The database holds only a daily usage counter.

All data is made up. Nothing here comes from an employer.

> Demo GIF: _placeholder, to be added after recording_

## Stack
- **Backend:** [Blaze](https://blaze.monarcpro.app) (`blazefw`) on **Cloudflare Workers**, with Workers AI (chat, embeddings, lead label), KV (search index), a rate limiting binding and D1 (daily usage counter).
- **Frontend:** **React** + Vite + TypeScript. Voice uses the browser Web Speech API (speech-to-text and text-to-speech).

```
Browser (Chrome/Edge)  --POST /api/chat-->  Blaze Worker  -->  Workers AI
   mic + speaker        <--reply+sources--   KV (index)         D1 (usage count)
```

Details: [spec](docs/spec.md), [API](docs/api.md), [decisions and unverified items](docs/unverified.md), [demo script](docs/demo-script.md).

## How to run (Windows, PowerShell)
You need Node 22 or newer, Git, Chrome or Edge, and a free Cloudflare account (Workers AI has no local simulation, so `wrangler dev` calls Cloudflare remotely).

One Worker serves both the page and the API.

```powershell
# one time
cd api
npm install
npx wrangler login

# terminal 1: API on http://localhost:8787
npm run dev
```

```powershell
# terminal 2: web with hot reload on http://localhost:5173 (proxies /api to 8787)
cd web
npm install
npm run dev
```

Open http://localhost:5173 in Chrome or Edge, press **Start call**, and allow the microphone.

### Deploy (one Worker: page + API)
```powershell
cd api
cd ../web; npm install; cd ../api
npm run deploy
```

### Tests and checks
```powershell
cd api;  npm test; npm run typecheck
cd web;  npm test; npm run build
cd api;  npm run eval      # needs the API running; writes data/eval/results.md
```

## Privacy note
In Chrome, speech recognition audio is processed by Google's servers. This is fine for the fake data used here.

## Make a copy for another business
Edit `data/business.md`: the settings at the top (name, greeting, questions, sample questions) and the `##` sections below. Update the example card in `web/src/App.tsx` and the eval questions in `data/eval/`.

## Security
CORS allowlist (never `*`), per-visitor rate limit and a site-wide daily cap on the AI routes (see [API](docs/api.md)), input caps (16 KB body, 500 chars per message, 20 messages), secure headers, React text rendering only, prompt-injection handling with a canary token.

Rebuilt in public. Follow SAAD BUILDS.

# NOVA X V3 — Future Intelligence

Independent web app + Node.js backend. Requires Node.js 18+.

## Start locally
1. Install Node.js 18 or newer.
2. In this folder run `npm start`.
3. Open `http://localhost:3000`.

## Enable real AI (optional)
Set these environment variables on the server:
- `OPENAI_API_KEY` — secret API key, server-side only
- `OPENAI_BASE_URL` — defaults to `https://api.openai.com/v1`
- `OPENAI_MODEL` — defaults to `gpt-4o-mini`
- `PORT` — defaults to `3000`

Do not paste API keys into ChatGPT, HTML/JavaScript, GitHub, screenshots, or public files. Copy `.env.example` to `.env` only on a private server, add your own secret there, and keep `.env` excluded from Git. Hosting providers generally offer a private Environment Variables / Secrets section.

## API
- `GET /api/health` — reports app version and whether an AI key is configured (never returns the key).
- `POST /api/chat` with JSON `{"message":"Hello"}` — server-side AI chat endpoint.

Basic safeguards: request-size limit, input length validation, in-memory per-IP rate limit, no browser exposure of provider key, generic upstream error messages. This is a starter implementation, not a complete production security audit. Before public launch add authentication, persistent distributed rate limiting, abuse monitoring, privacy/retention policy, HTTPS and provider cost limits.

## Hosting
GitHub Pages can host only the static `public/` frontend; it cannot run `server.js`. For a working AI chat, deploy the entire Node app to a Node-compatible host (for example a Node application service) and use that host's secret environment variables. A static GitHub Pages deployment will not have `/api/chat`.

NOVA X is independent and is not affiliated with or endorsed by Elon Musk, Tesla, SpaceX, X, xAI or Neuralink.

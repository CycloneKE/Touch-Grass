# Touch Grass

An East African shared-screen party game. One TV or laptop hosts; every phone joins with a 4-letter room code or QR code. Rounds cover Kitendawili riddles, Sheng bluffing, KCPE nostalgia, matatu and market trivia, music, the 47 counties, and icebreakers, in Sheng, Swahili and English.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # type-check
```

## Deploy (any host that builds from a Git repo)

This is a long-running Node server with WebSockets, not a static site.

| Setting | Value |
|---|---|
| Node version | 22 or newer |
| Install and build command | `npm install && npm run build` |
| Start command | `npm start` |
| Port | The server reads `PORT` (default 3000) |
| Instances | Exactly 1 (game rooms are held in server memory) |
| WebSockets | Must be enabled; the game uses the `/ws` path |
| Health check path | `/api/health` |
| HTTPS | Required for phones |

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | Yes | Enables the `/admin` moderation console. Use a strong value. |
| `GEMINI_API_KEY` | No | Powers the optional AI custom round feature. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | No | Persists community riddles and reports. Without it they are lost on restart. |
| `APP_URL` | No | Public URL of the deployment. |

Set secrets in the host's dashboard, never in the repository. See `.env.example`.

### Test and live side by side

Create two apps from the same repo: a test app that follows a feature branch, and a live app that follows `main`. Rooms are in memory, so the two never interfere.

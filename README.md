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

### Check that the game server is really running

If the live site shows the home page but "Host Shared Screen" says it could not reach the game server, the host is serving only the static files and not running `npm start` (on Coolify, make sure the application is not set to "Static Site").

1. Open `https://YOUR-SITE/api/health` in a browser. You should see a short piece of data, not the home page.
2. Open `https://YOUR-SITE/api/community-riddles`. You should see a list of riddles as plain data.
3. Host a room on a laptop and join it from two phones on mobile data. This also proves the WebSocket connection gets through.

Any unknown `/api/...` address now answers with a JSON "Not found" error, and any unknown page address shows a "Page not found" screen, so a wrong address can no longer be mistaken for a working one.

### Corrected questions and the database

When `FIREBASE_SERVICE_ACCOUNT_JSON` is set, the first start copies the bundled County Clash questions into the database. On later starts the server now merges the two: the wording in this repository wins (so corrections go live), while the database keeps the admin's review status. A question whose wording changed returns to "not reviewed".

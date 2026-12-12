# Career Mode 27

- `public/`  the game (plain HTML/JS, no build step). Edit `*.js` here.
- `src/worker.js`  Cloudflare Worker: serves `public/` and the tiny room database for online play (`/api/db`, one Durable Object per room).
- `wrangler.jsonc`  Cloudflare config (Workers free plan).
- `netlify/`, `netlify.toml`  the old Netlify version of the room database (still works if the site is ever put back on Netlify).

## Deploy (Cloudflare)
The Worker is connected to this GitHub repo with Workers Builds, so every push to `main` deploys automatically.
Deploy command: `npx wrangler deploy`. The Worker name in the Cloudflare dashboard must match `name` in `wrangler.jsonc`.

Run it locally: `npm install` then `npm run dev`, and open http://localhost:8787.

## Online play
Share the site link. One person picks Online -> Create room, others enter the 5-letter code.
No accounts. Rooms are not password protected: anyone with the code can join before it starts.
Rooms nobody has written to for 60 days are deleted automatically.

## Files
data.js / data2.js  leagues, clubs, players (data2.js = summer 2026 updates)  |  core.js helpers
sim.js match + season engine  |  manage.js transfers, finance, new game  |  ui.js screens
net.js online rooms  |  webdb.js talks to /api/db

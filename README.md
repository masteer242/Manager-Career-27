# Career Mode 27

- `public/`  the game (plain HTML/JS, no build step). Edit `*.js` here.
- `src/worker.js`  Cloudflare Worker: serves `public/` and the tiny room database for online play (`/api/db`, one Durable Object per room).
- `wrangler.jsonc`  Cloudflare config (Workers free plan).
- `netlify/`, `netlify.toml`  the old Netlify version of the room database (still works if the site is ever put back on Netlify).

## Deploy (Cloudflare)
The Worker is connected to this GitHub repo with Workers Builds, so every push to `main` deploys automatically.
Deploy command: `npx wrangler deploy`. The Worker name in the Cloudflare dashboard must match `name` in `wrangler.jsonc`.

Run it locally: `npm install` then `npm run dev`, and open http://localhost:8787.

## Online play (join codes)
Every career has a 5-letter join code, shown in the top bar. A friend opens the site, picks
"Join a friend's career", types the code, chooses a club with no manager and asks to join. The host presses
Accept between weeks: the host's whole world is uploaded (gzip, in chunks under `w/` in the room) and the
friend starts from an identical copy, however many seasons in. From then on the normal online sync keeps both
worlds the same. The host's game must be open when someone joins. Anyone with the code can ask, but only the
host can accept. Rooms nobody has written to for 60 days are deleted automatically.

## Files
data.js / data2.js  leagues, clubs, players (data2.js = summer 2026 updates)  |  core.js helpers
sim.js match + season engine  |  manage.js transfers, finance, new game  |  ui.js screens
net.js online rooms  |  joincode.js join codes for every career  |  simrun.js Simulate to… (results ticker, friends simulate together)  |  webdb.js talks to /api/db

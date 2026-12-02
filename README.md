# Career Mode 27 - Netlify project

- `public/`  the game (plain HTML/JS, no build step). Edit `*.js` here.
- `netlify/functions/db.mjs`  tiny room database for online play (Netlify Blobs).
- `netlify.toml`, `package.json`  config; Netlify installs `@netlify/blobs` automatically.

## Deploy
Connect this folder as a Git repo to the Netlify site (Add new project -> Import from Git), or run
`npx netlify deploy --prod` from this folder. No build command is needed.

## Online play
Share the site link. One person picks Online -> Create room, others enter the 5-letter code.
No accounts. Rooms are not password protected: anyone with the code can join before it starts.

## Files
data.js / data2.js  leagues, clubs, players (data2.js = summer 2026 updates)  |  core.js helpers
sim.js match + season engine  |  manage.js transfers, finance, new game  |  ui.js screens
net.js online rooms  |  webdb.js talks to /api/db

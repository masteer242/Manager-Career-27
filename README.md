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

## Career progression
Players under 30 can earn up to three potential points at season rollover. The game looks at their minutes-weighted match ratings relative to their position and overall, with at least 900 qualifying minutes needed. Squad gains are listed in the season review; potential boosts raise the development ceiling rather than increasing overall immediately. Existing saves start tracking performances from their next match, and updated starting ratings apply to new careers.

When creating a club, Deep Pockets gives four times the standard starting transfer budget (minimum £10m) and adds at least £25k per week of wage room above the starting payroll.

Transfer-listed players get priority from AI buyers during open windows and can receive up to two competing offers at a time. Listings carry over between seasons, but offers expire when the window ends.

## Files
data.js / data2.js  leagues, clubs, players (data2.js = summer 2026 updates)  |  core.js helpers
sim.js match + season engine  |  manage.js transfers, finance, new game  |  ui.js screens
net.js online rooms  |  webdb.js talks to /api/db

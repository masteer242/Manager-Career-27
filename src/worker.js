// Career Mode 27 on Cloudflare Workers.
// - public/ is served as static assets (the game itself).
// - POST /api/db is the tiny room database for online play. Each room code gets its own Durable Object
//   (SQLite storage), so every room is strongly consistent and writes to one room happen one at a time.
// Same API as the old Netlify function (netlify/functions/db.mjs): { op: "get"|"set"|"update"|"poll", code, rel, data, tok, minT }
// Documents under w/ hold a career's world snapshot (several large chunks, uploaded when a friend joins a save).
// They are only ever read with "get", never sent with "poll", so polls stay small.
import { DurableObject } from "cloudflare:workers";

const CODE = /^[A-Z0-9]{5}$/;
const REL = /^(_room|[^/\s]{1,40}\/[^/\s]{1,300})$/;
// Week a room document belongs to, from its key (null = always send), so a poll can skip old weeks (minT).
const keyWeek = (rel) => {
  let m;
  if ((m = /^r\/.*_(\d+)$/.exec(rel))) return +m[1];
  if ((m = /^x\/tr_(\d+)_/.exec(rel))) return +m[1];
  if ((m = /^x\/(\d+)_/.exec(rel))) return +m[1];
  return null;
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS docs (k TEXT PRIMARY KEY, v TEXT NOT NULL, wk INTEGER)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
  }
  ver() {
    const r = this.sql.exec("SELECT v FROM meta WHERE k='ver'").toArray()[0];
    return r ? r.v : "0";
  }
  read(rel) {
    const r = this.sql.exec("SELECT v FROM docs WHERE k=?", rel).toArray()[0];
    return r ? JSON.parse(r.v) : null;
  }
  // Called through RPC from the Worker below. Durable Objects run one call at a time per room.
  op(b) {
    if (b.op === "poll") {
      const ver = this.ver();
      if (b.tok === ver) return { same: true, tok: ver };
      const rows =
        typeof b.minT === "number"
          ? this.sql.exec("SELECT k, v FROM docs WHERE k NOT LIKE 'w/%' AND (wk IS NULL OR wk >= ?)", b.minT).toArray()
          : this.sql.exec("SELECT k, v FROM docs WHERE k NOT LIKE 'w/%'").toArray();
      const docs = {};
      for (const r of rows) docs[r.k] = JSON.parse(r.v);
      return { tok: ver, docs };
    }
    if (!REL.test(b.rel || "")) return { error: "bad path", status: 400 };
    if (b.op === "get") return { data: this.read(b.rel) };
    if (b.op === "set" || b.op === "update") {
      if (!b.data || typeof b.data !== "object") return { error: "data must be an object", status: 400 };
      const d = b.op === "update" ? Object.assign(this.read(b.rel) || {}, b.data) : b.data;
      this.sql.exec("INSERT OR REPLACE INTO docs (k, v, wk) VALUES (?, ?, ?)", b.rel, JSON.stringify(d), keyWeek(b.rel));
      const ver = Math.random().toString(36).slice(2) + Date.now().toString(36);
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('ver', ?)", ver);
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('touched', ?)", String(Date.now()));
      // Tidy up: delete a room nobody has written to for 60 days.
      this.ctx.storage.setAlarm(Date.now() + 60 * 864e5);
      return { ok: true };
    }
    return { error: "unknown op", status: 400 };
  }
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/db") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    let b;
    try {
      const text = await req.text();
      if (text.length > 900_000) return json({ error: "too large" }, 413);
      b = JSON.parse(text);
    } catch {
      return json({ error: "bad json" }, 400);
    }
    if (!b || !CODE.test(b.code || "")) return json({ error: "bad room code" }, 400);
    try {
      const out = await env.ROOMS.get(env.ROOMS.idFromName(b.code)).op(b);
      const status = out.status || 200;
      delete out.status;
      return json(out, status);
    } catch (e) {
      return json({ error: "storage error: " + (e && e.message) }, 500);
    }
  },
};

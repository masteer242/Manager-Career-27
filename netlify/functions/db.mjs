// Tiny room database for Career Mode 27 online play.
// POST /api/db  { op: "get" | "set" | "update" | "poll", code, rel, data, tok }
// Data lives in Netlify Blobs (store "rooms"). Every write also bumps a per-room version token so that
// polling clients only download a room when something actually changed.
import { getStore } from "@netlify/blobs";

export const config = { path: "/api/db" };

const CODE = /^[A-Z0-9]{5}$/;
const REL = /^(_room|[^/\s]{1,40}\/[^/\s]{1,300})$/;
// Week number a room document belongs to, from its key (null = always send). Lets a poll skip old weeks
// (minT) instead of downloading every result of the whole career on every change.
const keyWeek = (rel) => {
  let m;
  if ((m = /^r\/.*_(\d+)$/.exec(rel))) return +m[1];
  if ((m = /^x\/tr_(\d+)_/.exec(rel))) return +m[1];
  if ((m = /^x\/(\d+)_/.exec(rel))) return +m[1];
  return null;
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req) => {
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
  const store = getStore({ name: "rooms", consistency: "strong" });
  const key = (rel) => `${b.code}/${rel}`;
  const bump = () => store.set(key("_ver"), Math.random().toString(36).slice(2) + Date.now().toString(36));

  try {
    if (b.op === "poll") {
      const ver = (await store.get(key("_ver"))) || "0";
      if (b.tok === ver) return json({ same: true, tok: ver });
      const { blobs } = await store.list({ prefix: b.code + "/" });
      const out = {};
      await Promise.all(
        blobs
          .filter((x) => !x.key.endsWith("/_ver") && !x.key.startsWith(b.code + "/w/"))
          .filter((x) => {
            if (typeof b.minT !== "number") return true;
            const t = keyWeek(x.key.slice(6));
            return t == null || t >= b.minT;
          })
          .map(async (x) => {
            const v = await store.get(x.key, { type: "json" });
            if (v != null) out[x.key.slice(6)] = v;
          })
      );
      return json({ tok: ver, docs: out });
    }
    if (!REL.test(b.rel || "")) return json({ error: "bad path" }, 400);
    if (b.op === "get") return json({ data: await store.get(key(b.rel), { type: "json" }) });
    if (b.op === "set" || b.op === "update") {
      if (!b.data || typeof b.data !== "object") return json({ error: "data must be an object" }, 400);
      let d = b.data;
      if (b.op === "update") d = Object.assign({}, (await store.get(key(b.rel), { type: "json" })) || {}, b.data);
      await store.setJSON(key(b.rel), d);
      await bump();
      return json({ ok: true });
    }
    return json({ error: "unknown op" }, 400);
  } catch (e) {
    return json({ error: "storage error: " + (e && e.message) }, 500);
  }
};

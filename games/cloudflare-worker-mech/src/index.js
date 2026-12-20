import { DurableObject } from "cloudflare:workers";
/* Mech Warrior backend: Worker (router) + MechLobby (1 object) + MechRoom (1 object per room code). */
const PROJECT = "vitalstargames", ISS = "https://securetoken.google.com/" + PROJECT, JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const SKIP = Symbol("skip"), J = JSON.stringify;
class E extends Error { constructor(m, c) { super(m); this.code = c || ""; } }
const parts = p => p ? p.split("/") : [];
const bad = s => !s || s.length > 100 || /[.#$\[\]]/.test(s) || s === "__proto__" || s === "constructor" || s === "prototype";
const clean = p => { if (typeof p !== "string" || p.length > 240 || p.startsWith("/") || p.endsWith("/")) throw new E("Bad path"); if (!p) return ""; if (p.split("/").some(bad)) throw new E("Bad path"); return p; };
const str = (v, n) => typeof v === "string" ? Array.from(v.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim()).slice(0, n).join("") : "";
const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const sv = v => { if (Array.isArray(v)) return v.map(sv); if (v && typeof v === "object") { if (v[".sv"] === "timestamp") return Date.now(); const o = {}; let n = 0; for (const k in v) { const x = sv(v[k]); if (x != null) { o[k] = x; n++; } } return n ? o : null; } return v; };
function setIn(o, s, v) { let c = o; const st = []; for (let i = 0; i < s.length - 1; i++) { if (c[s[i]] == null || typeof c[s[i]] !== "object") c[s[i]] = {}; st.push([c, s[i]]); c = c[s[i]]; } if (v == null) delete c[s[s.length - 1]]; else c[s[s.length - 1]] = v; for (let i = st.length - 1; i >= 0; i--) { const [p, k] = st[i]; if (Object.keys(p[k]).length) break; delete p[k]; } }
const ents = (v, q) => { if (!v || typeof v !== "object") return []; let a = Object.entries(v); const k = q && typeof q.orderByChild === "string" ? q.orderByChild : null;
  a.sort((x, y) => { if (!k) return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; const p = x[1]?.[k], r = y[1]?.[k]; return p === r ? (x[0] < y[0] ? -1 : 1) : p == null ? -1 : r == null ? 1 : p < r ? -1 : 1; });
  if (q && q.limitToLast) a = a.slice(-((q.limitToLast | 0) || 1)); if (q && q.limitToFirst) a = a.slice(0, (q.limitToFirst | 0) || 1); return a; };
const qv = (en, v, q) => q && (q.limitToFirst || q.limitToLast || q.orderByChild || q.orderByKey) ? Object.fromEntries(en) : v;
const snap = (v, k, p) => ({ value: v == null ? null : v, key: k, path: p });
const cmap = v => new Map(v && typeof v === "object" ? Object.entries(v).map(([k, x]) => [k, J(x)]) : []);
const ov = (a, b) => !a || !b || a === b || a.startsWith(b + "/") || b.startsWith(a + "/");

const b64 = v => { const s = v.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)); };
const dec = v => JSON.parse(new TextDecoder().decode(b64(v)));
let keys = null, keysAt = 0;
async function verify(tok, env) {
  if (typeof tok !== "string" || tok.length > 10000) throw new E("Token required", "auth");
  const p = tok.split("."); if (p.length !== 3) throw new E("Bad token", "auth");
  let h, c; try { h = dec(p[0]); c = dec(p[1]); } catch { throw new E("Bad token", "auth"); }
  const n = Math.floor(Date.now() / 1000);
  if (h.alg !== "RS256" || !h.kid || c.aud !== PROJECT || c.iss !== ISS || typeof c.sub !== "string" || !c.sub || c.sub.length > 128 || !(c.exp > n) || !(c.iat <= n + 60)) throw new E("Token expired or invalid", "auth");
  if (!keys || Date.now() > keysAt) { const r = await fetch(JWKS, { cf: { cacheTtl: 3600, cacheEverything: true } }); if (!r.ok) throw new E("Could not load keys", "retry"); keys = (await r.json()).keys || []; keysAt = Date.now() + 3e6; }
  const k = keys.find(x => x.kid === h.kid); if (!k) throw new E("Unknown key", "auth");
  const pub = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, b64(p[2]), new TextEncoder().encode(p[0] + "." + p[1]))) throw new E("Bad signature", "auth");
  if (env.MECH_REQUIRE_LOGIN === "1" && c.firebase?.sign_in_provider === "anonymous") throw new E("Log in to your VitalStar account to play.", "login");
  return { uid: c.sub, name: str(c.name || "Pilot", 32), exp: c.exp * 1000 };
}

const FS = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents", FAR = 8.64e15, acc = new Map();
const fsn = f => { if (!f) return 0; if (f.integerValue !== undefined) return Number(f.integerValue) || 0; if (f.doubleValue !== undefined) return Number(f.doubleValue) || 0; if (f.timestampValue) return Date.parse(f.timestampValue) || 0; return 0; };
/* until when may this player keep playing? (ms, 0 = no access). Read with the player's OWN token, so the Firestore rules decide, same as Tank. */
async function accessEnd(tok, uid) {
  const h = acc.get(uid); if (h && Date.now() - h.at < 60000 && h.end > Date.now()) return h.end;
  const hd = { authorization: "Bearer " + tok };
  const [sr, cr] = await Promise.all([fetch(FS + "/subscription/" + encodeURIComponent(uid), { headers: hd }), fetch(FS + "/config/app", { headers: hd })]);
  if ((sr.status !== 200 && sr.status !== 404) || (cr.status !== 200 && cr.status !== 404)) throw new E("Could not verify your subscription. Try again in a moment.", "retry");
  let end = 0;
  if (sr.status === 200) { const f = (await sr.json()).fields || {}, x = fsn(f.expiresAt); if (f.status?.stringValue === "active" && x > Date.now()) end = x; }
  if (cr.status === 200) { const f = (await cr.json()).fields || {}; if (f.freeForAll?.booleanValue === true) { const u = fsn(f.freeUntil); if (!u) end = FAR; else if (u > Date.now()) end = Math.max(end, u); } }
  if (end > Date.now()) { acc.set(uid, { end, at: Date.now() }); if (acc.size > 5000) acc.clear(); }
  return end;
}
const gate = async (tok, u, env) => { if (env.MECH_REQUIRE_SUB !== "1") return Infinity; const end = await accessEnd(tok, u.uid); if (end <= Date.now()) throw new E("Your subscription has ended. Renew it on the VitalStar hub.", "subscription"); return end; };

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === "/health") return new Response("ok");
    if (u.pathname !== "/db" || req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("not found", { status: 404 });
    const al = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    if (al.length && !al.includes(req.headers.get("Origin"))) return new Response("origin", { status: 403 });
    if (u.searchParams.get("game") !== "mech-warrior") return new Response("unknown game", { status: 400 });
    const code = (u.searchParams.get("room") || "").toUpperCase();
    if (!code) return env.MECH_LOBBY.get(env.MECH_LOBBY.idFromName("mech:lobby")).fetch(req);
    if (!/^[A-Z0-9]{6}$/.test(code)) return new Response("bad room", { status: 400 });
    const h = new Headers(req.headers); h.set("x-room", code);
    return env.MECH_ROOM.get(env.MECH_ROOM.idFromName("mech:" + code)).fetch(new Request(req, { headers: h }));
  }
};

/* ---------- shared tree store + subscriptions ---------- */
class Base extends DurableObject {
  constructor(c, e) { super(c, e); this.t = {}; this.cs = new Map(); this.n = 0; this.rate = new Map(); }
  get(p) { let v = this.t; for (const k of parts(p)) { if (v == null || typeof v !== "object") return null; v = v[k]; } return v === undefined ? null : v; }
  send(c, m) { try { c.ws.send(J(m)); } catch {} }
  bud(k, max, ms) { const n = Date.now(); let b = this.rate.get(k); if (!b || n - b[0] > ms) { b = [n, 0]; this.rate.set(k, b); } if (++b[1] > max) throw new E("Slow down", "rate"); if (this.rate.size > 3000) for (const [x, y] of this.rate) if (n - y[0] > 120000) this.rate.delete(x); }
  fetch(req) {
    if (req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return this.internal ? this.internal(req) : new Response("websocket only", { status: 426 });
    const [cl, ws] = Object.values(new WebSocketPair()); ws.accept();
    const c = { ws, id: ++this.n, uid: null, exp: 0, subs: new Map(), od: new Set(), tok: 150, at: Date.now() }; this.cs.set(c.id, c);
    const to = setTimeout(() => { if (!c.uid) try { ws.close(4000, "auth timeout"); } catch {} }, 8000);
    ws.addEventListener("message", e => { this.msg(c, e.data); });
    const end = () => { clearTimeout(to); if (this.cs.delete(c.id)) this.left(c); };
    ws.addEventListener("close", end); ws.addEventListener("error", end);
    return new Response(null, { status: 101, webSocket: cl });
  }
  async msg(c, raw) {
    if (typeof raw !== "string" || raw.length > 65536) return this.send(c, { type: "error", error: "Message too large", code: "toolarge" });
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== "object") return;
    try {
      if (!c.uid) {
        if (m.type !== "auth") throw new E("Authenticate first", "auth"); if (c.authing) return; c.authing = 1;
        const u = await verify(m.token, this.env); c.subEnd = await gate(m.token, u, this.env); c.uid = u.uid; c.name = u.name; c.exp = u.exp; this.send(c, { type: "ready", serverTime: Date.now() }); return;
      }
      const n = Date.now(); c.tok = Math.min(150, c.tok + (n - c.at) * .12); c.at = n; if (c.tok < 1) throw new E("Slow down", "rate"); c.tok--;
      if ((n >= c.exp && m.type !== "refresh") || n >= c.subEnd) { const sb = n >= c.subEnd; this.send(c, { type: "error", id: m.id, error: sb ? "Your subscription has ended." : "Session expired", code: sb ? "subscription" : "expired" }); try { c.ws.close(4001, "expired"); } catch {} return; }
      if (m.type === "refresh") { const u = await verify(m.token, this.env); if (u.uid !== c.uid) throw new E("Wrong account", "auth"); c.exp = u.exp; c.subEnd = await gate(m.token, u, this.env); this.send(c, { type: "result", id: m.id, result: true }); }
      else if (m.type === "subscribe") this.sub(c, m);
      else if (m.type === "unsubscribe") c.subs.delete(String(m.sid));
      else if (m.type === "disconnect:add" || m.type === "disconnect:cancel") { const p = clean(m.path); if (m.type === "disconnect:add") { this.odOk(c, p); if (c.od.size < 8) c.od.add(p); } else c.od.delete(p); this.send(c, { type: "result", id: m.id, result: true }); }
      else if (m.type === "op") this.op(c, m);
      else throw new E("Unknown command");
    } catch (e) {
      this.send(c, { type: "error", id: m.id, sid: m.type === "subscribe" ? String(m.sid) : undefined, error: e.message || "Request failed", code: e.code || "" });
      if (!c.uid && m.type === "auth") { c.authing = 0; try { c.ws.close(4002, "auth failed"); } catch {} }
    }
  }
  sub(c, m) {
    const sid = String(m.sid), path = clean(m.path || ""), ev = m.event;
    if (!sid || sid.length > 12 || !["value", "child_added", "child_changed", "child_removed"].includes(ev)) throw new E("Bad subscription");
    this.canRead(path); if (c.subs.size >= 30 && !c.subs.has(sid)) throw new E("Too many subscriptions", "limit");
    const q = m.query && typeof m.query === "object" ? m.query : null; c.subs.set(sid, { path, ev, q });
    const v = this.get(path), en = ents(v, q);
    if (ev === "value") this.send(c, { type: "event", sid, event: ev, snapshot: snap(qv(en, v, q), path.split("/").pop() || null, path) });
    else if (ev === "child_added") for (const [k, x] of en) this.send(c, { type: "event", sid, event: ev, snapshot: snap(x, k, path + "/" + k) });
    this.send(c, { type: "subscribed", sid });
  }
  op(c, m) {
    const path = clean(m.path || ""), a = m.action; let res = true;
    if (a === "get") { this.canRead(path); const v = this.get(path), q = m.query && typeof m.query === "object" ? m.query : null; res = qv(ents(v, q), v, q); }
    else {
      let w;
      if (a === "set") w = [[path, m.value]]; else if (a === "remove") w = [[path, null]];
      else if (a === "update") { if (!m.value || typeof m.value !== "object" || Array.isArray(m.value) || J(m.value).length > 30000) throw new E("Bad update"); w = Object.entries(m.value).map(([k, v]) => [clean(path ? path + "/" + k : k), v]); }
      else if (a === "cas") { const cur = this.get(path); if (J(cur) !== J(m.expected ?? null)) return this.send(c, { type: "result", id: m.id, result: { committed: false, current: cur } }); w = [[path, m.value]]; res = { committed: true, current: null }; }
      else throw new E("Unsupported operation");
      if (J(w).length > 30000) throw new E("Too large");
      for (const [p, v] of w) { const out = this.rule(c, p, v); if (out !== SKIP) this.apply(p, out); }
      if (a === "cas") res.current = this.get(path);
    }
    this.send(c, { type: "result", id: m.id, result: res });
  }
  apply(p, v) {
    v = sv(v); const sg = parts(p), W = [];
    for (const c of this.cs.values()) for (const [sid, w] of c.subs) if (ov(w.path, p)) W.push([c, sid, w, w.ev === "value" ? null : cmap(this.get(w.path))]);
    if (!sg.length) this.t = v && typeof v === "object" ? v : {}; else setIn(this.t, sg, v);
    for (const [c, sid, w, b] of W) {
      const nv = this.get(w.path), key = w.path.split("/").pop() || null;
      if (w.ev === "value") { this.send(c, { type: "event", sid, event: "value", snapshot: snap(qv(ents(nv, w.q), nv, w.q), key, w.path) }); continue; }
      const a = new Map(ents(nv, w.q));
      for (const [k, x] of a) { const pr = b.get(k); if (pr === undefined) { if (w.ev === "child_added") this.send(c, { type: "event", sid, event: w.ev, snapshot: snap(x, k, w.path + "/" + k) }); } else if (w.ev === "child_changed" && pr !== J(x)) this.send(c, { type: "event", sid, event: w.ev, snapshot: snap(x, k, w.path + "/" + k) }); }
      if (w.ev === "child_removed") for (const [k, pr] of b) if (!a.has(k)) this.send(c, { type: "event", sid, event: w.ev, snapshot: snap(JSON.parse(pr), k, w.path + "/" + k) });
    }
  }
  odOk() { throw new E("Not allowed"); }
  left() {}
}

/* ---------- one object per match ---------- */
export class MechRoom extends Base {
  constructor(c, e) { super(c, e); this.pushed = ""; this.hb = null; this.code = ""; }
  fetch(req) { this.code = req.headers.get("x-room") || this.code; return super.fetch(req); }
  canRead() {}
  odOk(c, p) { const s = parts(p), id = s[1]; if (s.length !== 2 || !["players", "pos"].includes(s[0]) || !id) throw new E("Not allowed"); if (id !== c.uid && !(this.t.hostId === c.uid && this.t.players?.[id]?.bot)) throw new E("Not allowed"); }
  apply(p, v) { super.apply(p, v); if (!/^(pos|shots|hits|kills|blasts|chat)(\/|$)/.test(p)) this.sync(); }
  summ() { const t = this.t; if (!t.status) return null; const ps = {}; for (const [i, x] of Object.entries(t.players || {})) ps[i] = { name: x.name }; return { name: t.name, status: t.status, created: t.created, tier: t.tier, duration: t.duration, hostId: t.hostId, pw: t.pw ? 1 : null, players: ps }; }
  sync(force) { const s = this.summ(), k = J(s); if (!force && k === this.pushed) return; this.pushed = k; this.lobby(s); if (s && !this.hb) this.hb = setInterval(() => this.sync(true), 60000); if (!s && this.hb) { clearInterval(this.hb); this.hb = null; } }
  lobby(s) { if (!this.code) return; this.env.MECH_LOBBY.get(this.env.MECH_LOBBY.idFromName("mech:lobby")).fetch("https://lobby/internal", { method: "POST", body: J({ code: this.code, room: s }) }).catch(() => {}); }
  left(c) {
    const u = c.uid, paths = [...c.od];
    setTimeout(() => {
      const back = [...this.cs.values()].some(x => x.uid === u);
      if (!back && u) { for (const p of paths) { try { if (this.get(p) != null) this.apply(p, null); } catch {} } }
      if (!this.cs.size) { this.t = {}; this.sync(); if (this.hb) { clearInterval(this.hb); this.hb = null; } }
    }, 8000);
  }
  mk(v, u) {
    if (!v || typeof v !== "object") throw new E("Bad room"); const nm = str(v.name, 24); if (!nm) throw new E("Enter a room name first.");
    if (![60, 120, 180, 300].includes(v.duration) || !["city", "desert", "snow", "volcano"].includes(v.land) || !num(v.dens, 0, 1) || !Number.isInteger(v.tier) || v.tier < -1 || v.tier > 10) throw new E("Bad room settings");
    if (v.pw != null && !(typeof v.pw === "string" && /^[0-9a-f]{1,128}$/.test(v.pw))) throw new E("Bad password");
    return { status: "waiting", hostId: u, name: nm, duration: v.duration, land: v.land, dens: v.dens, tier: v.tier, pw: v.pw || null, created: Date.now() };
  }
  rec(v, bot) { v = v && typeof v === "object" ? v : {}; return { name: str(v.name, 14) || "Pilot", ic: str(v.ic, 8), col: num(v.col, 0, 0xffffff) ? v.col : 0xffffff, ar: Number.isInteger(v.ar) && v.ar >= 0 && v.ar <= 10 ? v.ar : 0, ready: !!bot, bot: bot ? 1 : null, x: 0, z: 0, h: 0, a: 0, hp: 100, k: 0, d: 0, dead: false }; }
  rule(c, p, v) {
    const s = parts(p), u = c.uid, t = this.t, host = t.hostId === u, pl = t.players || {}, mem = !!pl[u];
    if (!s.length) { if (v == null) { if (!t.status || host || !Object.keys(pl).length) return null; throw new E("Only the host can close this room."); } if (t.status) throw new E("Room already exists."); return this.mk(v, u); }
    if (!t.status) throw new E("Room not found.");
    const k = s[0];
    if (k === "players") return this.rPlayers(c, s, v, host, pl, mem);
    if (k === "pos") return this.rPos(c, s, v, host, pl);
    if (["shots", "hits", "kills", "blasts", "chat"].includes(k)) return this.rEvent(c, s, v, host, pl, mem);
    if (s.length !== 1) throw new E("Not allowed");
    return this.rField(c, k, v, host, pl, mem);
  }
  rPlayers(c, s, v, host, pl, mem) {
    const u = c.uid, t = this.t, id = s[1], isBot = !!pl[id]?.bot;
    if (s.length === 2) {
      if (v == null) { if (id === u || (host && isBot)) return null; throw new E("Not allowed"); }
      if (id === u) { if (pl[u]) return t.status === "waiting" ? { ...pl[u], ready: false } : SKIP; if (t.status !== "waiting") throw new E("That match already started."); if (Object.keys(pl).length >= 5) throw new E("Room is full (5 pilots)."); return this.rec(v, false); }
      if (host && t.status === "waiting" && !pl[id] && /^bot[a-z0-9]{1,24}$/.test(id) && Object.keys(pl).length < 5) return this.rec(v, true);
      throw new E("Not allowed");
    }
    if (s.length === 3) {
      const f = s[2], own = id === u, adm = host || (t.status === "finished" && mem);
      if (!pl[id]) throw new E("No such player");
      if (!(own || (host && isBot) || (adm && ["ready", "k", "d", "hp", "dead"].includes(f)))) throw new E("Not allowed");
      if (f === "ready" || f === "dead") { if (typeof v !== "boolean") throw new E("Bad value"); return v; }
      if (f === "hp") { if (!num(v, 0, 100)) throw new E("Bad value"); return v; }
      if (f === "k" || f === "d") { if (!Number.isInteger(v) || v < 0 || v > 999) throw new E("Bad value"); return v; }
    }
    throw new E("Not allowed");
  }
  rPos(c, s, v, host, pl) {
    const id = s[1]; if (s.length !== 2) throw new E("Not allowed");
    if (v == null) { if (id === c.uid || host) return null; throw new E("Not allowed"); }
    if (!((id === c.uid && pl[id]) || (host && pl[id]?.bot))) throw new E("Not allowed");
    this.bud(c.uid + "p", host ? 150 : 45, 1000);
    if (!v || typeof v !== "object" || !num(v.x, -300, 300) || !num(v.z, -300, 300)) throw new E("Bad position");
    const f = (x, lo, hi) => num(x, lo, hi) ? x : 0;
    return { x: v.x, z: v.z, h: f(v.h, -1e4, 1e4), a: f(v.a, -1e4, 1e4), vx: f(v.vx, -100, 100), vz: f(v.vz, -100, 100), t: Date.now() };
  }
  rEvent(c, s, v, host, pl, mem) {
    const u = c.uid, k = s[0], id = s[1], n = Date.now(), own = o => o === u || (host && !!pl[o]?.bot);
    if (s.length !== 2) throw new E("Not allowed"); if (v == null) return SKIP;
    if (!mem) throw new E("Join the room first."); if (!v || typeof v !== "object") throw new E("Bad event");
    if (k === "chat") { const tx = str(v.text, 180); if (v.pid !== u || v.id !== id || !tx) throw new E("Bad message"); this.bud(u + "c", 1, 800); const o = { id, pid: u, name: str(v.name, 24) || "Pilot", ic: str(v.ic, 8), text: tx, time: n }; this.trim(k, 60); return o; }
    this.bud(u + k, k === "shots" ? 60 : 30, 1000); let o;
    if (k === "shots") { if (!own(v.o) || !num(v.x, -300, 300) || !num(v.z, -300, 300) || !num(v.a, -1e4, 1e4)) throw new E("Bad shot"); o = { o: v.o, x: v.x, z: v.z, a: v.a, t: n }; if (v.w) o.w = 1; }
    else if (k === "hits") { if (v.o !== u || typeof v.v !== "string" || !pl[v.v]) throw new E("Bad hit"); o = { v: v.v, o: u, t: n }; if (v.w) o.w = 1; if (num(v.u, 0, 100)) o.u = Math.min(2.5, Math.max(.3, v.u)); }
    else if (k === "blasts") { if (v.o !== u || !num(v.x, -300, 300) || !num(v.z, -300, 300)) throw new E("Bad blast"); o = { o: u, x: v.x, z: v.z, t: n }; }
    else { if (!own(v.v) || typeof v.k !== "string" || !pl[v.k]) throw new E("Bad kill"); o = { k: v.k, kn: str(v.kn, 14), ki: str(v.ki, 8), vi: str(v.vi, 8), v: v.v, vn: str(v.vn, 14), t: n }; }
    setTimeout(() => { const g = this.t[k]; if (g) { delete g[id]; if (!Object.keys(g).length) delete this.t[k]; } }, 4000); /* events are one-shot: they live 4 s, silently */
    return o;
  }
  trim(k, max) { const g = this.t[k]; if (!g) return; const ks = Object.keys(g); if (ks.length >= max) ks.sort((a, b) => (g[a].time || 0) - (g[b].time || 0)).slice(0, ks.length - max + 1).forEach(x => delete g[x]); }
  rField(c, k, v, host, pl, mem) {
    const t = this.t, n = Date.now(), f = t.status;
    if (k === "hostId") { if (v === c.uid && mem && !pl[t.hostId]) return v; throw new E("Not allowed"); }
    if (k === "go") { if (v == null) { if (host || (f === "finished" && mem)) return null; throw new E("Not allowed"); } if (!host || !num(v, n - 2000, n + 12000)) throw new E("Bad start time"); return v; }
    if (k === "status") {
      if (v === "live") { const ids = Object.keys(pl); if (!host || f !== "waiting" || !num(t.go, n - 1500, n + 12000) || ids.length < 2 || !ids.every(i => pl[i].ready === true)) throw new E("Cannot start the match"); return v; }
      if (v === "finished") { if (f !== "live" || !mem || n < Number(t.go) + t.duration * 1000 - 3000) throw new E("The match is not over yet."); return v; }
      if (v === "waiting") { if (host || (f === "finished" && mem)) return v; throw new E("Not allowed"); }
      throw new E("Bad status");
    }
    if (!host || f !== "waiting") throw new E("Only the host can change the room.");
    if (k === "duration" && [60, 120, 180, 300].includes(v)) return v;
    if (k === "land" && ["city", "desert", "snow", "volcano"].includes(v)) return v;
    if (k === "tmode" && (v === "ffa" || v === "tdm")) return v;
    throw new E("Not allowed");
  }
}

/* ---------- the lobby: room list, leaderboard, lobby chat ---------- */
export class MechLobby extends Base {
  constructor(c, e) {
    super(c, e); this.t = { mechRooms: {}, mechLeaderboard: {}, mechLobbyChat: {} };
    c.blockConcurrencyWhile(async () => { const lb = await c.storage.get("lb"); if (lb) this.t.mechLeaderboard = lb; });
    setInterval(() => this.gc(), 30000);
  }
  canRead(p) { if (!["mechRooms", "mechLeaderboard", "mechLobbyChat"].includes(parts(p)[0])) throw new E("Not available"); }
  async internal(req) {
    if (req.method !== "POST") return new Response("no", { status: 405 });
    let b; try { b = await req.json(); } catch { return new Response("bad", { status: 400 }); }
    if (!b || !/^[A-Z0-9]{6}$/.test(b.code)) return new Response("bad", { status: 400 });
    this.apply("mechRooms/" + b.code, b.room ? { ...b.room, seen: Date.now() } : null); return new Response("ok");
  }
  apply(p, v) { super.apply(p, v); if (p.startsWith("mechLeaderboard")) { clearTimeout(this.pt); this.pt = setTimeout(() => this.ctx.storage.put("lb", this.t.mechLeaderboard), 3000); } }
  rule(c, p, v) {
    const s = parts(p), u = c.uid, n = Date.now();
    if (s[0] === "mechLeaderboard") {
      if (s.length !== 2 || s[1] !== u || v == null || typeof v !== "object") throw new E("Not allowed");
      this.bud(u + "lb", 3, 60000);
      const o = this.t.mechLeaderboard[u] || {}, cap = { wins: 3, losses: 3, draws: 3, played: 3, kills: 150, wk: 150, best: 1e5 }, r = { id: u, name: str(v.name, 24) || "Pilot" };
      if (v.wkId != null) { if (!Number.isInteger(v.wkId) || v.wkId < 0 || v.wkId > 1e6) throw new E("Bad score"); r.wkId = v.wkId; }
      for (const [f, m] of Object.entries(cap)) {
        const x = v[f] ?? 0, old = o[f] || 0; if (!Number.isInteger(x) || x < 0) throw new E("Bad score");
        if (f === "best") { if (x < old || x > m) throw new E("Bad score"); }
        else if (f === "wk" && v.wkId !== o.wkId) { if (x > m) throw new E("Bad score"); }
        else if (x < old || x - old > m) throw new E("Bad score");
        r[f] = x;
      }
      r.updatedAt = n; return r;
    }
    if (s[0] === "mechLobbyChat") {
      if (s.length !== 2) throw new E("Not allowed"); const old = this.t.mechLobbyChat[s[1]];
      if (v == null) { if (!old) return SKIP; if (+old.time <= n - 300000) return null; throw new E("Not allowed"); }
      if (old) throw new E("Message exists"); const tx = str(v.text, 180);
      if (!v || v.playerId !== u || v.id !== s[1] || !tx) throw new E("Bad message"); this.bud(u + "c", 1, 1500);
      return { id: s[1], playerId: u, name: str(v.name, 24) || "Pilot", ic: str(v.ic, 8), text: tx, time: n };
    }
    throw new E("Not allowed");
  }
  gc() {
    const n = Date.now();
    for (const [k, r] of Object.entries(this.t.mechRooms)) if (n - (r.seen || 0) > 200000) this.apply("mechRooms/" + k, null);
    for (const [k, x] of Object.entries(this.t.mechLobbyChat)) if (n - (x.time || 0) > 360000) this.apply("mechLobbyChat/" + k, null);
    const lb = this.t.mechLeaderboard, ks = Object.keys(lb);
    if (ks.length > 300) ks.sort((a, b) => (lb[b].wins || 0) - (lb[a].wins || 0) || (lb[b].kills || 0) - (lb[a].kills || 0)).slice(300).forEach(k => this.apply("mechLeaderboard/" + k, null));
  }
}

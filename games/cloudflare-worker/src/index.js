import { DurableObject } from "cloudflare:workers";

/* VitalStar Star Tank worker v3 (hardened).
   - Firebase ID token verified; anonymous accounts rejected.
   - An active subscription (or admin "free for all") is required. It is checked against Firestore with the
     player's OWN token, so the Firestore rules decide what the worker can see (no service account needed).
   - Rooms are created / joined through server operations (password, player cap and slot are enforced here).
   - Kills, deaths and the leaderboard are derived on the server from validated events. Clients cannot write them.
   - Per-connection rate limits, server timestamps, field whitelists, pruning and a reconnect grace period.
   Optional env var ALLOWED_ORIGINS="https://yoursite.com,https://www.yoursite.com" restricts who may open a socket. */

const FIREBASE_PROJECT_ID = "vitalstargames";
const FIREBASE_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const FS_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const FAR = 8.64e15;
const MAX_PLAYERS = 4, MAX_MAP = 11, DURATIONS = [60, 120, 180, 300];
const RECONNECT_GRACE_MS = 12000, CHAT_TTL = 300000, MAX_TREE_BYTES = 1800000;
const MAX_SPEED = 24; /* world units per second: fastest tank (17.3 with boost) plus slack for lag */
const ROOM_OPS = new Set(["start", "go", "reset", "abort"]);
const safeEq = (a, b) => { if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const treeBytes = t => t.length * 3 > MAX_TREE_BYTES ? new TextEncoder().encode(t).length : t.length; /* SQLite's row limit is in bytes, not characters */
let jwksCache = null, jwksExpiresAt = 0;
const accessCache = new Map();

class DbError extends Error { constructor(message, code) { super(message); this.code = code || ""; } }
const fail = (m, c) => new DbError(m, c);
const str = (v, max) => typeof v === "string" ? Array.from(v.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim()).slice(0, max).join("") : ""; /* cut by code point so an emoji is never split */
const finite = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization"
  }});
}
function decode64(value) {
  const s = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
}
function decodePart(value) { return JSON.parse(new TextDecoder().decode(decode64(value))); }
async function firebaseKeys() {
  if (jwksCache && Date.now() < jwksExpiresAt) return jwksCache;
  const r = await fetch(FIREBASE_JWKS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) throw fail("Could not load Firebase signing keys.", "retry");
  jwksCache = (await r.json()).keys || []; jwksExpiresAt = Date.now() + 3000000; return jwksCache;
}
async function verifyToken(token) {
  if (typeof token !== "string" || token.length > 10000) throw fail("A Firebase ID token is required.", "auth");
  const p = token.split("."); if (p.length !== 3) throw fail("Invalid Firebase ID token.", "auth");
  let h, c; try { h = decodePart(p[0]); c = decodePart(p[1]); } catch { throw fail("Invalid Firebase ID token.", "auth"); }
  const now = Math.floor(Date.now() / 1000);
  if (h.alg !== "RS256" || !h.kid || c.aud !== FIREBASE_PROJECT_ID || c.iss !== FIREBASE_ISSUER ||
      typeof c.sub !== "string" || !c.sub || c.sub.length > 128 || !Number.isFinite(c.exp) || c.exp <= now ||
      !Number.isFinite(c.iat) || c.iat > now + 60 || (c.auth_time !== undefined && !(Number(c.auth_time) <= now + 60))) throw fail("Firebase token is expired or invalid.", "auth");
  const key = (await firebaseKeys()).find(k => k.kid === h.kid); if (!key) throw fail("Unknown Firebase signing key.", "auth");
  const pub = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, decode64(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`))) throw fail("Firebase token signature is invalid.", "auth");
  if (String(c.firebase && c.firebase.sign_in_provider || "") === "anonymous") throw fail("Log in to your VitalStar account to play.", "login");
  return { uid: c.sub, name: String(c.name || "Player").slice(0, 32), exp: c.exp * 1000 };
}

/* Firestore REST values: integerValue / doubleValue / timestampValue */
function fsNum(f) {
  if (!f) return 0;
  if (f.integerValue !== undefined) return Number(f.integerValue) || 0;
  if (f.doubleValue !== undefined) return Number(f.doubleValue) || 0;
  if (f.timestampValue) return Date.parse(f.timestampValue) || 0;
  return 0;
}
/* When may this player keep playing until? (ms). 0 = no access. Same rules as the hub. */
async function accessEnd(token, uid) {
  const hit = accessCache.get(uid);
  if (hit && Date.now() - hit.at < 60000 && hit.end > Date.now()) return hit.end;
  const headers = { authorization: `Bearer ${token}` };
  const [sr, cr] = await Promise.all([
    fetch(`${FS_BASE}/subscription/${encodeURIComponent(uid)}`, { headers }),
    fetch(`${FS_BASE}/config/app`, { headers })
  ]);
  if ((sr.status !== 200 && sr.status !== 404) || (cr.status !== 200 && cr.status !== 404)) throw fail("Could not verify your subscription. Try again in a moment.", "retry");
  let end = 0;
  if (sr.status === 200) {
    const f = (await sr.json()).fields || {}, exp = fsNum(f.expiresAt);
    if (f.status && f.status.stringValue === "active" && exp > Date.now()) end = exp;
  }
  if (cr.status === 200) {
    const f = (await cr.json()).fields || {};
    if (f.freeForAll && f.freeForAll.booleanValue === true) {
      const until = fsNum(f.freeUntil);
      if (!until) end = FAR; else if (until > Date.now()) end = Math.max(end, until);
    }
  }
  if (end > Date.now()) { accessCache.set(uid, { end, at: Date.now() }); if (accessCache.size > 5000) accessCache.clear(); }
  return end;
}

/* Which tanks has this player unlocked? Read with the player's own token from wallets/{uid}/game/tank. */
async function ownedTank(token, uid) {
  const user = await verifyToken(token);
  if (user.uid !== uid) throw fail("Token belongs to another account.", "auth");
  const r = await fetch(`${FS_BASE}/wallets/${encodeURIComponent(uid)}/game/tank`, { headers: { authorization: `Bearer ${token}` } });
  if (r.status === 404) return 0;
  if (r.status !== 200) throw fail("Could not check your tanks. Try again in a moment.", "retry");
  const f = (await r.json()).fields || {};
  return Math.max(0, Math.min(10, Math.floor(fsNum(f.arm))));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type, authorization"
    }});
    if (url.pathname === "/health") return response({ ok: true, service: "vitalstar-star-tank-durable-database" });
    if (url.pathname !== "/db" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return response({ error: "WebSocket endpoint not found." }, 404);
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    if (allowed.length) { const o = request.headers.get("Origin"); if (!o || !allowed.includes(o)) return response({ error: "Origin not allowed." }, 403); }
    const game = (url.searchParams.get("game") || "").toLowerCase();
    if (game !== "star-tank") return response({ error: "Unknown game." }, 400);
    const id = env.GAME_DATABASE.idFromName(`vitalstar:${game}:database`);
    return env.GAME_DATABASE.get(id).fetch(request);
  }
};

const EV = { value: "v", child_added: "a", child_changed: "c", child_removed: "r" };
const EVR = { v: "value", a: "child_added", c: "child_changed", r: "child_removed" };

export class GameDatabase extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), tree TEXT NOT NULL)");
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO app_state (id, tree) VALUES (1, '{}')");
    this.tree = null; this.buckets = new WeakMap(); this.authTries = new WeakMap(); this.last = new Map(); this.joinFails = new Map(); this.lastGc = 0;
  }

  /* ---------- storage ---------- */
  readTree() {
    if (!this.tree) {
      const row = this.ctx.storage.sql.exec("SELECT tree FROM app_state WHERE id=1").one(); let t;
      try { t = JSON.parse(row.tree); } catch { t = {}; }
      if (!t || typeof t !== "object" || Array.isArray(t)) t = {};
      this.migrate(t); this.tree = t;
    }
    return this.tree;
  }
  /* passwords used to live inside the (publicly readable) room record: move them to a private node */
  migrate(t) {
    for (const k of ["nxTankRooms", "nxTankSecrets", "tankLobbyChat", "tankLeaderboard"]) if (!t[k] || typeof t[k] !== "object" || Array.isArray(t[k])) t[k] = {};
    for (const [code, r] of Object.entries(t.nxTankRooms)) {
      if (!r || typeof r !== "object") { delete t.nxTankRooms[code]; continue; }
      if (typeof r.pw === "string" && r.pw) { t.nxTankSecrets[code] = r.pw; r.locked = true; }
      delete r.pw;
    }
  }
  writeTree(tree) {
    const s = JSON.stringify(tree);
    if (treeBytes(s) > MAX_TREE_BYTES) throw fail("The server is full. Try again in a moment.", "full");
    this.ctx.storage.sql.exec("UPDATE app_state SET tree=? WHERE id=1", s); this.tree = tree;
  }
  att(ws) { return ws.deserializeAttachment() || {}; }
  setAtt(ws, a) { try { ws.serializeAttachment(a); } catch { throw fail("Too many subscriptions on this connection.", "limit"); } }
  send(ws, value) { try { ws.send(JSON.stringify(value)); } catch {} }

  /* ---------- paths ---------- */
  cleanPath(path) {
    if (typeof path !== "string" || path.length > 240 || path.startsWith("/") || path.endsWith("/")) throw fail("Invalid database path.");
    if (!path) return "";
    const parts = path.split("/");
    if (parts.some(k => !k || k.length > 100 || k === "." || k === ".." || /[.#$\[\]]/.test(k) || k === "__proto__" || k === "constructor" || k === "prototype")) throw fail("Invalid database path.");
    return parts.join("/");
  }
  pathParts(path) { return String(path || "").split("/").filter(Boolean); }
  getAt(tree, path) { let v = tree; for (const k of this.pathParts(path)) { if (v == null || typeof v !== "object") return null; v = v[k]; } return v === undefined ? null : v; }
  setAt(tree, path, value) {
    const parts = this.pathParts(path); if (!parts.length) return value == null ? {} : value;
    let cur = tree; for (let i = 0; i < parts.length - 1; i++) { const k = parts[i]; if (!cur[k] || typeof cur[k] !== "object" || Array.isArray(cur[k])) cur[k] = {}; cur = cur[k]; }
    const key = parts[parts.length - 1]; if (value == null) delete cur[key]; else cur[key] = value; return tree;
  }
  resolveValues(v) { if (Array.isArray(v)) return v.map(x => this.resolveValues(x)); if (v && typeof v === "object") { if (v[".sv"] === "timestamp") return Date.now(); const o = {}; for (const [k, x] of Object.entries(v)) o[k] = this.resolveValues(x); return o; } return v; }
  validObject(v, max = 20000) { return v && typeof v === "object" && !Array.isArray(v) && JSON.stringify(v).length <= max; }
  room(tree, code) { return tree?.nxTankRooms?.[code] || null; }
  inRoom(tree, code, uid) { return !!this.room(tree, code)?.players?.[uid]; }
  hostOfRoom(r) { const ids = Object.keys(r?.players || {}).sort(); return r && r.host && r.players?.[r.host] ? r.host : (ids[0] || null); }
  isOwnPlayerPath(path, uid) { const p = this.pathParts(path); return p.length >= 4 && p[0] === "nxTankRooms" && p[2] === "players" && p[3] === uid; }
  authorizeRead(path) {
    const p = this.pathParts(path);
    if (!p.length) throw fail("Database root access is disabled.");
    if (!["nxTankRooms", "tankLobbyChat", "tankLeaderboard"].includes(p[0])) throw fail("This database path is not available to Star Tank.");
    if (p[0] === "nxTankRooms" && p.length > 5) throw fail("Invalid room path.");
    if (p[0] === "tankLeaderboard" && p.length > 2) throw fail("Invalid leaderboard path.");
    if (p[0] === "tankLobbyChat" && p.length > 2) throw fail("Invalid lobby chat path.");
  }

  /* ---------- limits ---------- */
  rl(ws) {
    const n = Date.now(); let b = this.buckets.get(ws);
    if (!b) { b = { t: n, tokens: 60, strikes: 0 }; this.buckets.set(ws, b); }
    b.tokens = Math.min(60, b.tokens + (n - b.t) * 0.05); b.strikes = Math.max(0, b.strikes - (n - b.t) * 0.005); b.t = n;
    if (b.tokens < 1) { if (++b.strikes > 300) { try { ws.close(4008, "rate limit"); } catch {} } throw fail("Slow down.", "rate"); }
    b.tokens -= 1;
  }
  limit(key, ms) {
    const n = Date.now(), l = this.last.get(key) || 0;
    if (n - l < ms) throw fail("Slow down.", "rate");
    this.last.set(key, n);
    if (this.last.size > 5000) { for (const [k, t] of this.last) { const num = typeof t === "number"; if (n - (num ? t : (t && t.at) || 0) > (num ? 60000 : 900000)) this.last.delete(k); } }
  }
  actOf(room, uid) {
    const key = "act|" + room.created + "|" + room.go + "|" + uid;
    let a = this.last.get(key); if (!a || typeof a !== "object") { a = { shot: 0, gren: 0, mine: 0, mines: 0, kills: 0 }; this.last.set(key, a); }
    a.at = Date.now(); return a;
  }

  /* ---------- fast path: positions (no storage write, no whole-room events) ---------- */
  movePlayer(ws, m, uid, path) {
    const p = this.pathParts(path), v = m.value;
    if (m.action !== "update" || p.length !== 4 || p[0] !== "nxTankRooms" || p[2] !== "players" || p[3] !== uid) return false;
    const keys = v && typeof v === "object" ? Object.keys(v) : [];
    if (!keys.includes("x") || !keys.every(k => ["x", "z", "h", "a", "t"].includes(k))) return false;
    const n = Date.now();
    if (!finite(v.x, -200, 200) || (v.z !== undefined && !finite(v.z, -200, 200))) return false;
    for (const k of ["h", "a"]) if (v[k] !== undefined && !finite(v[k], -1e6, 1e6)) return false;
    if (v.t !== undefined && !finite(v.t, n - 60000, n + 60000)) return false; /* t must be a real timestamp, so it cannot be used to skip the shot-position check */
    const room = this.readTree().nxTankRooms?.[p[1]], player = room?.players?.[uid];
    if (!player) return false;
    let x = v.x, z = v.z !== undefined ? v.z : player.z;
    const key = "mv|" + room.created + "|" + room.go + "|" + uid, prev = this.last.get(key);
    if (prev && typeof prev === "object" && room.status === "live") {
      /* respawns jump on purpose: allow it while dead and for a moment after */
      const free = player.dead === true || n - (this.last.get("rs|" + uid) || 0) < 2500;
      if (!free) {
        const dt = Math.min(Math.max((n - prev.at) / 1000, 0.05), 5), lim = MAX_SPEED * dt + 3, dx = x - prev.x, dz = z - prev.z, d = Math.hypot(dx, dz);
        if (d > lim) { x = prev.x + dx / d * lim; z = prev.z + dz / d * lim; } /* too fast: clamp to the furthest legal point */
      }
    }
    this.last.set(key, { x, z, at: n });
    Object.assign(player, v, { x, z });
    const parent = p.slice(0, 3).join("/");
    for (const w of this.allWatchers()) {
      if (w.ws !== ws && w.ws.readyState === 1 && w.path === parent && w.event === "child_changed") this.send(w.ws, { type: "event", sid: w.sid, event: "child_changed", snapshot: this.snapshot(player, uid, path) });
    }
    this.send(ws, { type: "result", id: m.id, result: true });
    return true;
  }

  /* ---------- connection ---------- */
  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required", { status: 426 });
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ uid: null, authenticated: false, since: Date.now() });
    /* auth timeout runs from an alarm (a setTimeout is lost if the object is evicted) */
    const due = Date.now() + 9000, cur = await this.ctx.storage.getAlarm(); if (!cur || cur > due) await this.ctx.storage.setAlarm(due);
    return new Response(null, { status: 101, webSocket: client });
  }
  async authenticate(ws, m) {
    const user = await verifyToken(m.token);
    const end = await accessEnd(m.token, user.uid);
    if (end <= Date.now()) throw fail("Your subscription has ended. Renew it on the VitalStar hub.", "subscription");
    let n = 0; for (const w of this.ctx.getWebSockets()) if (w !== ws) { const x = this.att(w); if (x.authenticated && x.uid === user.uid) n++; }
    if (n >= 4) throw fail("Too many open sessions for this account.", "limit");
    this.setAtt(ws, { uid: user.uid, name: user.name, authenticated: true, exp: user.exp, subEnd: end, disconnect: [], watchers: [] });
    await this.clearGone(user.uid);
    this.send(ws, { type: "ready", uid: user.uid, serverTime: Date.now() });
  }
  async refresh(ws, a, m) {
    const user = await verifyToken(m.token);
    if (user.uid !== a.uid) throw fail("Token belongs to another account.", "auth");
    const end = await accessEnd(m.token, user.uid);
    if (end <= Date.now()) throw fail("Your subscription has ended.", "subscription");
    this.setAtt(ws, { ...a, exp: user.exp, subEnd: end });
    this.send(ws, { type: "refreshed", id: m.id });
  }
  async webSocketMessage(ws, raw) {
    if ((typeof raw === "string" ? raw.length : raw.byteLength) > 65536) {
      const idm = typeof raw === "string" ? /"id":"(\d{1,12})"\}$/.exec(raw.slice(-48)) : null; /* answer the right request instead of leaving it to time out */
      return this.send(ws, { type: "error", id: idm ? idm[1] : undefined, error: "Database message is too large.", code: "toolarge" });
    }
    let m; try { m = JSON.parse(String(raw)); } catch { return this.send(ws, { type: "error", error: "Invalid message JSON." }); }
    if (!m || typeof m !== "object") return;
    const a = this.att(ws);
    try {
      if (!a.authenticated) {
        const tries = (this.authTries.get(ws) || 0) + 1; this.authTries.set(ws, tries);
        if (tries > 5) { try { ws.close(4003, "too many attempts"); } catch {} return; }
        if (m.type !== "auth") throw fail("Authenticate with Firebase before using the database.", "auth");
        await this.authenticate(ws, m); return;
      }
      if (m.type === "refresh") { this.rl(ws); this.limit("rf|" + a.uid, 20000); await this.refresh(ws, a, m); return; }
      const n = Date.now();
      if (n >= a.exp || n >= a.subEnd) {
        const sub = n >= a.subEnd;
        this.send(ws, { type: "error", id: m.id, error: sub ? "Your subscription has ended." : "Session expired. Reconnecting.", code: sub ? "subscription" : "expired" });
        try { ws.close(4001, "expired"); } catch {} return;
      }
      this.rl(ws);
      if (m.type === "subscribe") { this.subscribe(ws, m, a); return; }
      if (m.type === "unsubscribe") { this.unsubscribe(ws, m.sid); return; }
      if (m.type === "disconnect:add" || m.type === "disconnect:cancel") {
        const path = this.cleanPath(m.path);
        if (!this.isOwnPlayerPath(path, a.uid)) throw fail("Disconnect cleanup is limited to your own room player record.");
        const cur = (a.disconnect || []).filter(p => p !== path);
        a.disconnect = m.type === "disconnect:add" ? [...cur, path].slice(-4) : cur;
        this.setAtt(ws, a); this.send(ws, { type: "result", id: m.id, result: true }); return;
      }
      if (m.type === "op") { await this.operation(ws, m, a); return; }
      throw fail("Unknown database command.");
    } catch (e) {
      this.send(ws, { type: "error", id: m.id, sid: m.type === "subscribe" ? String(m.sid) : undefined, error: e.message || "Database request failed.", code: e.code || "" });
      if (m.type === "refresh" && (e.code === "subscription" || e.code === "auth")) { try { ws.close(4002, "access ended"); } catch {} }
    }
  }

  /* ---------- subscriptions (compact, they live in the 2 KB socket attachment) ---------- */
  subscribe(ws, m, _a) {
    const sid = String(m.sid), path = this.cleanPath(m.path || ""), event = String(m.event || "value");
    this.authorizeRead(path);
    if (!sid || sid.length > 12 || !EV[event]) throw fail("Invalid subscription.");
    const q = m.query && typeof m.query === "object" ? m.query : null;
    const w = [sid, path, EV[event]]; if (q) w.push(q);
    const a = this.att(ws), list = (a.watchers || []).filter(x => x[0] !== sid);
    if (list.length >= 24) throw fail("Too many subscriptions on this connection.", "limit");
    list.push(w); a.watchers = list; this.setAtt(ws, a);
    const tree = this.readTree(), value = this.getAt(tree, path), entries = this.queryEntries(value, q);
    if (event === "value") this.send(ws, { type: "event", sid, event, snapshot: this.snapshot(this.queryValue(entries, value, q), this.pathParts(path).at(-1), path) });
    else if (event === "child_added") for (const [key, val] of entries) this.send(ws, { type: "event", sid, event, snapshot: this.snapshot(val, key, `${path}/${key}`) });
    this.send(ws, { type: "subscribed", sid });
  }
  queryValue(entries, value, query) { if (!query || (!query.limitToFirst && !query.limitToLast && !query.orderByChild && !query.orderByKey)) return value; const out = {}; for (const [k, v] of entries) out[k] = v; return out; }
  unsubscribe(ws, sid) { const a = this.att(ws); a.watchers = (a.watchers || []).filter(x => x[0] !== sid); this.setAtt(ws, a); }
  allWatchers() {
    const out = [], n = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const a = this.att(ws); if (!a.authenticated || n >= a.exp || n >= a.subEnd) continue;
      for (const w of a.watchers || []) out.push({ sid: w[0], path: w[1], event: EVR[w[2]], query: w[3] || null, ws });
    }
    return out;
  }
  queryEntries(value, query) {
    if (!value || typeof value !== "object") return [];
    let a = Object.entries(value);
    if (query?.orderByChild) { const k = query.orderByChild; a.sort((x, y) => { const av = x[1]?.[k], bv = y[1]?.[k]; return av === bv ? x[0].localeCompare(y[0]) : av == null ? -1 : bv == null ? 1 : av < bv ? -1 : 1; }); }
    else a.sort((x, y) => x[0].localeCompare(y[0]));
    if (query?.limitToLast) a = a.slice(-query.limitToLast);
    if (query?.limitToFirst) a = a.slice(0, query.limitToFirst);
    return a;
  }
  snapshot(value, key, path) { return { value: value == null ? null : value, key: key ?? null, path }; }

  /* ---------- operations ---------- */
  async operation(ws, m, a) {
    const id = m.id, path = this.cleanPath(m.path || ""), act = m.action;
    if (this.movePlayer(ws, m, a.uid, path)) return;
    if (act === "createRoom") await this.checkTank(m, a); /* async work happens before the tree is read, so no other write can be overwritten */
    const before = this.readTree(); let result;
    if (act === "get") {
      this.authorizeRead(path); let v = this.getAt(before, path);
      const q = m.query && typeof m.query === "object" ? m.query : null;
      if (q && v && typeof v === "object") v = this.queryValue(this.queryEntries(v, q), v, q);
      this.send(ws, { type: "result", id, result: v }); return;
    }
    if (ROOM_OPS.has(act)) {
      const r = this.roomOp(before, a, path, act);
      if (!r.committed) { this.send(ws, { type: "result", id, result: { committed: false } }); return; }
      const nx = structuredClone(before); nx.nxTankRooms[r.code] = r.out;
      this.afterWrite(before, nx); this.send(ws, { type: "result", id, result: { committed: true } }); return;
    }
    const next = structuredClone(before);
    if (act === "createRoom") result = this.createRoom(before, next, a, path, m.value);
    else if (act === "join") result = this.join(before, next, a, path, m.value);
    else if (act === "set" || act === "remove") result = this.write(before, next, a, act, path, act === "remove" ? null : this.resolveValues(m.value));
    else if (act === "update") {
      const updates = m.value || {}; if (!this.validObject(updates, 30000)) throw fail("Invalid update payload.");
      for (const [k, v] of Object.entries(updates)) { const child = this.cleanPath(path ? `${path}/${k}` : k), val = this.resolveValues(v); this.write(before, next, a, val === null ? "remove" : "set", child, val); }
      result = true;
    } else if (act === "cas") {
      const current = this.getAt(before, path);
      if (JSON.stringify(current) !== JSON.stringify(m.expected)) { this.send(ws, { type: "result", id, result: { committed: false, current } }); return; }
      result = this.write(before, next, a, "cas", path, this.resolveValues(m.value));
    } else throw fail("Unsupported database operation.");
    this.afterWrite(before, next);
    this.send(ws, { type: "result", id, result });
  }
  afterWrite(before, next) {
    for (const [code, r] of Object.entries(next.nxTankRooms || {})) {
      const o = before.nxTankRooms?.[code];
      if (r && r.status === "finished" && !r.rec && o && o.status === "live") this.finalize(next, code);
    }
    this.gc(next);
    this.writeTree(next); this.notify(before, next);
  }

  createRoom(before, next, a, path, v) {
    const p = this.pathParts(path);
    if (p.length !== 2 || p[0] !== "nxTankRooms" || !/^[A-Z0-9]{6}$/.test(p[1])) throw fail("Invalid room code.");
    if (before.nxTankRooms[p[1]]) throw fail("Room code already exists.");
    const r = v && v.room; if (!r || typeof r !== "object") throw fail("Invalid room.");
    const name = str(r.name, 24); if (!name) throw fail("Enter a room name first.");
    if (!DURATIONS.includes(r.duration) || !int(r.map, 0, MAX_MAP) || !int(r.tank, 0, 10) || !(r.team === 0 || r.team === 1)) throw fail("Invalid room settings.");
    const rooms = Object.values(before.nxTankRooms);
    if (rooms.filter(x => x && x.host === a.uid && x.status === "waiting").length >= 3) throw fail("Close your other rooms first.");
    if (rooms.length >= 300) throw fail("The server is full. Try again soon.", "full");
    if (typeof v.pw === "string" && v.pw && !/^[0-9a-f]{64}$/.test(v.pw)) throw fail("Password rooms need a secure (HTTPS) browser.");
    const pw = typeof v.pw === "string" && v.pw ? v.pw.slice(0, 128) : null;
    next.nxTankRooms[p[1]] = { status: "waiting", duration: r.duration, map: r.map, name, locked: !!pw, tank: r.tank, team: r.team, created: Date.now(), host: a.uid };
    if (pw) next.nxTankSecrets[p[1]] = pw;
    return true;
  }
  join(before, next, a, path, v) {
    const p = this.pathParts(path);
    if (p.length !== 2 || p[0] !== "nxTankRooms") throw fail("Invalid room.");
    const code = p[1], room = before.nxTankRooms[code]; if (!room) throw fail("Room not found.");
    const ps = room.players || {};
    if (ps[a.uid]) return { ci: ps[a.uid].ci, ar: ps[a.uid].ar };
    if (room.status !== "waiting") throw fail("That match already started.");
    if (Object.keys(ps).length >= MAX_PLAYERS) throw fail("Room is full (" + MAX_PLAYERS + " players).");
    if (room.locked && room.host !== a.uid) {
      const now = Date.now(), fl = (this.joinFails.get(a.uid) || []).filter(t => now - t < 60000);
      if (fl.length >= 8) throw fail("Too many wrong passwords. Wait a minute.", "rate");
      if (!v || typeof v.pw !== "string" || !safeEq(v.pw, before.nxTankSecrets[code])) { fl.push(now); this.joinFails.set(a.uid, fl); throw fail("Wrong password."); }
    }
    const used = new Set(Object.values(ps).map(x => x.ci)); let ci = 0; while (used.has(ci)) ci++;
    const pl = (v && v.player) || {};
    const rec = { name: str(pl.name, 16) || "Player", ic: str(pl.ic, 8), lv: int(pl.lv, 1, 20) ? pl.lv : 1, ci, col: int(pl.col, 0, 0xffffff) ? pl.col : 0x667f3c,
      ar: typeof room.tank === "number" ? room.tank : (int(pl.ar, 0, 10) ? pl.ar : 0), ready: false, inn: false, x: 0, z: 0, h: 0, a: 0, hp: 100, k: 0, d: 0, dead: false };
    const nr = next.nxTankRooms[code]; nr.players = nr.players || {}; nr.players[a.uid] = rec;
    return { ci, ar: rec.ar };
  }

  async checkTank(m, a) {
    const r = m.value && m.value.room;
    if (r && typeof r === "object" && Number.isInteger(r.tank) && r.tank > 0) {
      const owned = await ownedTank(m.value.token, a.uid);
      if (r.tank > owned) throw fail("You have not unlocked that tank yet.");
    }
  }
  /* start / go / reset / abort: the client no longer sends the whole room, the server builds and validates the change */
  roomOp(before, a, path, act) {
    const p = this.pathParts(path);
    if (p.length !== 2 || p[0] !== "nxTankRooms") throw fail("Invalid room.");
    const room = before.nxTankRooms[p[1]]; if (!room) throw fail("Room not found.");
    const ps = room.players || {}, ids = Object.keys(ps);
    const want = { start: "countdown", go: "live", reset: "waiting", abort: "waiting" }[act], from = { start: "waiting", go: "countdown", reset: "finished", abort: "countdown" }[act];
    if (room.status !== from) return { committed: false };
    if (act === "start" && (ids.length < 2 || !ids.every(i => ps[i].ready === true))) return { committed: false };
    if (act === "abort" && ids.length >= 2) return { committed: false };
    const proposed = structuredClone(room); proposed.status = want;
    if (act === "reset" || act === "abort") for (const i of ids) { const q = proposed.players[i]; q.ready = false; q.inn = false; if (act === "reset") { q.k = 0; q.d = 0; q.hp = 100; q.dead = false; } }
    return { committed: true, code: p[1], out: this.transition(room, proposed, a.uid, true) };
  }

  /* generic write router for set / remove / cas */
  write(before, next, a, action, path, value) {
    const p = this.pathParts(path), uid = a.uid;
    if (!p.length) throw fail("Database root writes are disabled.");
    if (p[0] === "tankLeaderboard") throw fail("The leaderboard is maintained by the server.");
    if (p[0] === "tankLobbyChat") return this.writeLobby(before, next, a, action, p, value);
    if (p[0] !== "nxTankRooms") throw fail("This database path is not available to Star Tank.");
    if (p.length === 1) throw fail("Room-level changes are restricted.");
    const code = p[1], room = before.nxTankRooms[code];
    if (p.length === 2) {
      if (action === "remove") {
        if (!room) return true;
        if (room.host === uid || !Object.keys(room.players || {}).length) { delete next.nxTankRooms[code]; return true; }
        throw fail("Only the host can close this room.");
      }
      if (action === "cas") { if (!room) throw fail("Room not found."); const out = this.transition(room, value, uid); next.nxTankRooms[code] = out; return { committed: true, current: out }; }
      throw fail("Rooms are created through createRoom.");
    }
    if (!room) throw fail("Room not found.");
    const sect = p[2];
    if (sect === "players") {
      if (p.length < 4 || p[3] !== uid) throw fail("You can only change your own player record.");
      return this.playerWrite(before, next, uid, code, p.slice(4), action, value);
    }
    if (p.length === 4 && ["shots", "grens", "mines", "kills", "chat"].includes(sect)) return this.eventWrite(before, next, uid, code, sect, p[3], action, value);
    if (p.length === 3 && ["duration", "map", "status"].includes(sect) && action === "set") return this.settingWrite(next, uid, code, room, sect, value);
    throw fail("You do not have permission to change this room data.");
  }
  writeLobby(before, next, a, action, p, v) {
    if (p.length !== 2) throw fail("This lobby chat operation is not allowed.");
    const old = before.tankLobbyChat[p[1]], chat = next.tankLobbyChat;
    if (action === "remove") {
      if (!old) return true;
      if (Number(old.time) > Date.now() - CHAT_TTL) throw fail("Only expired lobby messages can be removed.");
      delete chat[p[1]]; return true;
    }
    if (action !== "set") throw fail("This lobby chat operation is not allowed.");
    if (old) throw fail("That message already exists.");
    if (!this.validObject(v, 1500) || typeof v.text !== "string") throw fail("Invalid lobby chat message.");
    const text = str(v.text, 180); if (!text || v.id !== p[1] || v.playerId !== a.uid) throw fail("Invalid lobby chat message.");
    this.limit("lc|" + a.uid, 1500);
    chat[p[1]] = { id: p[1], playerId: a.uid, name: str(v.name, 24) || "Player", ic: str(v.ic, 8), text, time: Date.now() };
    return true;
  }
  settingWrite(next, uid, code, room, sect, value) {
    if (this.hostOfRoom(room) !== uid) throw fail("Only the host can change room settings.");
    const nr = next.nxTankRooms[code];
    if (sect === "status") {
      if (value !== "finished" || room.status !== "live") throw fail("Invalid status change.");
      if (Date.now() < Number(room.go) + Number(room.duration) * 1000 - 4000) throw fail("The match is not over yet.");
      nr.status = "finished"; return true;
    }
    if (room.status !== "waiting") throw fail("Settings can only change in the lobby.");
    if (sect === "duration") { if (!DURATIONS.includes(value)) throw fail("Invalid match length."); nr.duration = value; return true; }
    if (!int(value, 0, MAX_MAP)) throw fail("Invalid map."); nr.map = value; return true;
  }
  playerWrite(before, next, uid, code, rest, action, value) {
    const rec = next.nxTankRooms[code]?.players?.[uid];
    if (!rec) throw fail("You are not in this room.");
    if (rest.length === 0) {
      if (action === "remove") { delete next.nxTankRooms[code].players[uid]; return true; }
      throw fail("Use join to enter a room.");
    }
    if (rest.length !== 1 || action !== "set") throw fail("Invalid player path.");
    const f = rest[0], v = value;
    if (f === "k" || f === "d") return true; /* server-owned: kills and deaths come from validated events */
    const bool = () => { if (typeof v !== "boolean") throw fail("Invalid value."); return v; };
    const num = (lo, hi) => { if (!finite(v, lo, hi)) throw fail("Invalid value."); return v; };
    switch (f) {
      case "ready": case "inn": rec[f] = bool(); break;
      case "dead": { const b = bool(); if (rec.dead === true && b === false) this.last.set("rs|" + uid, Date.now()); rec.dead = b; break; }
      case "hp": rec.hp = num(0, 100); break;
      case "x": case "z": case "h": case "a": case "t": throw fail("Position is sent through the move stream.");
      default: throw fail("This player field cannot be changed.");
    }
    return true;
  }
  eventWrite(before, next, uid, code, kind, key, action, v) {
    const room = before.nxTankRooms[code], evs = next.nxTankRooms[code][kind] || (next.nxTankRooms[code][kind] = {});
    if (!this.inRoom(before, code, uid)) throw fail("You are not in this room.");
    if (key.length > 60) throw fail("Invalid event key.");
    if (action === "remove") {
      const old = room[kind]?.[key]; if (!old) return true;
      const own = kind === "kills" ? old.v : kind === "chat" ? old.pid : old.o;
      if (own !== uid) throw fail("Room events must belong to your player.");
      delete evs[key]; return true;
    }
    if (action !== "set") throw fail("Invalid room event.");
    if (room[kind]?.[key]) throw fail("That event already exists.");
    if (!this.validObject(v, 3000)) throw fail("Invalid room event.");
    const now = Date.now(), pl = room.players[uid];
    if (kind === "chat") {
      const text = str(v.text, 180); if (!text || v.pid !== uid || v.id !== key) throw fail("Invalid room chat message.");
      this.limit("rc|" + uid, 800);
      evs[key] = { id: key, pid: uid, name: pl.name, ic: pl.ic, text, time: now }; return true;
    }
    if (room.status !== "live" || now < Number(room.go) - 500) throw fail("The match is not running.");
    const act = this.actOf(room, uid);
    const near = (x, z, r) => !pl.t || Math.hypot(x - pl.x, z - pl.z) <= r; /* before the first position arrives, skip the check */
    if (kind === "shots") {
      if (v.o !== uid || !finite(v.x, -150, 150) || !finite(v.z, -150, 150) || !finite(v.a, -1e6, 1e6) || !near(v.x, v.z, 24)) throw fail("Invalid shot.");
      this.limit("sh|" + uid, 120); act.shot = now;
      evs[key] = { o: uid, x: v.x, z: v.z, a: v.a, hm: v.hm ? 1 : 0, t: now }; return true;
    }
    if (kind === "grens") {
      if (v.o !== uid || !finite(v.x, -150, 150) || !finite(v.z, -150, 150) || !finite(v.a, -1e6, 1e6) || !finite(v.p, 0, 1) || !near(v.x, v.z, 24)) throw fail("Invalid grenade.");
      this.limit("gr|" + uid, 500); act.gren = now;
      evs[key] = { o: uid, x: v.x, z: v.z, a: v.a, p: v.p, t: now }; return true;
    }
    if (kind === "mines") {
      if (v.o !== uid || !finite(v.x, -150, 150) || !finite(v.z, -150, 150) || !near(v.x, v.z, 24)) throw fail("Invalid mine.");
      if (act.mines >= 40) throw fail("Too many mines.");
      this.limit("mn|" + uid, 300); act.mine = now; act.mines++;
      evs[key] = { o: uid, x: v.x, z: v.z, t: now }; return true;
    }
    /* kills: reported by the victim; the killer must have fired recently; one death per respawn; tallied here */
    if (v.v !== uid || typeof v.k !== "string" || v.k === uid || !room.players[v.k]) throw fail("Invalid kill report.");
    const ka = this.actOf(room, v.k);
    if (!(now - ka.shot < 4000 || now - ka.gren < 4500 || now - ka.mine < 50000)) throw fail("No matching shot from that player.");
    if (ka.kills >= 80) throw fail("Too many kills.");
    this.limit("dt|" + uid, 2500); this.limit("kp|" + v.k + "|" + uid, 3500); ka.kills++;
    evs[key] = { k: v.k, v: uid, t: now };
    const np = next.nxTankRooms[code].players;
    np[v.k].k = (np[v.k].k | 0) + 1; np[uid].d = (np[uid].d | 0) + 1;
    return true;
  }

  /* room transactions: built from the stored room, only validated changes are applied */
  transition(old, next, uid, trusted) {
    if (!trusted && !this.validObject(next, 50000)) throw fail("Invalid room transaction.");
    const oldP = old.players || {}, newP = next.players || {}, now = Date.now();
    if (!(old.host === uid || oldP[uid])) throw fail("You are not in this room.");
    if (JSON.stringify(Object.keys(oldP).sort()) !== JSON.stringify(Object.keys(newP).sort())) throw fail("Room membership must be changed through player records.");
    for (const k of Object.keys({ ...old, ...next })) if (!["status", "startAt", "go", "players", "rec"].includes(k) && JSON.stringify(old[k]) !== JSON.stringify(next[k])) throw fail("Protected room settings cannot be changed.");
    const host = this.hostOfRoom(old) === uid, from = old.status, to = next.status, ids = Object.keys(oldP);
    let allowed = [], force = null, kind = "same";
    if (from !== to) {
      if (from === "waiting" && to === "countdown") { if (ids.length < 2 || !ids.every(i => oldP[i].ready === true)) throw fail("Everyone must be ready."); kind = "start"; }
      else if (from === "countdown" && to === "waiting") { if (ids.length >= 2) throw fail("Invalid room status transition."); kind = "abort"; allowed = ["ready", "inn"]; force = { ready: false, inn: false }; }
      else if (from === "countdown" && to === "live") { if (!host) throw fail("Only the host can start the match."); if (now < Number(old.startAt) - 500) throw fail("Countdown has not finished."); kind = "go"; }
      else if (from === "live" && to === "finished") { if (!host) throw fail("Only the host can end the match."); if (now < Number(old.go) + Number(old.duration) * 1000 - 4000) throw fail("The match is not over yet."); kind = "finish"; }
      else if (from === "finished" && to === "waiting") { kind = "reset"; allowed = ["ready", "inn", "k", "d", "hp", "dead"]; force = { ready: false, inn: false, k: 0, d: 0, hp: 100, dead: false }; }
      else throw fail("Invalid room status transition.");
    }
    const players = {};
    for (const id of ids) {
      const o = oldP[id], n = newP[id] || {}, rec = { ...o };
      for (const k of Object.keys({ ...o, ...n })) {
        if (JSON.stringify(o[k]) === JSON.stringify(n[k])) continue;
        if (!allowed.includes(k) || n[k] !== force[k]) throw fail("Protected player data cannot be changed.");
        rec[k] = n[k];
      }
      players[id] = rec;
    }
    const out = { ...old, players };
    if (kind === "start") { out.status = "countdown"; out.startAt = now + 5000; delete out.go; }
    else if (kind === "go") { out.status = "live"; out.go = now + 3000; out.part = Object.fromEntries(ids.map(i => [i, { name: oldP[i].name, ic: oldP[i].ic, lv: oldP[i].lv }])); /* who started, so leavers can be counted as losses */ }
    else if (kind === "finish") out.status = "finished";
    else if (kind === "abort") { out.status = "waiting"; delete out.startAt; delete out.go; delete out.part; }
    else if (kind === "reset") { out.status = "waiting"; delete out.startAt; delete out.go; delete out.rec; delete out.part; }
    return out;
  }

  /* ---------- results: leaderboard is written only by the server ---------- */
  finalize(next, code) {
    const room = next.nxTankRooms[code]; if (!room || room.rec) return; room.rec = 1;
    if (Date.now() < Number(room.go) + Number(room.duration) * 1000 - 6000) return;
    const ps = room.players || {}, ids = Object.keys(ps), part = room.part && typeof room.part === "object" ? room.part : {};
    const left = Object.keys(part).filter(i => !ps[i]); /* quitting mid-match counts as a loss */
    if (!ids.length || ids.length + left.length < 2) return;
    const lb = next.tankLeaderboard;
    const bump = (id, who, kk, res) => {
      const e = lb[id] || { id, wins: 0, losses: 0, draws: 0, played: 0, kills: 0 };
      e.id = id; e.name = who.name || "Player"; e.ic = who.ic || ""; e.lv = who.lv || 1; e.played++; e.kills += kk;
      if (res === "win") e.wins++; else if (res === "loss") e.losses++; else e.draws++;
      e.updatedAt = Date.now(); lb[id] = e;
    };
    for (const id of left) bump(id, part[id] || {}, 0, "loss");
    if (ids.length === 1) { bump(ids[0], ps[ids[0]], ps[ids[0]].k | 0, "win"); return; }
    const TT = !!room.team, tk = [0, 0]; ids.forEach(i => { tk[(ps[i].ci | 0) % 2] += ps[i].k | 0; });
    const top = TT ? Math.max(tk[0], tk[1]) : Math.max(...ids.map(i => ps[i].k | 0));
    const tied = TT ? tk[0] === tk[1] : ids.filter(i => (ps[i].k | 0) === top).length > 1;
    for (const id of ids) {
      const p = ps[id], kk = p.k | 0, mine = TT ? tk[(p.ci | 0) % 2] === top : kk === top;
      bump(id, p, kk, mine ? (tied ? "draw" : "win") : "loss");
    }
  }
  gc(next, force) {
    const n = Date.now(); if (!force && n - this.lastGc < 4000) return; this.lastGc = n;
    const rooms = next.nxTankRooms;
    for (const [code, r] of Object.entries(rooms)) {
      if (!r || typeof r !== "object") { delete rooms[code]; continue; }
      if (r.status === "live" && Number(r.go) + Number(r.duration) * 1000 + 30000 < n) { r.status = "finished"; this.finalize(next, code); }
      const age = n - (+r.created || 0);
      if ((!Object.keys(r.players || {}).length && age > 60000) || age > 10800000) { delete rooms[code]; continue; }
      for (const k of ["shots", "grens", "mines", "kills"]) if (r[k]) for (const [id, e] of Object.entries(r[k])) if (!e || n - (+e.t || 0) > 30000) delete r[k][id];
      if (r.chat) { const ks = Object.keys(r.chat); if (ks.length > 80) ks.sort((a, b) => (+r.chat[a].time || 0) - (+r.chat[b].time || 0)).slice(0, ks.length - 60).forEach(k => delete r.chat[k]); }
    }
    const codes = Object.keys(rooms);
    if (codes.length > 300) codes.sort((a, b) => (+rooms[a].created || 0) - (+rooms[b].created || 0)).filter(c => rooms[c].status === "waiting").slice(0, codes.length - 300).forEach(c => delete rooms[c]);
    for (const c of Object.keys(next.nxTankSecrets)) if (!rooms[c]) delete next.nxTankSecrets[c];
    const chat = next.tankLobbyChat, ck = Object.keys(chat);
    for (const k of ck) if (!chat[k] || (+chat[k].time || 0) < n - CHAT_TTL - 60000) delete chat[k];
    const ck2 = Object.keys(chat); if (ck2.length > 100) ck2.sort((a, b) => (+chat[a].time || 0) - (+chat[b].time || 0)).slice(0, ck2.length - 100).forEach(k => delete chat[k]);
    const lb = next.tankLeaderboard, lk = Object.keys(lb);
    if (lk.length > 300) lk.sort((a, b) => (lb[b].wins || 0) - (lb[a].wins || 0) || (lb[b].kills || 0) - (lb[a].kills || 0)).slice(300).forEach(k => delete lb[k]);
  }

  /* ---------- change notifications ---------- */
  notify(before, after) {
    for (const w of this.allWatchers()) {
      if (w.ws.readyState !== 1) continue;
      const bv = this.getAt(before, w.path), av = this.getAt(after, w.path);
      if (bv === av && !(bv && typeof bv === "object")) continue;
      const be = this.queryEntries(bv, w.query), ae = this.queryEntries(av, w.query);
      if (w.event === "value") { if (JSON.stringify(bv) === JSON.stringify(av)) continue; const v = this.queryValue(ae, av, w.query); this.send(w.ws, { type: "event", sid: w.sid, event: "value", snapshot: this.snapshot(v, this.pathParts(w.path).at(-1), w.path) }); continue; }
      const bm = new Map(be), am = new Map(ae), keys = new Set([...bm.keys(), ...am.keys()]);
      for (const k of keys) {
        if (!bm.has(k) && am.has(k)) { if (w.event === "child_added") this.send(w.ws, { type: "event", sid: w.sid, event: "child_added", snapshot: this.snapshot(am.get(k), k, `${w.path}/${k}`) }); }
        else if (bm.has(k) && !am.has(k)) { if (w.event === "child_removed") this.send(w.ws, { type: "event", sid: w.sid, event: "child_removed", snapshot: this.snapshot(bm.get(k), k, `${w.path}/${k}`) }); }
        else if (w.event === "child_changed" && JSON.stringify(bm.get(k)) !== JSON.stringify(am.get(k))) this.send(w.ws, { type: "event", sid: w.sid, event: "child_changed", snapshot: this.snapshot(am.get(k), k, `${w.path}/${k}`) });
      }
    }
  }

  /* ---------- disconnects: wait a few seconds so a network blip does not drop you from the match ---------- */
  async clearGone(uid) { const g = (await this.ctx.storage.get("gone")) || {}; if (g[uid]) { delete g[uid]; await this.ctx.storage.put("gone", g); } }
  async webSocketClose(ws) {
    try { ws.close(1000, "closed"); } catch {}
    const a = this.att(ws); if (!a.authenticated || !(a.disconnect || []).length) return;
    const g = (await this.ctx.storage.get("gone")) || {}, at = Date.now() + RECONNECT_GRACE_MS;
    g[a.uid] = { paths: a.disconnect, at }; await this.ctx.storage.put("gone", g);
    const cur = await this.ctx.storage.getAlarm(); if (!cur || cur > at + 200) await this.ctx.storage.setAlarm(at + 200);
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
  async alarm() {
    const n = Date.now(), g = (await this.ctx.storage.get("gone")) || {}, before = this.readTree();
    let pendingAuth = Infinity; /* sockets that never logged in are closed after 8 s */
    for (const ws of this.ctx.getWebSockets()) { const a = this.att(ws); if (a.authenticated) continue; const due = (a.since || 0) + 8000; if (due <= n) { try { ws.close(4000, "auth timeout"); } catch {} } else pendingAuth = Math.min(pendingAuth, due); }
    const live = new Set(); for (const ws of this.ctx.getWebSockets()) { const a = this.att(ws); if (a.authenticated && ws.readyState === 1) live.add(a.uid); }
    const next = structuredClone(before); let changed = false;
    for (const [uid, e] of Object.entries(g)) {
      if (live.has(uid)) { delete g[uid]; changed = true; continue; }
      if (e.at <= n) {
        for (const p of e.paths || []) { try { if (this.isOwnPlayerPath(this.cleanPath(p), uid)) this.setAt(next, p, null); } catch {} }
        delete g[uid]; changed = true;
      }
    }
    if (changed) await this.ctx.storage.put("gone", g);
    this.gc(next, true);
    if (JSON.stringify(next) !== JSON.stringify(before)) this.afterWrite(before, next);
    let t = pendingAuth; for (const e of Object.values(g)) t = Math.min(t, e.at);
    if (Object.values(next.nxTankRooms).some(r => r && (r.status === "live" || r.status === "countdown"))) t = Math.min(t, n + 30000);
    if (t < Infinity) await this.ctx.storage.setAlarm(Math.max(t, n + 1000));
  }
}

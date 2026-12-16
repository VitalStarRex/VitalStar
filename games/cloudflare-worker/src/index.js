import { DurableObject } from "cloudflare:workers";

const FIREBASE_PROJECT_ID = "vitalstargames";
const FIREBASE_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let jwksCache = null;
let jwksExpiresAt = 0;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "content-type, authorization",
    },
  });
}

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function decodeJsonPart(value) {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value)));
}

async function getFirebaseKeys() {
  if (jwksCache && Date.now() < jwksExpiresAt) return jwksCache;

  const response = await fetch(FIREBASE_JWKS_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!response.ok) throw new Error("Could not load Firebase signing keys.");

  const body = await response.json();
  jwksCache = body.keys || [];
  jwksExpiresAt = Date.now() + 50 * 60 * 1000;
  return jwksCache;
}

async function verifyFirebaseToken(token) {
  if (typeof token !== "string" || token.length > 10000) {
    throw new Error("A valid Firebase ID token is required.");
  }

  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid Firebase ID token.");

  const header = decodeJsonPart(parts[0]);
  const claims = decodeJsonPart(parts[1]);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported token signature.");
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    claims.aud !== FIREBASE_PROJECT_ID ||
    claims.iss !== FIREBASE_ISSUER ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    claims.sub.length > 128 ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now + 60
  ) {
    throw new Error("Firebase token is expired or has invalid claims.");
  }

  const jwks = await getFirebaseKeys();
  const jwk = jwks.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error("Unknown Firebase signing key.");

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );

  if (!valid) throw new Error("Firebase token signature is invalid.");
  return { uid: claims.sub, name: String(claims.name || "Player").slice(0, 32) };
}

function safeRoomPart(value, label) {
  const part = String(value || "").trim();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(part)) {
    throw new Error(`Invalid ${label}.`);
  }
  return part;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type, authorization",
        },
      });
    }

    if (url.pathname === "/health") {
      return json({ ok: true, service: "vitalstar-games-realtime" });
    }

    if (url.pathname !== "/ws") {
      return json({ error: "Not found" }, 404);
    }

    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return json({ error: "WebSocket upgrade required." }, 426);
    }

    try {
      const game = safeRoomPart(url.searchParams.get("game"), "game");
      const room = safeRoomPart(url.searchParams.get("room"), "room");
      const id = env.GAME_ROOM.idFromName(`${game}:${room}`);
      return env.GAME_ROOM.get(id).fetch(request);
    } catch (error) {
      return json({ error: error.message || "Invalid room." }, 400);
    }
  },
};

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS room_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS room_players (
        uid TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        joined_at INTEGER NOT NULL,
        ready INTEGER NOT NULL DEFAULT 0,
        state TEXT NOT NULL DEFAULT '{}'
      );
      CREATE TABLE IF NOT EXISTS room_chat (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uid TEXT NOT NULL,
        name TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
  }

  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required.", { status: 426 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ authenticated: false, uid: null, name: "Player" });

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, rawMessage) {
    let message;
    try {
      message = JSON.parse(String(rawMessage));
    } catch {
      this.send(ws, { type: "error", error: "Message must be valid JSON." });
      return;
    }

    const attachment = ws.deserializeAttachment() || {};
    try {
      if (!attachment.authenticated) {
        if (message.type !== "auth" || !message.token) {
          this.send(ws, { type: "error", error: "Authenticate before joining." });
          ws.close(1008, "Authentication required");
          return;
        }

        const user = await verifyFirebaseToken(message.token);
        const name = String(message.name || user.name || "Player").trim().slice(0, 32);
        ws.serializeAttachment({
          authenticated: true,
          uid: user.uid,
          name: name || "Player",
        });
        this.send(ws, { type: "authenticated", uid: user.uid });
        return;
      }

      switch (message.type) {
        case "join":
          await this.join(ws, attachment);
          break;
        case "ready":
          await this.setReady(ws, attachment, !!message.ready);
          break;
        case "player:state":
          await this.updatePlayerState(ws, attachment, message.state);
          break;
        case "chat:send":
          await this.sendChat(ws, attachment, message.message);
          break;
        case "room:state":
          this.send(ws, { type: "room:state", state: await this.snapshot() });
          break;
        case "leave":
          await this.leave(attachment.uid);
          ws.close(1000, "Player left");
          break;
        default:
          this.send(ws, { type: "error", error: "Unknown message type." });
      }
    } catch (error) {
      this.send(ws, { type: "error", error: error.message || "Request failed." });
    }
  }

  async join(ws, user) {
    const existing = this.ctx.storage.sql
      .exec("SELECT uid FROM room_players WHERE uid = ?", user.uid)
      .toArray();

    const count = this.ctx.storage.sql
      .exec("SELECT COUNT(*) AS count FROM room_players")
      .one().count;

    if (!existing.length && count >= 8) {
      this.send(ws, { type: "error", error: "This room is full." });
      return;
    }

    this.ctx.storage.sql.exec(
      `INSERT INTO room_players (uid, name, joined_at, ready, state)
       VALUES (?, ?, ?, 0, '{}')
       ON CONFLICT(uid) DO UPDATE SET name = excluded.name`,
      user.uid,
      user.name,
      Date.now(),
    );

    ws.serializeAttachment({ ...user, authenticated: true, joined: true });
    this.broadcast({ type: "player:joined", player: { uid: user.uid, name: user.name } });
    this.send(ws, { type: "room:state", state: await this.snapshot() });
  }

  async setReady(ws, user, ready) {
    this.requireJoined(ws);
    this.ctx.storage.sql.exec(
      "UPDATE room_players SET ready = ? WHERE uid = ?",
      ready ? 1 : 0,
      user.uid,
    );
    this.broadcast({ type: "player:ready", uid: user.uid, ready });
  }

  async updatePlayerState(ws, user, state) {
    this.requireJoined(ws);
    const safeState = state && typeof state === "object" ? state : {};
    const serialized = JSON.stringify(safeState);
    if (serialized.length > 4000) {
      throw new Error("Player state is too large (maximum 4 KB).");
    }
    this.ctx.storage.sql.exec(
      "UPDATE room_players SET state = ? WHERE uid = ?",
      serialized,
      user.uid,
    );
    this.broadcast({ type: "player:state", uid: user.uid, state: safeState }, ws);
  }

  async sendChat(ws, user, value) {
    this.requireJoined(ws);
    const message = String(value || "").trim().slice(0, 180);
    if (!message) return;

    const now = Date.now();
    const previous = this.ctx.storage.sql
      .exec("SELECT created_at FROM room_chat WHERE uid = ? ORDER BY id DESC LIMIT 1", user.uid)
      .toArray()[0];

    if (previous && now - previous.created_at < 1000) {
      throw new Error("Please wait before sending another message.");
    }

    const result = this.ctx.storage.sql.exec(
      "INSERT INTO room_chat (uid, name, message, created_at) VALUES (?, ?, ?, ?)",
      user.uid,
      user.name,
      message,
      now,
    );
    const item = {
      id: Number(result.lastRowId),
      uid: user.uid,
      name: user.name,
      message,
      createdAt: now,
    };
    this.broadcast({ type: "chat:message", item });
  }

  async leave(uid) {
    if (!uid) return;
    this.ctx.storage.sql.exec("DELETE FROM room_players WHERE uid = ?", uid);
    this.broadcast({ type: "player:left", uid });
  }

  async webSocketClose(ws) {
    const user = ws.deserializeAttachment();
    if (user?.joined) await this.leave(user.uid);
    try { ws.close(); } catch {}
  }

  async webSocketError(ws) {
    const user = ws.deserializeAttachment();
    if (user?.joined) await this.leave(user.uid);
  }

  requireJoined(ws) {
    const user = ws.deserializeAttachment();
    if (!user?.authenticated || !user?.joined) {
      throw new Error("Join the room before sending game updates.");
    }
  }

  async snapshot() {
    const players = this.ctx.storage.sql.exec(
      "SELECT uid, name, joined_at, ready, state FROM room_players ORDER BY joined_at"
    ).toArray().map((row) => ({
      uid: row.uid,
      name: row.name,
      joinedAt: row.joined_at,
      ready: !!row.ready,
      state: JSON.parse(row.state || "{}"),
    }));

    const chat = this.ctx.storage.sql.exec(
      "SELECT id, uid, name, message, created_at FROM room_chat ORDER BY id DESC LIMIT 30"
    ).toArray().reverse().map((row) => ({
      id: row.id,
      uid: row.uid,
      name: row.name,
      message: row.message,
      createdAt: row.created_at,
    }));

    return { players, chat };
  }

  send(ws, payload) {
    try { ws.send(JSON.stringify(payload)); } catch {}
  }

  broadcast(payload, except = null) {
    const encoded = JSON.stringify(payload);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === except) continue;
      try { socket.send(encoded); } catch {}
    }
  }
}

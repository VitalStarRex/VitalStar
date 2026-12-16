/*
 * VitalStar Games — Cloudflare Durable Objects client
 *
 * Keeps Firebase Authentication as the identity provider. Pass the current
 * Firebase Auth user; this client obtains an ID token and authenticates the
 * WebSocket with the Cloudflare Worker.
 *
 * This is the new multiplayer transport SDK. Game pages should be migrated
 * to it one at a time; do not remove their Firebase Realtime Database code
 * until that game's room, lobby, chat and disconnect flows have been ported
 * and tested.
 */
(function (global) {
  "use strict";

  class VitalStarRealtimeConnection {
    constructor(options) {
      this.options = options;
      this.socket = null;
      this.listeners = new Map();
      this.connected = false;
      this.joined = false;
      this.closed = false;
      this.pendingReady = null;
    }

    on(type, callback) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(callback);
      return () => this.off(type, callback);
    }

    off(type, callback) {
      this.listeners.get(type)?.delete(callback);
    }

    emit(type, payload) {
      for (const callback of this.listeners.get(type) || []) {
        try { callback(payload); } catch (error) { console.error(error); }
      }
    }

    async connect() {
      const { endpoint, game, room, user, name } = this.options;
      if (!endpoint || !game || !room || !user?.getIdToken) {
        throw new Error("Cloudflare endpoint, game, room and Firebase user are required.");
      }

      const token = await user.getIdToken();
      const url = new URL("/ws", endpoint);
      url.searchParams.set("game", game);
      url.searchParams.set("room", room);

      return new Promise((resolve, reject) => {
        let settled = false;
        const socket = new WebSocket(url.toString());
        this.socket = socket;

        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            socket.close();
            reject(new Error("Cloudflare connection timed out."));
          }
        }, 12000);

        socket.addEventListener("open", () => {
          this.connected = true;
          this.emit("connected");
          socket.send(JSON.stringify({ type: "auth", token, name: name || user.displayName || "Player" }));
        });

        socket.addEventListener("message", (event) => {
          let message;
          try { message = JSON.parse(event.data); }
          catch { return this.emit("error", new Error("Invalid server message.")); }

          this.emit(message.type, message);

          if (message.type === "authenticated") {
            socket.send(JSON.stringify({ type: "join" }));
          } else if (message.type === "room:state" && !this.joined) {
            this.joined = true;
            clearTimeout(timeout);
            settled = true;
            resolve(this);
          } else if (message.type === "error" && !settled) {
            clearTimeout(timeout);
            settled = true;
            reject(new Error(message.error || "Cloudflare connection failed."));
          }
        });

        socket.addEventListener("error", () => {
          this.emit("error", new Error("Cloudflare WebSocket connection failed."));
          if (!settled) {
            clearTimeout(timeout);
            settled = true;
            reject(new Error("Cloudflare WebSocket connection failed."));
          }
        });

        socket.addEventListener("close", (event) => {
          this.connected = false;
          this.joined = false;
          this.emit("disconnected", { code: event.code, reason: event.reason });
          if (!settled) {
            clearTimeout(timeout);
            settled = true;
            reject(new Error("Cloudflare connection closed before joining."));
          }
        });
      });
    }

    send(type, payload = {}) {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
        throw new Error("Not connected to the game room.");
      }
      if (!["ready", "player:state", "chat:send", "room:state", "leave"].includes(type)) {
        throw new Error("Unsupported realtime message type.");
      }
      this.socket.send(JSON.stringify({ type, ...payload }));
    }

    setReady(ready) {
      this.send("ready", { ready: !!ready });
    }

    publishPlayerState(state) {
      this.send("player:state", { state });
    }

    sendChat(message) {
      this.send("chat:send", { message: String(message || "").slice(0, 180) });
    }

    requestRoomState() {
      this.send("room:state");
    }

    leave() {
      if (this.socket?.readyState === WebSocket.OPEN) {
        try { this.send("leave"); } catch {}
      }
      this.close();
    }

    close() {
      this.closed = true;
      if (this.socket && this.socket.readyState < WebSocket.CLOSING) {
        this.socket.close(1000, "Client closed");
      }
    }
  }

  global.VitalStarRealtime = {
    connect(options) {
      return new VitalStarRealtimeConnection(options);
    },
  };
})(window);

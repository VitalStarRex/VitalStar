/* Mech Warrior database client (RTDB-style API). Lobby paths go to the lobby object,
   mechRooms/CODE/... goes to that room's own object over its own WebSocket. */
(function (g) {
  'use strict';
  const TS = { '.sv': 'timestamp' }, TMO = 15000, REFRESH = 15 * 60 * 1000;
  const ents = (v, q) => { let a = Object.entries(v); const k = q && q.orderByChild;
    a.sort((x, y) => { if (!k) return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; const p = x[1]?.[k], r = y[1]?.[k]; return p === r ? (x[0] < y[0] ? -1 : 1) : p == null ? -1 : r == null ? 1 : p < r ? -1 : 1; });
    if (q && q.limitToLast) a = a.slice(-q.limitToLast); if (q && q.limitToFirst) a = a.slice(0, q.limitToFirst); return a; };
  class Snap {
    constructor(d, ref) { this._d = d?.value ?? null; this.key = d?.key ?? ref.key; this.ref = ref; }
    val() { return this._d; } exists() { return this._d != null; }
    child(p) { const ks = String(p).split('/').filter(Boolean); return new Snap({ value: ks.reduce((a, k) => a && typeof a === 'object' ? a[k] : null, this._d), key: ks.at(-1) }, this.ref.child(p)); }
    forEach(fn) { if (!this._d || typeof this._d !== 'object') return false; for (const [k, v] of ents(this._d, this.ref.query)) if (fn(new Snap({ value: v, key: k }, this.ref.child(k))) === true) return true; return false; }
  }
  let seq = 0;
  class Ref {
    constructor(db, path = '', query = null) { this.db = db; this.path = path.replace(/^\/+|\/+$/g, ''); this.query = query; this.key = this.path ? this.path.split('/').pop() : null; }
    child(p) { return new Ref(this.db, [this.path, String(p).replace(/^\/+|\/+$/g, '')].filter(Boolean).join('/')); }
    orderByChild(k) { return new Ref(this.db, this.path, { ...(this.query || {}), orderByChild: String(k) }); }
    orderByKey() { return new Ref(this.db, this.path, { ...(this.query || {}), orderByKey: true }); }
    limitToLast(n) { return new Ref(this.db, this.path, { ...(this.query || {}), limitToLast: Math.max(1, n | 0) }); }
    limitToFirst(n) { return new Ref(this.db, this.path, { ...(this.query || {}), limitToFirst: Math.max(1, n | 0) }); }
    async get() { return new Snap({ value: await this.db.op('get', this.path, undefined, this.query), key: this.key }, this); }
    once() { return this.get(); }
    set(v) { return this.db.op('set', this.path, v); }
    update(v) { return this.db.op('update', this.path, v); }
    remove() { return this.db.op('remove', this.path); }
    push(v) {
      const key = '-' + (Date.now() + this.db.offset).toString(36).padStart(9, '0') + ((seq++) % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 8), r = this.child(key);
      if (v !== undefined) { const p = r.set(v); p.catch(() => {}); r.then = (a, b) => p.then(a, b); r.catch = b => p.catch(b); r.finally = f => p.finally(f); }
      return r;
    }
    transaction(fn) { return this.db.transaction(this.path, fn); }
    onDisconnect() { return { remove: () => this.db.control('disconnect:add', this.path), cancel: () => this.db.control('disconnect:cancel', this.path) }; }
    on(ev, cb, err) { return this.db.subscribe(this, ev, cb, err); }
    off(ev, cb) { this.db.unsubscribe(this, ev, cb); }
  }
  /* one WebSocket to one Durable Object (the lobby, or one room) */
  class Conn {
    constructor(db, room) { this.db = db; this.room = room; this.ws = null; this.ready = false; this.connecting = null; this.pending = new Map(); this.subs = new Map(); this.disc = new Set(); this.retryMs = 1000; this.retryT = null; this.locked = ''; this.lockedAt = 0; this.rt = null; this.used = Date.now(); this.dead = false; }
    ok() { return !!(this.ws && this.ws.readyState === 1 && this.ready); }
    unlock() { if (!this.locked) return; this.locked = ''; this.retryMs = 1000; this.scheduleRetry(); }
    close() { this.dead = true; clearTimeout(this.retryT); clearInterval(this.rt); try { this.ws && this.ws.close(); } catch {} for (const [id, p] of this.pending) { clearTimeout(p.t); p.reject(new Error('Connection closed.')); this.pending.delete(id); } }
    scheduleRetry() { if (this.retryT || this.locked || this.dead || !this.subs.size) return; const d = this.retryMs; this.retryMs = Math.min(15000, d * 2); this.retryT = setTimeout(() => { this.retryT = null; this.connect().catch(() => this.scheduleRetry()); }, d); }
    sendSub(s) { if (!this.ok()) return; s.sent = true; this.ws.send(JSON.stringify({ type: 'subscribe', sid: s.sid, path: s.rel, event: s.event, query: s.query || undefined })); }
    async connect() {
      if (this.ok()) return; if (this.locked) throw new Error('Access refused (' + this.locked + ').'); if (this.connecting) return this.connecting;
      this.connecting = new Promise(async (resolve, reject) => {
        try {
          const user = await this.db.waitUser(), token = await user.getIdToken();
          const u = new URL('/db', this.db.endpoint); u.searchParams.set('game', 'mech-warrior'); if (this.room) u.searchParams.set('room', this.room);
          const ws = new WebSocket(u); this.ws = ws; let done = false;
          const fail = e => { if (!done) { done = true; clearTimeout(timer); this.connecting = null; reject(e); } };
          const timer = setTimeout(() => { fail(new Error('timed out waiting for the Worker')); try { ws.close(); } catch {} }, 12000);
          ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }));
          ws.onmessage = ev => {
            let m; try { m = JSON.parse(ev.data); } catch { return; }
            if (m.type === 'ready') {
              this.ready = true; this.retryMs = 1000; this.db.offset = (m.serverTime || Date.now()) - Date.now();
              if (!done) { done = true; clearTimeout(timer); resolve(); } this.connecting = null;
              for (const s of this.subs.values()) this.sendSub(s);
              for (const p of this.disc) this.send({ type: 'disconnect:add', path: p }).catch(() => {});
              clearInterval(this.rt); this.rt = setInterval(async () => { try { const x = this.db.auth.currentUser; if (x && this.ok()) this.ws.send(JSON.stringify({ type: 'refresh', token: await x.getIdToken(true), id: 'r' })); } catch {} }, REFRESH);
              this.db.notifyInfo(); return;
            }
            if (m.type === 'error' && !m.id) {
              if (m.code === 'login' || m.code === 'subscription') { this.locked = m.code; this.lockedAt = Date.now(); this.db.lockEvent(m.code, m.error); }
              if (done && m.sid) { const s = this.subs.get(m.sid); if (s && s.err) try { s.err(new Error(m.error)); } catch {} return; }
              if (!done) { const er = new Error(m.error || 'Worker rejected the connection'); er.code = m.code; fail(er); try { ws.close(); } catch {} } return;
            }
            if (m.type === 'result' || (m.type === 'error' && m.id)) { const p = this.pending.get(m.id); if (p) { this.pending.delete(m.id); clearTimeout(p.t); if (m.type === 'error') { const er = new Error(m.error); er.code = m.code; if (m.code === 'subscription') this.db.lockEvent('subscription', m.error); p.reject(er); } else p.resolve(m.result); } return; }
            if (m.type === 'event') { const s = this.subs.get(m.sid); if (s) try { s.cb(new Snap(m.snapshot, s.ref)); } catch (e) { console.error(e); } }
          };
          ws.onerror = () => fail(new Error('socket could not open'));
          ws.onclose = () => {
            if (this.ws === ws) { this.ready = false; this.ws = null; clearInterval(this.rt); for (const [id, p] of this.pending) { clearTimeout(p.t); p.reject(new Error('Connection closed.')); this.pending.delete(id); } for (const s of this.subs.values()) s.sent = false; this.db.notifyInfo(); }
            fail(new Error('socket closed')); this.scheduleRetry();
          };
        } catch (e) { this.connecting = null; reject(e); }
      });
      return this.connecting;
    }
    async send(payload) {
      this.used = Date.now(); await this.connect();
      return new Promise((resolve, reject) => {
        const id = String(++this.db.next), t = setTimeout(() => { if (this.pending.delete(id)) reject(new Error('The server did not answer in time.')); }, TMO);
        this.pending.set(id, { resolve, reject, t });
        try { this.ws.send(JSON.stringify({ ...payload, id })); } catch (e) { clearTimeout(t); this.pending.delete(id); reject(e); }
      });
    }
    sub(ref, rel, event, cb, err) {
      const sid = String(++this.db.next), s = { ref, rel, event, cb, err, sid, sent: false, query: ref.query }; this.subs.set(sid, s); this.used = Date.now();
      this.connect().then(() => { if (this.subs.get(sid) === s && !s.sent) this.sendSub(s); }).catch(() => this.scheduleRetry());
    }
  }
  class Database {
    constructor({ endpoint, auth }) {
      this.endpoint = String(endpoint); this.auth = auth; this.offset = 0; this.next = 0; this.info = [];
      this.lobby = new Conn(this, ''); this.rooms = new Map();
      setInterval(() => { const n = Date.now(); for (const [k, c] of this.rooms) if (!c.subs.size && !c.pending.size && n - c.used > 8000) { c.close(); this.rooms.delete(k); } }, 4000);
      let last; if (auth && auth.onAuthStateChanged) auth.onAuthStateChanged(u => { const id = u ? u.uid : null; if (last !== undefined && id && id !== last) this.all().forEach(c => c.unlock()); last = id || last; });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.all().forEach(c => c.locked && Date.now() - c.lockedAt > 30000 && c.unlock()); });
    }
    lockEvent(code, message) { try { window.dispatchEvent(new CustomEvent('vs-locked', { detail: { code, message } })); } catch {} }
    all() { return [this.lobby, ...this.rooms.values()]; }
    get connected() { return this.lobby.ok(); }
    ref(p = '') { return new Ref(this, String(p)); }
    waitUser() {
      const a = this.auth; if (!a) return Promise.reject(new Error('Auth is not available.')); if (a.currentUser) return Promise.resolve(a.currentUser);
      return new Promise((res, rej) => { let off = null; const t = setTimeout(() => { try { off && off(); } catch {} rej(new Error('Sign-in did not finish in 20 s')); }, 20000); off = a.onAuthStateChanged(u => { if (u) { clearTimeout(t); try { off && off(); } catch {} res(u); } }); });
    }
    route(path) {
      const m = /^mechRooms\/([A-Z0-9]{6})(?:\/(.*))?$/.exec(path); if (!m) return { c: this.lobby, rel: path };
      let c = this.rooms.get(m[1]); if (!c) { c = new Conn(this, m[1]); this.rooms.set(m[1], c); } return { c, rel: m[2] || '' };
    }
    notifyInfo() { for (const s of this.info) { const v = s.ref.path.endsWith('connected') ? this.connected : this.offset; try { s.cb(new Snap({ value: v, key: s.ref.key }, s.ref)); } catch {} } }
    async op(action, path, value, query) {
      if (path === '.info/connected') return this.connected; if (path === '.info/serverTimeOffset') return this.offset;
      const { c, rel } = this.route(path); return c.send({ type: 'op', action, path: rel, value, query: query || undefined });
    }
    async transaction(path, fn) {
      const { c, rel } = this.route(path);
      for (let i = 0; i < 8; i++) {
        const cur = await c.send({ type: 'op', action: 'get', path: rel }), copy = cur && typeof cur === 'object' ? JSON.parse(JSON.stringify(cur)) : cur, next = fn(copy);
        if (next === undefined) return { committed: false, snapshot: new Snap({ value: cur }, this.ref(path)) };
        const r = await c.send({ type: 'op', action: 'cas', path: rel, expected: cur, value: next });
        if (r.committed) return { committed: true, snapshot: new Snap({ value: r.current }, this.ref(path)) };
      }
      throw new Error('Transaction conflicted repeatedly; try again.');
    }
    async control(type, path) { const { c, rel } = this.route(path), r = await c.send({ type, path: rel }); if (type === 'disconnect:add') c.disc.add(rel); else c.disc.delete(rel); return r; }
    subscribe(ref, event, cb, err) {
      if (ref.path.startsWith('.info/')) { this.info.push({ ref, cb }); this.notifyInfo(); return cb; }
      const { c, rel } = this.route(ref.path); c.sub(ref, rel, event, cb, err); return cb;
    }
    unsubscribe(ref, event, cb) {
      this.info = this.info.filter(s => !(s.ref.path === ref.path && (!cb || s.cb === cb)));
      for (const c of this.all()) for (const [sid, s] of c.subs) if (s.ref.path === ref.path && (!event || s.event === event) && (!cb || s.cb === cb)) { c.subs.delete(sid); c.used = Date.now(); if (c.ok()) c.ws.send(JSON.stringify({ type: 'unsubscribe', sid })); }
    }
  }
  g.MechDatabase = { create: o => new Database(o), ServerValue: { TIMESTAMP: TS } };
})(window);

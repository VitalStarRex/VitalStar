/* VitalStar Star Tank: Firebase Realtime Database-compatible client backed by
   an authenticated Cloudflare Durable Object WebSocket. (v9)
   v8: queries are sent on get(), request timeouts, disconnect cleanup re-registered after a reconnect,
       token refresh, createRoom()/join() server operations, "vs-locked" event when access is refused. */
(function (global) {
  'use strict';
  const TIMESTAMP = { '.sv': 'timestamp' };
  const REQ_TIMEOUT = 15000, TOKEN_REFRESH_MS = 15 * 60 * 1000;
  const LOCK_CODES = { subscription: 1, login: 1 };
  function entriesOf(value, query) {
    let entries = Object.entries(value);
    if (query && query.orderByChild) {
      const k = query.orderByChild;
      entries.sort((a, b) => { const x = a[1]?.[k], y = b[1]?.[k]; return x === y ? a[0].localeCompare(b[0]) : x == null ? -1 : y == null ? 1 : x < y ? -1 : 1; });
    } else entries.sort((a, b) => a[0].localeCompare(b[0]));
    if (query && query.limitToLast) entries = entries.slice(-query.limitToLast);
    if (query && query.limitToFirst) entries = entries.slice(0, query.limitToFirst);
    return entries;
  }
  class Snap {
    constructor(data, ref) { this._data = data?.value ?? null; this.key = data?.key ?? ref.key; this.ref = ref; }
    val() { return this._data; }
    exists() { return this._data !== null && this._data !== undefined; }
    child(path) { const v = this._data; const x = String(path).split('/').filter(Boolean).reduce((a, k) => a && typeof a === 'object' ? a[k] : null, v); return new Snap({ value: x, key: String(path).split('/').filter(Boolean).pop() }, this.ref.child(path)); }
    forEach(fn) {
      if (!this._data || typeof this._data !== 'object') return false;
      for (const [k, v] of entriesOf(this._data, this.ref.query)) { if (fn(new Snap({ value: v, key: k }, this.ref.child(k))) === true) return true; }
      return false;
    }
    get priority() { return null; }
  }
  class Ref {
    constructor(db, path = '', query = null) { this.db = db; this.path = path.replace(/^\/+|\/+$/g, ''); this.query = query; this.key = this.path ? this.path.split('/').pop() : null; }
    child(p) { return new Ref(this.db, [this.path, String(p).replace(/^\/+|\/+$/g, '')].filter(Boolean).join('/')); }
    get parent() { const a = this.path.split('/'); a.pop(); return new Ref(this.db, a.join('/')); }
    get root() { return new Ref(this.db, ''); }
    toString() { return `cloudflare://${this.path}`; }
    orderByChild(key) { return new Ref(this.db, this.path, { ...(this.query || {}), orderByChild: String(key) }); }
    orderByKey() { return new Ref(this.db, this.path, { ...(this.query || {}), orderByKey: true }); }
    limitToLast(n) { return new Ref(this.db, this.path, { ...(this.query || {}), limitToLast: Math.max(1, n | 0) }); }
    limitToFirst(n) { return new Ref(this.db, this.path, { ...(this.query || {}), limitToFirst: Math.max(1, n | 0) }); }
    async get() { const v = await this.db.op('get', this.path, undefined, this.query); return new Snap({ value: this.applyQuery(v), key: this.key }, this); }
    once(event = 'value') { if (event !== 'value') return Promise.reject(new Error('Only once(value) is supported.')); return this.get(); }
    set(value) { return this.db.op('set', this.path, value); }
    update(value) { return this.db.op('update', this.path, value); }
    remove() { return this.db.op('remove', this.path); }
    push(value) {
      const key = '-' + (Date.now() + this.db.offset).toString(36) + Math.random().toString(36).slice(2, 10), r = this.child(key);
      if (value !== undefined) { const p = r.set(value); p.catch(() => {}); r.then = (a, b) => p.then(a, b); r.catch = b => p.catch(b); }
      return r;
    }
    transaction(updateFn) { return this.db.transaction(this.path, updateFn); }
    onDisconnect() { return { remove: () => this.db.control('disconnect:add', this.path), cancel: () => this.db.control('disconnect:cancel', this.path) }; }
    on(event, callback, errorCallback) { return this.db.subscribe(this, event, callback, errorCallback); }
    off(event, callback) { this.db.unsubscribe(this, event, callback); }
    applyQuery(value) { if (!value || typeof value !== 'object' || !this.query) return value; return Object.fromEntries(entriesOf(value, this.query)); }
  }
  const isInfo = s => s.ref.path.startsWith('.info/');
  class Database {
    constructor({ endpoint, auth, debug }) {
      endpoint = String(endpoint); this.debug = !!debug; this.lockedAt = 0;
      this.endpoint = endpoint; this.auth = auth; this.ws = null; this.connecting = null; this.pending = new Map(); this.subs = new Map(); this.next = 0;
      this.connected = false; this.offset = 0; this.retryT = null; this.retryMs = 1000; this.locked = ''; this.disc = new Set(); this.refreshT = null;
      this.ref('.info/connected').on('value', s => { this.connected = !!s.val(); });
      this.ref('.info/serverTimeOffset').on('value', s => { this.offset = +s.val() || 0; });
if (this.debug) {
        this.status('file loaded; auth=' + (auth ? 'yes' : 'MISSING'));
        window.addEventListener('error', e => this.status('JS error: ' + e.message));
        window.addEventListener('unhandledrejection', e => this.status('Promise error: ' + (e.reason && e.reason.message || e.reason)));
        setTimeout(() => this.probe(), 300);
      }
      /* a refused account can be fixed: signing in as someone else, or coming back to the tab later, tries again */
      let lastUid;
      if (auth && auth.onAuthStateChanged) auth.onAuthStateChanged(u => { const id = u ? u.uid : null; if (lastUid !== undefined && id && id !== lastUid) this.unlock(); lastUid = id || lastUid; });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.locked && Date.now() - this.lockedAt > 30000) this.unlock(); });
    }
    ref(path = '') { return new Ref(this, String(path)); }
    status(t) { if (this.debug) console.log('[cf-db]', t); }
    probe() { this.status('Checking Worker /health ...'); fetch(new URL('/health', this.endpoint)).then(r => r.text().then(t => this.status('Worker /health: HTTP ' + r.status + ' ' + t.slice(0, 80)))).catch(e => this.status('Worker /health FAILED: ' + (e && e.message || e) + ' (network blocked or wrong URL)')); }
    waitUser() {
      const a = this.auth;
      if (!a) return Promise.reject(new Error('Auth is not available.'));
      if (a.currentUser) return Promise.resolve(a.currentUser);
      return new Promise((resolve, reject) => {
        let off = null;
        const t = setTimeout(() => { try { off && off(); } catch {} reject(new Error('Firebase sign-in did not finish in 20 s')); }, 20000);
        off = a.onAuthStateChanged(u => { if (u) { clearTimeout(t); try { off && off(); } catch {} resolve(u); } });
      });
    }
    /* the Worker refused this account (login / subscription): tell the page and stop retrying */
    refuse(code, message) {
      if (!LOCK_CODES[code]) return false;
      this.locked = code; this.lockedAt = Date.now();
      try { window.dispatchEvent(new CustomEvent('vs-locked', { detail: { code, message } })); } catch {}
      return true;
    }
    unlock() { if (!this.locked) return; this.locked = ''; this.retryMs = 1000; this.scheduleRetry(); }
    hasLiveSubs() { for (const s of this.subs.values()) if (!isInfo(s)) return true; return false; }
    scheduleRetry() {
      if (this.retryT || this.locked || !this.hasLiveSubs()) return;
      const d = this.retryMs; this.retryMs = Math.min(15000, this.retryMs * 2);
      this.retryT = setTimeout(() => { this.retryT = null; this.connect().catch(() => this.scheduleRetry()); }, d);
    }
    sendSub(s) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      s.sent = true;
      this.ws.send(JSON.stringify({ type: 'subscribe', sid: s.sid, path: s.ref.path, event: s.event, query: s.ref.query }));
    }
    startRefresh() {
      clearInterval(this.refreshT);
      this.refreshT = setInterval(async () => {
        try { const u = this.auth && this.auth.currentUser; if (!u || !this.ws || this.ws.readyState !== WebSocket.OPEN) return; const token = await u.getIdToken(true); this.ws.send(JSON.stringify({ type: 'refresh', token })); } catch {}
      }, TOKEN_REFRESH_MS);
    }
    async connect() {
      if (this.ws?.readyState === WebSocket.OPEN) return;
      if (this.locked) throw new Error('Access refused (' + this.locked + ').');
      if (this.connecting) return this.connecting;
      this.connecting = new Promise(async (resolve, reject) => {
        try {
          this.status('Connecting: waiting for sign-in');
          const user = await this.waitUser();
          this.status('Connecting: getting token');
          const token = await user.getIdToken();
          const u = new URL('/db', this.endpoint); u.searchParams.set('game', 'star-tank');
          this.status('Connecting: opening socket');
          const ws = new WebSocket(u); this.ws = ws; let done = false;
          const fail = err => { if (!done) { done = true; clearTimeout(timer); this.status('Cloudflare error: ' + err.message); reject(err); } };
          const timer = setTimeout(() => { fail(new Error('timed out waiting for the Worker')); try { ws.close(); } catch {} }, 12000);
          ws.onopen = () => { this.status('Connecting: authenticating'); ws.send(JSON.stringify({ type: 'auth', token, name: user.displayName || 'Player' })); };
          ws.onmessage = e => {
            let m; try { m = JSON.parse(e.data); } catch { return; }
            if (m.type === 'ready') {
              this.connected = true; this.retryMs = 1000; this.offset = (m.serverTime || Date.now()) - Date.now();
              if (!done) { done = true; clearTimeout(timer); resolve(); }
              for (const s of this.subs.values()) if (!isInfo(s)) this.sendSub(s);
              /* disconnect cleanup is per connection: register it again on the new one */
              for (const p of this.disc) this.send({ type: 'disconnect:add', path: p }).catch(() => {});
              this.startRefresh(); this.notifyInfo(); return;
            }
            if (m.type === 'error' && !m.id) {
              if (!this.refuse(m.code, m.error) && !done) { /* other errors before ready fall through to fail() */ }
              if (done && m.sid) { const sb = this.subs.get(m.sid); if (sb && sb.errorCallback) { try { sb.errorCallback(new Error(m.error)); } catch {} } return; } /* a refused subscription reaches its error callback */
              if (!done) { const er = new Error(m.error || 'Worker rejected the connection'); er.code = m.code; fail(er); try { ws.close(); } catch {} }
              return;
            }
            if (m.type === 'result' || (m.type === 'error' && m.id)) {
              const p = this.pending.get(m.id);
              if (p) { this.pending.delete(m.id); clearTimeout(p.t); if (m.type === 'error') { this.refuse(m.code, m.error); const er = new Error(m.error); er.code = m.code; p.reject(er); } else p.resolve(m.result); }
              return;
            }
            if (m.type === 'event') { const s = this.subs.get(m.sid); if (s) { const snap = new Snap(m.snapshot, s.ref); try { s.callback(snap); } catch (err) { console.error(err); } } }
          };
          ws.onerror = () => fail(new Error('socket could not open (blocked, offline or wrong URL)'));
          ws.onclose = ev => {
            if (this.ws === ws) {
              this.connected = false; this.ws = null; this.connecting = null; clearInterval(this.refreshT); this.notifyInfo();
              for (const [id, p] of this.pending) { clearTimeout(p.t); p.reject(new Error('Cloudflare connection closed.')); this.pending.delete(id); }
              for (const s of this.subs.values()) s.sent = false;
            }
            fail(new Error('socket closed (code ' + (ev && ev.code) + ')'));
            if (this.ws === null) this.scheduleRetry();
          };
        } catch (e) { this.connecting = null; this.status('Cloudflare error: ' + (e && e.message || e)); reject(e); }
      });
      return this.connecting;
    }
    notifyInfo() { for (const s of this.subs.values()) if (s.ref.path === '.info/connected' || s.ref.path === '.info/serverTimeOffset') { try { s.callback(new Snap({ value: s.ref.path.endsWith('connected') ? this.connected : this.offset, key: s.ref.key }, s.ref)); } catch {} } }
    async send(payload) {
      await this.connect();
      return new Promise((resolve, reject) => {
        const id = String(++this.next);
        const t = setTimeout(() => { if (this.pending.delete(id)) reject(new Error('The server did not answer in time.')); }, REQ_TIMEOUT);
        this.pending.set(id, { resolve, reject, t });
        try { this.ws.send(JSON.stringify({ ...payload, id })); } catch (e) { clearTimeout(t); this.pending.delete(id); reject(e); }
      });
    }
    async op(action, path, value, query) { if (path === '.info/connected') return this.connected; if (path === '.info/serverTimeOffset') return this.offset; return this.send({ type: 'op', action, path, value, query: query || undefined }); }
    async transaction(path, fn) { for (let i = 0; i < 8; i++) { const current = await this.op('get', path); const copy = (current && typeof current === 'object') ? JSON.parse(JSON.stringify(current)) : current; const next = fn(copy); if (next === undefined) return { committed: false, snapshot: new Snap({ value: current }, this.ref(path)) }; const r = await this.send({ type: 'op', action: 'cas', path, expected: current, value: next }); if (r.committed) return { committed: true, snapshot: new Snap({ value: r.current }, this.ref(path)) }; } throw new Error('Transaction conflicted repeatedly; try again.'); }
    async control(type, path) { const r = await this.send({ type, path }); if (type === 'disconnect:add') this.disc.add(path); else if (type === 'disconnect:cancel') this.disc.delete(path); return r; }
    /* server operations: the Worker checks password, player cap and slot, and builds the records itself */
    async createRoom(code, room, pw) { let token = null; try { token = await (await this.waitUser()).getIdToken(); } catch {} /* the Worker checks the chosen tank against your unlocked tanks */
      return this.send({ type: 'op', action: 'createRoom', path: 'nxTankRooms/' + code, value: { room, pw: pw || null, token } }); }
    /* start / go / reset / abort: small server-side room actions (no whole-room transactions) */
    roomOp(action, code) { return this.send({ type: 'op', action, path: 'nxTankRooms/' + code }); }
    join(code, player, pw) { return this.send({ type: 'op', action: 'join', path: 'nxTankRooms/' + code, value: { player, pw: pw || null } }); }
    subscribe(ref, event, callback, errorCallback) {
      if (ref.path.startsWith('.info/')) { const sid = 'info' + (++this.next); this.subs.set(sid, { ref, event, callback, sid }); this.notifyInfo(); return callback; }
      const sid = String(++this.next), sub = { ref, event, callback, errorCallback, sid, sent: false };
      this.subs.set(sid, sub);
      this.connect().then(() => { if (this.subs.get(sid) === sub && !sub.sent) this.sendSub(sub); }).catch(() => this.scheduleRetry());
      return callback;
    }
    unsubscribe(ref, event, callback) { for (const [sid, s] of this.subs) { if (s.ref.path === ref.path && (!event || s.event === event) && (!callback || s.callback === callback)) { this.subs.delete(sid); if (this.ws?.readyState === WebSocket.OPEN && !isInfo(s)) this.ws.send(JSON.stringify({ type: 'unsubscribe', sid })); } } }
  }
  global.VitalStarDatabase = { create(options) { return new Database(options); }, ServerValue: { TIMESTAMP } };
})(window);

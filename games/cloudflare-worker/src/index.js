import { DurableObject } from "cloudflare:workers";

const FIREBASE_PROJECT_ID = "vitalstargames";
const FIREBASE_ISSUER = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
let jwksCache = null, jwksExpiresAt = 0;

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
  if (!r.ok) throw new Error("Could not load Firebase signing keys.");
  jwksCache = (await r.json()).keys || []; jwksExpiresAt = Date.now() + 3000000; return jwksCache;
}
async function verifyToken(token) {
  if (typeof token !== "string" || token.length > 10000) throw new Error("A Firebase ID token is required.");
  const p = token.split("."); if (p.length !== 3) throw new Error("Invalid Firebase ID token.");
  const h = decodePart(p[0]), c = decodePart(p[1]), now = Math.floor(Date.now() / 1000);
  if (h.alg !== "RS256" || !h.kid || c.aud !== FIREBASE_PROJECT_ID || c.iss !== FIREBASE_ISSUER ||
      typeof c.sub !== "string" || !c.sub || c.sub.length > 128 || !Number.isFinite(c.exp) || c.exp <= now ||
      !Number.isFinite(c.iat) || c.iat > now + 60) throw new Error("Firebase token is expired or invalid.");
  const key = (await firebaseKeys()).find(k => k.kid === h.kid); if (!key) throw new Error("Unknown Firebase signing key.");
  const pub = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, decode64(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`))) throw new Error("Firebase token signature is invalid.");
  return { uid: c.sub, name: String(c.name || "Player").slice(0, 32) };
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
    const game = (url.searchParams.get("game") || "").toLowerCase();
    if (game !== "star-tank") return response({ error: "Unknown game." }, 400);
    const id = env.GAME_DATABASE.idFromName(`vitalstar:${game}:database`);
    return env.GAME_DATABASE.get(id).fetch(request);
  }
};

/* Star Tank's Realtime Database compatibility actor. It stores a JSON tree in
   Durable Object SQLite storage and provides authenticated realtime listeners,
   atomic compare-and-swap transactions, multi-path updates and disconnect cleanup. */
export class GameDatabase extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), tree TEXT NOT NULL)");
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO app_state (id, tree) VALUES (1, '{}')");
  }
  /* The tree is cached in memory. Callers must clone it before changing it (positions are the one exception). */
  readTree() { if (!this.tree) { const row = this.ctx.storage.sql.exec("SELECT tree FROM app_state WHERE id=1").one(); try { this.tree = JSON.parse(row.tree); } catch { this.tree = {}; } } return this.tree; }
  writeTree(tree) { this.ctx.storage.sql.exec("UPDATE app_state SET tree=? WHERE id=1", JSON.stringify(tree)); this.tree = tree; }
  /* Fast path for tank movement: no storage write and no whole-room events, only the moving player's record. */
  movePlayer(ws,m,uid,path) {
    const p=this.pathParts(path), v=m.value;
    if (m.action!=="update" || p.length!==4 || p[0]!=="nxTankRooms" || p[2]!=="players" || p[3]!==uid) return false;
    const keys=v && typeof v==="object" ? Object.keys(v) : [];
    if (!keys.includes("x") || !keys.every(k=>["x","z","h","a","t"].includes(k) && Number.isFinite(v[k]))) return false;
    const player=this.readTree().nxTankRooms?.[p[1]]?.players?.[uid];
    if (!player) return false;
    Object.assign(player,v);
    const parent=p.slice(0,3).join("/");
    for (const w of this.allWatchers()) {
      if (w.ws!==ws && w.ws.readyState===1 && w.path===parent && w.event==="child_changed") this.send(w.ws,{type:"event",sid:w.sid,event:"child_changed",snapshot:this.snapshot(player,uid,path)});
    }
    this.send(ws,{type:"result",id:m.id,result:true});
    return true;
  }
  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required", { status: 426 });
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ uid: null, name: "Player", authenticated: false, disconnect: [] });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, value) { try { ws.send(JSON.stringify(value)); } catch {} }
  cleanPath(path) {
    if (typeof path !== "string" || path.length > 240 || path.startsWith("/") || path.endsWith("/")) throw new Error("Invalid database path.");
    if (!path) return "";
    const parts=path.split("/");
    if (parts.some(k=>!k || k.length>100 || k==='.' || k==='..' || /[.#$\[\]]/.test(k))) throw new Error("Invalid database path.");
    return parts.join("/");
  }
  pathParts(path) { return String(path || "").split("/").filter(Boolean); }
  room(tree,code) { return tree?.nxTankRooms?.[code] || null; }
  isMember(tree,code,uid) { const r=this.room(tree,code); return !!r && (r.host===uid || !!r.players?.[uid]); }
  hostOfRoom(r) { const ids=Object.keys(r?.players||{}).sort(); return r && r.host && r.players?.[r.host] ? r.host : (ids[0]||null); }
  isOwnPlayerPath(path,uid) { const p=this.pathParts(path); return p.length>=4 && p[0]==="nxTankRooms" && p[2]==="players" && p[3]===uid; }
  authorizeRead(path) {
    const p=this.pathParts(path);
    if (!p.length) throw new Error("Database root access is disabled.");
    if (!["nxTankRooms","tankLobbyChat","tankLeaderboard"].includes(p[0])) throw new Error("This database path is not available to Star Tank.");
    if (p[0]==="nxTankRooms" && p.length>4) throw new Error("Invalid room path.");
    if (p[0]==="tankLeaderboard" && p.length>2) throw new Error("Invalid leaderboard path.");
    if (p[0]==="tankLobbyChat" && p.length>2) throw new Error("Invalid lobby chat path.");
  }
  validObject(v,max=20000) { return v && typeof v==="object" && !Array.isArray(v) && JSON.stringify(v).length<=max; }
  authorizeWrite(tree,uid,action,path,value,expected) {
    const p=this.pathParts(path), v=value;
    if (!p.length) throw new Error("Database root writes are disabled.");
    if (p[0]==="tankLeaderboard") {
      if (p.length!==2 || p[1]!==uid || !["set","remove","cas"].includes(action)) throw new Error("You can only update your own leaderboard record.");
      if (action!=="remove" && (!this.validObject(v,5000) || v.id!==uid)) throw new Error("Invalid leaderboard record.");
      return;
    }
    if (p[0]==="tankLobbyChat") {
      if (p.length===2 && action==="set") {
        if (!this.validObject(v,1500) || v.playerId!==uid || typeof v.text!=="string" || !v.text.trim() || v.text.length>180 || v.id!==p[1]) throw new Error("Invalid lobby chat message.");
        return;
      }
      if (p.length===1 && action==="update" && this.validObject(v,10000)) {
        for (const [key,val] of Object.entries(v)) {
          if (val!==null) throw new Error("Lobby chat updates may only remove expired messages.");
          const old=tree.tankLobbyChat?.[key];
          if (old && Number(old.time)>Date.now()-300000) throw new Error("Only expired lobby messages can be removed.");
        }
        return;
      }
      if (p.length===2 && action==="remove") {
        const old=tree.tankLobbyChat?.[p[1]];
        if (old && Number(old.time)>Date.now()-300000) throw new Error("Only expired lobby messages can be removed.");
        return;
      }
      throw new Error("This lobby chat operation is not allowed.");
    }
    if (p[0]!=="nxTankRooms") throw new Error("This database path is not available to Star Tank.");
    if (p.length===1 && action==="update" && this.validObject(v,30000)) {
      for (const [code,val] of Object.entries(v)) if (val!==null || tree.nxTankRooms?.[code]?.host!==uid) throw new Error("You can only clean up rooms that you host.");
      return;
    }
    if (p.length===2) {
      const old=tree.nxTankRooms?.[p[1]];
      if (action==="set" && !old) {
        if (!this.validObject(v,5000) || v.host!==uid || v.status!=="waiting" || v.players || typeof v.name!=="string" || v.name.length>24 || !Number.isFinite(v.created)) throw new Error("Invalid room creation request.");
        return;
      }
      if (action==="remove" && old && (old.host===uid || !Object.keys(old.players||{}).length)) return;
      if (action==="cas" && old && this.isMember(tree,p[1],uid)) {
        this.authorizeRoomTransaction(old,v,uid); return;
      }
      throw new Error("Room-level changes are restricted to the room host or valid room transitions.");
    }
    if (p.length>=4 && p[2]==="players" && p[3]===uid && (this.isMember(tree,p[1],uid) || (this.room(tree,p[1])?.status==="waiting" && Object.keys(this.room(tree,p[1])?.players||{}).length<5))) {
      if (p.length>7) throw new Error("Invalid player path.");
      if (action==="set" || action==="remove" || action==="cas" || action==="update") {
        if (action!=="remove" && JSON.stringify(v).length>5000) throw new Error("Player update is too large.");
        return;
      }
    }
    if (p.length===3 && p[2]==="players" && action==="get") return;
    if (p.length===4 && ["shots","grens","mines","kills","chat"].includes(p[2]) && this.isMember(tree,p[1],uid) && action==="set") {
      if (!this.validObject(v,3000)) throw new Error("Invalid room event.");
      const owner=v.o || v.pid || v.playerId || v.k;
      if (p[2]==="chat" ? v.pid!==uid : p[2]==="kills" ? (v.v!==uid || v.k===uid || !this.isMember(tree,p[1],v.k)) : owner!==uid) throw new Error("Room events must belong to your player.");
      if (p[2]==="chat" && (typeof v.text!=="string" || v.text.length>180)) throw new Error("Invalid room chat message.");
      return;
    }
    if (p.length===4 && ["shots","grens","mines","kills","chat"].includes(p[2]) && this.isMember(tree,p[1],uid) && action==="remove") return;
    if (p.length===3 && ["duration","map","status"].includes(p[2]) && this.hostOfRoom(this.room(tree,p[1]))===uid && action==="set") return;
    throw new Error("You do not have permission to change this room data.");
  }
  authorizeRoomTransaction(old,next,uid) {
    if (!this.validObject(next,50000) || next.host!==old.host || next.host!==uid && !old.players?.[uid]) throw new Error("Invalid room transaction.");
    const oldPlayers=old.players||{}, newPlayers=next.players||{};
    if (JSON.stringify(Object.keys(oldPlayers).sort())!==JSON.stringify(Object.keys(newPlayers).sort())) throw new Error("Room membership must be changed through player records.");
    const host=this.hostOfRoom(old)===uid, reset=old.status==="finished"&&next.status==="waiting", back=old.status==="countdown"&&next.status==="waiting"&&Object.keys(newPlayers).length<2, loose=host||reset||back;
    for (const id of Object.keys(oldPlayers)) {
      if (id!==uid && !loose && JSON.stringify(oldPlayers[id])!==JSON.stringify(newPlayers[id])) throw new Error("You can only change your own player record.");
      if (id!==uid && loose && JSON.stringify(oldPlayers[id])!==JSON.stringify(newPlayers[id])) {
        const a={...oldPlayers[id]},b={...newPlayers[id]};
        for (const k of ["ready","inn","k","d","hp","dead"]) { delete a[k]; delete b[k]; }
        if (JSON.stringify(a)!==JSON.stringify(b)) throw new Error("Host transaction changed protected player data.");
      }
    }
    for (const k of Object.keys(old)) if (!["status","startAt","go","players","duration","map"].includes(k) && JSON.stringify(old[k])!==JSON.stringify(next[k])) throw new Error("Protected room settings cannot be changed.");
    if (!host && (next.duration!==old.duration || next.map!==old.map)) throw new Error("Only the host can change room settings.");
    if (next.status!==old.status) {
      const valid=(old.status==="waiting" && next.status==="countdown" && Object.keys(newPlayers).length>=2 && Object.values(newPlayers).every(x=>x.ready===true)) || (old.status==="countdown" && next.status==="waiting" && Object.keys(newPlayers).length<2) || (host && ((old.status==="countdown"&&next.status==="live") || (old.status==="live"&&next.status==="finished"))) || reset;
      if (!valid) throw new Error("Invalid room status transition.");
    }
    if (!loose && next.go!==old.go) throw new Error("Only the host can start the match.");
  }
  getAt(tree, path) { let v = tree; for (const k of this.pathParts(path)) { if (v == null || typeof v !== "object") return null; v = v[k]; } return v === undefined ? null : v; }
  setAt(tree, path, value) {
    const parts = this.pathParts(path); if (!parts.length) return value == null ? {} : value;
    let cur = tree; for (let i=0;i<parts.length-1;i++) { const k=parts[i]; if (!cur[k] || typeof cur[k] !== "object" || Array.isArray(cur[k])) cur[k] = {}; cur=cur[k]; }
    const key=parts[parts.length-1]; if (value == null) delete cur[key]; else cur[key]=value; return tree;
  }
  resolveValues(v) { if (Array.isArray(v)) return v.map(x=>this.resolveValues(x)); if (v && typeof v === "object") { if (v['.sv'] === 'timestamp') return Date.now(); const o={}; for (const [k,x] of Object.entries(v)) o[k]=this.resolveValues(x); return o; } return v; }
  queryEntries(value, query) {
    if (!value || typeof value !== "object") return [];
    let a=Object.entries(value);
    if (query?.orderByChild) { const k=query.orderByChild; a.sort((x,y)=>{const av=x[1]?.[k],bv=y[1]?.[k]; return av===bv?x[0].localeCompare(y[0]):av==null?-1:bv==null?1:av<bv?-1:1;}); }
    else a.sort((x,y)=>x[0].localeCompare(y[0]));
    if (query?.limitToLast) a=a.slice(-query.limitToLast);
    if (query?.limitToFirst) a=a.slice(0,query.limitToFirst);
    return a;
  }
  snapshot(value, key, path) { return { value: value == null ? null : value, key: key ?? null, path }; }
  async webSocketMessage(ws, raw) {
    if (String(raw).length > 65536) return this.send(ws,{type:"error",error:"Database message is too large."});
    let m; try { m=JSON.parse(String(raw)); } catch { return this.send(ws,{type:"error",error:"Invalid message JSON."}); }
    const a=ws.deserializeAttachment() || {};
    try {
      if (!a.authenticated) {
        if (m.type !== "auth") throw new Error("Authenticate with Firebase before using the database.");
        const user=await verifyToken(m.token); ws.serializeAttachment({ uid:user.uid, name:String(m.name||user.name||"Player").slice(0,32), authenticated:true, disconnect:[] });
        this.send(ws,{type:"ready",uid:user.uid,serverTime:Date.now()}); return;
      }
      if (m.type === "subscribe") { this.subscribe(ws,m,a); return; }
      if (m.type === "unsubscribe") { this.unsubscribe(ws,m.sid); return; }
      if (m.type === "disconnect:add" || m.type === "disconnect:cancel") {
        const path=this.cleanPath(m.path);
        if (!this.isOwnPlayerPath(path,a.uid)) throw new Error("Disconnect cleanup is limited to your own room player record.");
        if (m.type === "disconnect:add") a.disconnect=[...(a.disconnect||[]).filter(p=>p!==path),path];
        else a.disconnect=(a.disconnect||[]).filter(p=>p!==path);
        ws.serializeAttachment(a); this.send(ws,{type:"result",id:m.id,result:true}); return;
      }
      if (m.type === "op") { await this.operation(ws,m,a); return; }
      throw new Error("Unknown database command.");
    } catch(e) { this.send(ws,{type:"error",id:m.id,error:e.message||"Database request failed."}); }
  }
subscribe(ws,m,_attachment) {
    const sid=String(m.sid), path=this.cleanPath(m.path||""), event=String(m.event||"value");
    this.authorizeRead(path);
    if (!sid || sid.length>40 || !["value","child_added","child_changed","child_removed"].includes(event)) throw new Error("Invalid subscription.");
    const watcher={sid,path,event,query:m.query||null};
    const attachment=ws.deserializeAttachment()||{}; attachment.watchers=[...(attachment.watchers||[]).filter(x=>x.sid!==sid),watcher]; ws.serializeAttachment(attachment);
    const tree=this.readTree(), value=this.getAt(tree,path), entries=this.queryEntries(value,watcher.query);
    if (event === "value") this.send(ws,{type:"event",sid,event,snapshot:this.snapshot(this.queryValue(entries,value,watcher.query),this.pathParts(path).at(-1),path)});
    else if (event.startsWith("child_")) for (const [key,val] of entries) if(event!=="child_changed") this.send(ws,{type:"event",sid,event,snapshot:this.snapshot(val,key,`${path}/${key}`)});
    this.send(ws,{type:"subscribed",sid});
  }
  queryValue(entries,value,query) { if (!query || (!query.limitToFirst&&!query.limitToLast&&!query.orderByChild&&!query.orderByKey)) return value; const out={}; for(const [k,v] of entries) out[k]=v; return out; }
  unsubscribe(ws,sid) { const a=ws.deserializeAttachment()||{}; a.watchers=(a.watchers||[]).filter(x=>x.sid!==sid); ws.serializeAttachment(a); }
  allWatchers() { const out=[]; for(const ws of this.ctx.getWebSockets()){ const a=ws.deserializeAttachment()||{}; for(const w of a.watchers||[]) out.push({...w,ws}); } return out; }
  async operation(ws,m,attachment) {
    const id=m.id, path=this.cleanPath(m.path||"");
    if (this.movePlayer(ws,m,attachment.uid,path)) return;
    const before=this.readTree(); let result;
    if (m.action === "get") { this.authorizeRead(path); result=this.getAt(before,path); }
    else if (m.action === "set" || m.action === "remove") {
      const value=m.action==="remove"?null:this.resolveValues(m.value); this.authorizeWrite(before,attachment.uid,m.action,path,value);
      const next=structuredClone(before); this.setAt(next,path,value); this.writeTree(next); this.notify(before,next); result=true;
    } else if (m.action === "update") {
      const updates=m.value||{}; if (!this.validObject(updates,30000)) throw new Error("Invalid update payload.");
      const next=structuredClone(before);
      for(const [k,v] of Object.entries(updates)) {
        const child=this.cleanPath(path?`${path}/${k}`:k), value=this.resolveValues(v);
        this.authorizeWrite(before,attachment.uid,value===null?"remove":"set",child,value);
        this.setAt(next,child,value);
      }
      if (path==="tankLobbyChat" || path==="nxTankRooms") this.authorizeWrite(before,attachment.uid,"update",path,updates);
      this.writeTree(next); this.notify(before,next); result=true;
    } else if (m.action === "cas") {
      const current=this.getAt(before,path);
      if (JSON.stringify(current) !== JSON.stringify(m.expected)) result={committed:false,current};
      else { const value=this.resolveValues(m.value); this.authorizeWrite(before,attachment.uid,"cas",path,value,current); const next=structuredClone(before); this.setAt(next,path,value); this.writeTree(next); this.notify(before,next); result={committed:true,current:this.getAt(next,path)}; }
    } else throw new Error("Unsupported database operation.");
    this.send(ws,{type:"result",id,result});
  }
  notify(before,after) {
    for (const w of this.allWatchers()) {
      if (w.ws.readyState !== 1) continue;
      const bv=this.getAt(before,w.path), av=this.getAt(after,w.path), be=this.queryEntries(bv,w.query), ae=this.queryEntries(av,w.query);
      if (w.event === "value") { const v=this.queryValue(ae,av,w.query); this.send(w.ws,{type:"event",sid:w.sid,event:"value",snapshot:this.snapshot(v,this.pathParts(w.path).at(-1),w.path)}); continue; }
      if (!w.event.startsWith("child_")) continue;
      const bm=new Map(be), am=new Map(ae), keys=new Set([...bm.keys(),...am.keys()]);
      for(const k of keys) {
        if(!bm.has(k)&&am.has(k)) { if(w.event==="child_added") this.send(w.ws,{type:"event",sid:w.sid,event:"child_added",snapshot:this.snapshot(am.get(k),k,`${w.path}/${k}`)}); }
        else if(bm.has(k)&&!am.has(k)) { if(w.event==="child_removed") this.send(w.ws,{type:"event",sid:w.sid,event:"child_removed",snapshot:this.snapshot(bm.get(k),k,`${w.path}/${k}`)}); }
        else if(JSON.stringify(bm.get(k))!==JSON.stringify(am.get(k)) && w.event==="child_changed") this.send(w.ws,{type:"event",sid:w.sid,event:"child_changed",snapshot:this.snapshot(am.get(k),k,`${w.path}/${k}`)});}
    }
  }
  async webSocketClose(ws) {
    const a=ws.deserializeAttachment()||{}; if(!a.authenticated) return;
    const before=this.readTree(), next=structuredClone(before);
    for(const path of a.disconnect||[]) {
      try { if(this.isOwnPlayerPath(this.cleanPath(path),a.uid)) this.setAt(next,path,null); } catch {}
    }
    if(JSON.stringify(before)!==JSON.stringify(next)){this.writeTree(next);this.notify(before,next);}
  }
  async webSocketError(ws) { await this.webSocketClose(ws); }
}
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#050914">
<title>VitalStar Mech Warrior</title>
<style>
:root{--bg:#050914;--cy:#19d3ff;--pu:#a855f7;--yl:#ffe04a;--pk:#ff3d9a;--ok:#3ddc84;--tx:#e8f1ff;--fsz:96px;color-scheme:dark}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{height:100%;margin:0;background:var(--bg);color:var(--tx);font:600 15px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
[hidden]{display:none!important}
#c{position:fixed;inset:0;width:100%;height:100%;display:block}
#hit{position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at center,rgba(255,61,154,0) 45%,rgba(255,61,154,.7) 100%);opacity:0}
#hud{position:fixed;inset:0;pointer-events:none;z-index:3;padding:calc(env(safe-area-inset-top,0px) + 8px) max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px));display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.col{display:flex;flex-direction:column;gap:8px}
.panel{background:rgba(8,16,36,.74);border:1px solid rgba(25,211,255,.35);padding:8px 12px;border-radius:12px}
.lbl{font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.8}
.bar{width:min(42vw,200px);height:11px;background:rgba(255,255,255,.12);margin:3px 0 7px;border-radius:6px;overflow:hidden}
.bar i{display:block;height:100%;width:100%;transition:width .12s}
#hpb{background:linear-gradient(90deg,#ff4466,#3ddc84)}#enb{background:linear-gradient(90deg,#1186ff,#19d3ff)}
#rd{width:96px;height:96px;border-radius:50%;background:rgba(6,16,26,.8);border:1px solid rgba(25,211,255,.5)}
.st{text-align:right;min-width:130px;max-width:44vw}
.big{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}
#sb{margin-top:4px;font-size:13px;line-height:1.45}
#bb{position:fixed;left:30%;right:30%;top:calc(env(safe-area-inset-top,0px) + 54px);height:8px;background:rgba(255,255,255,.14);border-radius:5px;overflow:hidden;z-index:3}
#bb i{display:block;height:100%;width:100%;background:var(--pk)}
#ban{position:fixed;left:0;right:0;top:24%;text-align:center;font:800 clamp(26px,7vw,56px)/1 system-ui,sans-serif;letter-spacing:.08em;text-shadow:0 0 20px var(--cy),0 3px 0 rgba(0,0,0,.6);pointer-events:none;z-index:4;opacity:0}
#ban.show{animation:bn 1.1s ease-out}
@keyframes bn{0%{opacity:0;transform:scale(1.25)}15%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0}}
#feed{position:fixed;right:max(12px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 190px);z-index:4;pointer-events:none;display:flex;flex-direction:column;gap:4px;align-items:flex-end;max-width:48vw}
#feed div{padding:4px 9px;border-radius:8px;background:rgba(8,16,36,.82);font-size:13px;white-space:nowrap}
#tbar{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 8px);z-index:7;display:flex;gap:8px}
#tbar button{padding:7px 14px;border-radius:999px;border:1px solid rgba(25,211,255,.6);background:rgba(8,16,36,.9);color:var(--tx);font:800 13px system-ui,sans-serif;cursor:pointer}
#zone{position:fixed;left:0;top:0;width:50%;height:100%;z-index:5}
#orbit{position:fixed;left:50%;top:0;right:0;bottom:0;z-index:5}
#jb{position:fixed;width:120px;height:120px;margin:-60px 0 0 -60px;border:2px solid rgba(255,255,255,.35);border-radius:50%;z-index:6;pointer-events:none}
#jk{position:absolute;left:34px;top:34px;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.3)}
.btn{position:fixed;z-index:6;border-radius:50%;border:2px solid var(--cy);background:rgba(10,42,58,.8);color:var(--tx);font:800 13px/1.1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;touch-action:none;padding:0}
.btn:active{filter:brightness(1.5)}
#bf{right:max(20px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + 22px);width:var(--fsz);height:var(--fsz);border-color:var(--pk);background:rgba(58,10,42,.82);font-size:17px}
#bd{right:calc(max(20px,env(safe-area-inset-right,0px)) + var(--fsz) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 22px);width:64px;height:64px}
#bs{right:max(30px,env(safe-area-inset-right,0px));bottom:calc(env(safe-area-inset-bottom,0px) + var(--fsz) + 40px);width:70px;height:70px;opacity:.45;font-size:11px}
#bs.rdy{opacity:1;box-shadow:0 0 22px var(--cy)}
#rot{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 10px);z-index:8;pointer-events:none;padding:6px 12px;border-radius:999px;background:rgba(8,16,36,.9);border:1px solid var(--yl);font-size:13px}
.ov{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(ellipse at center,rgba(5,9,20,.35),rgba(5,9,20,.88))}
.card{max-height:100%;overflow-y:auto;touch-action:pan-y;width:min(440px,100%);padding:20px;background:linear-gradient(180deg,rgba(14,26,56,.96),rgba(6,10,26,.97));border:1px solid rgba(25,211,255,.35);border-top:4px solid var(--cy);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.6)}
.kick{margin:0 0 6px;font-size:12px;letter-spacing:.28em;color:var(--cy)}
h1{margin:0 0 10px;font:900 clamp(34px,10vw,50px)/.95 system-ui,sans-serif;color:var(--yl);text-shadow:0 0 22px rgba(255,224,74,.35)}
.card p{margin:8px 0;opacity:.92}.small{font-size:12.5px;opacity:.72!important}
.row{margin-top:10px}.row .lbl{display:block;margin-bottom:4px}
input,select{width:100%;padding:11px;border-radius:8px;border:1px solid rgba(25,211,255,.4);background:rgba(0,0,0,.35);color:var(--tx);font:700 16px system-ui,sans-serif;-webkit-user-select:text;user-select:text}
input[type=range]{padding:0}
button.b{margin-top:8px;width:100%;padding:11px;border:1px solid rgba(25,211,255,.45);background:rgba(25,211,255,.07);color:var(--tx);font:800 14px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;border-radius:10px}
button.go{margin-top:12px;width:100%;padding:13px;border:0;background:linear-gradient(90deg,#19d3ff,#a855f7);color:#fff;font:900 17px system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;border-radius:999px;box-shadow:0 0 18px rgba(25,211,255,.4)}
button.go.alt{background:linear-gradient(90deg,#ff3d9a,#ffb02e)}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #fff;outline-offset:2px}
button.ld{pointer-events:none;opacity:.8}
button.ld::after{content:"";display:inline-block;width:.8em;height:.8em;margin-left:.6em;vertical-align:-.08em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spn .7s linear infinite}
.spin{display:inline-block;width:.9em;height:.9em;margin-right:.6em;vertical-align:-.12em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:spn .7s linear infinite}
@keyframes spn{to{transform:rotate(1turn)}}
.sk{display:inline-block;min-width:80px;border-radius:4px;color:transparent!important;background:linear-gradient(90deg,rgba(255,255,255,.1),rgba(255,255,255,.35),rgba(255,255,255,.1));background-size:200% 100%;animation:shm 1.1s linear infinite}
@keyframes shm{to{background-position:-200% 0}}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.g4{display:grid;grid-template-columns:1fr 1fr 1fr 44px;gap:6px}.g4 button.b{margin-top:8px;padding:9px 2px;font-size:12px}
.seg{display:flex;gap:6px;flex-wrap:wrap}
.seg button{flex:1;min-width:62px;padding:9px 6px;border-radius:999px;border:1px solid rgba(25,211,255,.4);background:rgba(25,211,255,.06);color:var(--tx);font:700 13px system-ui,sans-serif;cursor:pointer}
.seg button[aria-pressed="true"]{background:linear-gradient(90deg,#19d3ff,#a855f7);border-color:#fff}
.tag{display:flex;justify-content:space-between;padding:8px 12px;margin:6px 0;border-radius:8px;border:1px solid rgba(25,211,255,.25);background:rgba(0,0,0,.3)}
.tag.on{border-color:var(--ok);color:#caffdf}
.shr{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px}.shr small{opacity:.8;font-size:12px}
.shr button.b{width:auto;margin:0;flex:0 0 auto;padding:8px 12px}
.pg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}
.pg button{padding:5px 2px;border-radius:8px;border:1px solid rgba(25,211,255,.4);background:rgba(0,0,0,.3);color:var(--tx);font:700 12px system-ui,sans-serif;cursor:pointer}
.pg i{display:block;height:22px;border-radius:5px;margin-bottom:3px}
.stg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0}
.stg div{padding:8px 2px;text-align:center;border-radius:8px;border:1px solid rgba(25,211,255,.25);background:rgba(0,0,0,.3)}
.stg b{display:block;font:800 19px system-ui,sans-serif}.stg span{font-size:10px;letter-spacing:.06em;text-transform:uppercase;opacity:.8}
.li{display:flex;justify-content:space-between;padding:7px 10px;margin:4px 0;font-size:14px;border-radius:8px;border:1px solid rgba(25,211,255,.2);background:rgba(0,0,0,.25)}
.rlog{height:120px;overflow-y:auto;touch-action:pan-y;padding:8px;border-radius:8px;border:1px solid rgba(25,211,255,.25);background:rgba(0,0,0,.3);font-size:14px;text-align:left}
.rlog .msg{margin:3px 0;overflow-wrap:anywhere}.rlog b{color:var(--cy)}.rlog time{opacity:.5;font-size:11px;margin-left:6px}
.chatbox{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 58px);width:min(92vw,400px);padding:10px;z-index:9;background:linear-gradient(180deg,rgba(14,26,56,.96),rgba(6,10,26,.97));border:1px solid rgba(25,211,255,.35);border-top:3px solid var(--cy);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.5);touch-action:pan-y}
.chatbox .seg{margin-bottom:6px}.chatbox .seg button{min-width:0;padding:6px}
.rform{display:flex;gap:6px;margin-top:8px}.rform input{flex:1;min-width:0;width:auto}
.rform button{padding:0 16px;border:0;border-radius:8px;background:linear-gradient(90deg,#19d3ff,#a855f7);color:#fff;font:800 14px system-ui,sans-serif;cursor:pointer}
#toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;max-width:90vw}
#emo{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:7;display:flex;gap:6px}#emo button{padding:6px 11px;border-radius:999px;border:1px solid rgba(25,211,255,.5);background:rgba(8,16,36,.85);color:var(--tx);font:800 14px system-ui,sans-serif}
</style><script>(function(){var seed={"maxiTankDiff":"normal","rexweb-theme":"dark","nexoraShop":"{\"coins\":0,\"armBy\":{\"auto\":0,\"fire\":0},\"col\":\"olive\",\"own\":{\"olive\":1},\"gren\":0}","theme":"dark","zipcreator:pref":"{\"name\":\"\",\"compress\":true}","vitalstar_pong_pid":"p1h3x5w5x0t151a3i","nx_tank_pid":"p1f1g0x0x0m69343k","firebase:previous_websocket_failure":"true","nxTankShop":"{\"coins\":0,\"arm\":0,\"col\":\"olive\",\"own\":{\"olive\":1},\"gren\":0}","nxTankStats":"{\"played\":0,\"wins\":0,\"losses\":0,\"draws\":0,\"kills\":0}","vs_mech_pid":"p033t27545h161g5c","vsMechStats":"{\"played\":0,\"wins\":0,\"losses\":0,\"draws\":0,\"kills\":0,\"best\":0}"};function mk(init,cb){var d={};for(var k in init)d[k]=String(init[k]);return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v);cb&&cb("set",k,d[k])},removeItem:function(k){delete d[k];cb&&cb("del",k)},clear:function(){d={};cb&&cb("clear")},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}function ok(n){try{window[n].getItem("x");return true}catch(e){return false}}if(!ok("localStorage")){try{Object.defineProperty(window,"localStorage",{value:mk(seed,function(o,k,v){try{parent.postMessage({rexs:1,o:o,k:k,v:v},"*")}catch(e){}}),configurable:true})}catch(e){}}if(!ok("sessionStorage")){try{Object.defineProperty(window,"sessionStorage",{value:mk({}),configurable:true})}catch(e){}}})();</script><script>(function(){function s(a){return Array.prototype.map.call(a,function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ")}function p(t,m){parent.postMessage({rexc:1,t:t,m:m},"*")}["log","info","warn","error"].forEach(function(k){var o=console[k];console[k]=function(){p(k,s(arguments));o.apply(console,arguments)}});window.addEventListener("error",function(e){p("error",e.message+(e.lineno?" (line "+e.lineno+")":""))});window.addEventListener("unhandledrejection",function(e){p("error","Promise: "+(e.reason&&e.reason.message||e.reason))})})();</script><style>

</style>
<style>button,select,input{border-radius:4px 14px!important;font-family:"Arial Narrow",sans-serif!important}button{border:2px solid #ff9a2f!important}h1,h2{font-family:"Arial Narrow",sans-serif!important;color:#ff9a2f!important}</style>
<style>
#br{right:calc(max(20px,env(safe-area-inset-right,0px)) + var(--fsz) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 100px);width:68px;height:68px;border-color:#ff9a2f;font-size:11px}
#menu:has(#home:not([hidden])){padding:0;background:linear-gradient(180deg,rgba(3,6,16,.75),transparent 28%,transparent 68%,rgba(3,6,16,.85))}
#menu:has(#shopC:not([hidden])){justify-content:flex-start;background:linear-gradient(90deg,rgba(3,6,16,.8),transparent 70%)}
#home{position:fixed;inset:0;width:auto;max-height:none;padding:0;background:none;border:0;border-radius:0;box-shadow:none;overflow:hidden;pointer-events:none;--l:max(14px,env(safe-area-inset-left,0px));--r:max(14px,env(safe-area-inset-right,0px))}
#home button,#onPanel,.hPlayer{pointer-events:auto}
.hTop{position:absolute;left:var(--l);right:var(--r);top:calc(env(safe-area-inset-top,0px) + 8px);display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.hTop .kick{margin:0;font-size:10px}.hTop h1{margin:2px 0 0;font-size:clamp(24px,4.6vw,46px);letter-spacing:.06em;text-shadow:0 0 18px rgba(255,154,47,.55),0 3px 0 #000}
.hPlayer{padding:6px 14px;font-size:13px;text-align:right;background:rgba(8,16,36,.8);border:1px solid rgba(25,211,255,.45);clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)}
.hPlayer b{color:var(--cy)}.lvl{height:4px;margin-top:4px;background:rgba(255,255,255,.15)}.lvl i{display:block;height:100%;width:0;background:linear-gradient(90deg,#19d3ff,#a855f7)}
.hPlayCol{position:absolute;left:var(--l);top:54%;transform:translateY(-42%);display:flex;flex-direction:column;gap:9px;width:clamp(165px,24vw,250px)}
.hPlayCol .go{margin:0;padding:13px 8px;font-size:clamp(13px,1.9vw,18px);text-align:left;padding-left:14px}
.go.quick{background:linear-gradient(90deg,#ffb02e,#ff5a1f)}
.chip{padding:7px 10px;color:var(--tx);background:rgba(8,16,36,.82);font:700 12px system-ui,sans-serif;text-align:left}
.hSide{position:absolute;right:var(--r);top:54%;transform:translateY(-42%);width:clamp(165px,24vw,240px);display:flex;flex-direction:column;gap:8px}
.hSide .g4{grid-template-columns:1fr 1fr}.hSide .g4 button.b{margin:0;padding:9px 2px;background:rgba(8,16,36,.85);letter-spacing:.04em}
#hStats{padding:7px 10px;background:rgba(8,16,36,.8);border:1px solid rgba(25,211,255,.35);border-left:3px solid #ff9a2f}
#hStats div{display:grid;grid-template-columns:64px 1fr 38px;align-items:center;gap:6px;font-size:11px;line-height:1.55;text-transform:uppercase}
#hStats i{height:5px;background:rgba(255,255,255,.14)}#hStats u{display:block;height:100%;background:linear-gradient(90deg,#19d3ff,#ff9a2f)}#hStats em{font-style:normal;text-align:right}
.hPick{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 18px);display:flex;align-items:center;gap:10px;text-align:center;white-space:nowrap}
.hPick b{display:block;font-size:19px;letter-spacing:.16em;text-shadow:0 0 14px var(--cy)}.hPick small{font-size:11px;opacity:.8}.hPick>div{min-width:130px}
.hPick button{width:42px;height:42px;color:var(--tx);background:rgba(8,16,36,.85);font-size:15px}.hPick button:disabled{opacity:.3}
#home>#net{position:absolute;right:var(--r);bottom:2px;margin:0;font-size:10px}
#onPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,92vw);padding:18px;background:rgba(8,14,34,.97);border:1px solid rgba(25,211,255,.4);border-top:4px solid var(--cy);z-index:30}#onPanel .go{margin:0;font-size:15px}
@media (orientation:portrait){.hTop{flex-direction:column}.hPlayer{align-self:stretch;text-align:left}.hPlayCol{top:auto;transform:none;bottom:86px;width:46%}.hSide{top:auto;transform:none;bottom:86px;width:46%}}
#tg{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2}#bf{opacity:var(--fop,1)}
</style>
</head>
<body>
<canvas id="c"></canvas><canvas id="tg"></canvas><div id="hit"></div>
<div id="hud" hidden>
  <div class="col"><div class="panel"><span class="lbl">Hull</span><div class="bar"><i id="hpb"></i></div><span class="lbl">Overdrive</span><div class="bar" style="margin-bottom:0"><i id="enb"></i></div></div><canvas id="rd" width="120" height="120"></canvas></div>
  <div class="panel st"><div class="big" id="i1">0</div><div id="i2" class="lbl"></div><div id="sb"></div></div>
</div>
<div id="bb" hidden><i></i></div><div id="ban"></div><div id="feed"></div>
<div id="tbar" hidden><button id="pauseBtn" aria-label="Pause" hidden>II</button><button id="chatBtn" hidden>CHAT</button><button id="leave">LEAVE</button></div>
<div id="mChat" class="chatbox" hidden><div class="rlog" id="mLog" style="height:110px"></div><form class="rform" id="mForm"><input id="mText" maxlength="180" placeholder="Say something…" autocomplete="off" aria-label="Chat message"><button type="submit">SEND</button></form></div>
<div id="zone" hidden></div><div id="orbit" hidden></div><div id="jb" hidden><div id="jk"></div></div>
<button class="btn" id="bd" hidden>DASH</button><button class="btn" id="br" hidden>ROCKET</button><button class="btn" id="bf" hidden>FIRE</button><button class="btn" id="bs" hidden>OVER<br>DRIVE</button>
<div id="emo" hidden></div><div id="rot" hidden>↻ Turn your phone sideways</div>

<div id="menu" class="ov">
  <div class="card" id="home">
    <header class="hTop"><div><p class="kick">VITALSTAR · NEON COMBAT</p><h1>MECH WARRIOR</h1></div>
      <div class="hPlayer"><div>Pilot <b id="autoName"></b></div><div>🪙 <b id="coinN">0</b> · <span id="lvN">Level 1</span></div><div class="lvl"><i id="lvBar"></i></div></div></header>
    <nav class="hPlayCol"><button class="go" id="mCamp">🎯 CAMPAIGN</button><button class="go alt" id="mOn">🌐 ONLINE ARENA</button><button class="go quick" id="vsQuick">⚡ QUICK MATCH</button><button class="chip" id="hMisB" type="button">📋 <span id="hMis">Daily missions</span></button></nav>
    <aside class="hSide"><div class="g4"><button class="b" id="oShop">🛒 Hangar</button><button class="b" id="oSoc">📊 Stats</button><button class="b" id="oSet">⚙️ Settings</button><button class="b" id="oSnd" aria-label="Sound">🔊</button></div><div id="hStats"></div></aside>
    <div class="hPick"><button id="hPrev" type="button" aria-label="Previous mech">◀</button><div><b id="hName">ROOKIE</b><small id="hSub"></small></div><button id="hNext" type="button" aria-label="Next mech">▶</button></div>
    <div id="onPanel" hidden><p class="kick">ONLINE ARENA · 2 TO 4 PILOTS</p><div class="g2"><button class="go" id="mCreate">CREATE ROOM</button><button class="go" id="mJoin">JOIN ROOM</button></div><button class="b" id="onX" type="button">Close</button></div>
    <p class="small" id="net">Connecting…</p>
  </div>

  <div class="card" id="cCamp" hidden>
    <p class="kick">CAMPAIGN</p>
    <p>Liberate the city. Fight off 4 waves of hostile bots, then destroy the warlord.</p>
    <div class="row"><span class="lbl">Difficulty</span><div class="seg" id="s_diff"></div></div>
    <div class="row"><span class="lbl">Landscape</span><div class="seg" id="s_land"></div></div>
    <div class="row"><span class="lbl">Buildings</span><div class="seg" id="s_dens"></div></div>
    <button class="go" id="start">DEPLOY</button><button class="b" data-back>Back</button>
  </div>

  <div class="card" id="cCreate" hidden>
    <p class="kick">CREATE ROOM</p>
    <div class="row"><span class="lbl">Room name</span><input id="roomName" maxlength="24" placeholder="My room" autocomplete="off"></div>
    <div class="row"><span class="lbl">Landscape</span><div class="seg" id="s_land2"></div></div>
    <div class="row"><span class="lbl">Buildings</span><div class="seg" id="s_dens2"></div></div>
    <div class="row"><span class="lbl">Password (optional)</span><input id="roomPw" maxlength="16" autocomplete="off" placeholder="none"></div>
    <div class="row"><span class="lbl">Armor for everyone</span><select id="tierO"></select></div>
    <div class="row"><span class="lbl">Match length</span><select id="durO"><option value="60">1 minute</option><option value="120" selected>2 minutes</option><option value="180">3 minutes</option><option value="300">5 minutes</option></select></div>
    <button class="go" id="create">CREATE ROOM</button><button class="b" data-back>Back</button>
  </div>

  <div class="card" id="cJoin" hidden>
    <p class="kick">JOIN ROOM</p>
    <div id="rooms" style="max-height:260px;overflow-y:auto;touch-action:pan-y"></div>
    <button class="b" id="backJ">Back</button>
  </div>

  <div class="card" id="cPw" hidden><p class="kick">PRIVATE ROOM</p><div class="row"><span class="lbl">Password</span><input id="pwIn" maxlength="16" autocomplete="off"></div><button class="go" id="pwOk">JOIN</button><button class="b" id="pwBack">Back</button></div>

  <div class="card" id="lobby" hidden>
    <p class="kick">ROOM LOBBY</p><h1 id="rc" style="font-size:clamp(26px,8vw,38px);overflow-wrap:anywhere">ROOM</h1>
    <div id="tags"></div>
    <div class="row"><span class="lbl">Landscape (host sets)</span><select id="rland"></select></div>
    <div class="row"><span class="lbl">Mode (host sets)</span><select id="rmode"><option value="ffa">Free for all</option><option value="tdm">Team deathmatch</option></select></div><div class="row"><span class="lbl">Match length (host sets)</span><select id="rdur"><option value="60">1 minute</option><option value="120">2 minutes</option><option value="180">3 minutes</option><option value="300">5 minutes</option></select></div>
    <button class="go" id="ready">I'M READY</button><button class="b" id="lv2">Leave room</button><div class="g2"><button class="b" id="addBot" hidden>+ Add bot</button><button class="b" id="rmBot" hidden>- Remove bot</button></div>
    <p id="note" class="small">Waiting for another pilot…</p>
    <p class="kick" style="margin-top:12px">ROOM CHAT</p><div class="rlog" id="lobLog"></div>
    <form class="rform" id="lobForm"><input id="lobText" maxlength="180" placeholder="Say something…" autocomplete="off" aria-label="Room chat message"><button type="submit">SEND</button></form>
  </div>

  <div class="card" id="setC" hidden>
    <p class="kick">SETTINGS</p>
    <p class="small">Keyboard: WASD move · Space or click fire · F rocket · Shift dash · E overdrive · Q/R or right-drag turn camera · scroll zoom. Touch: drag left to move, hold FIRE and drag to aim, tap ROCKET, drag the right side to look around.</p>
    <div class="row"><span class="lbl">Music</span><div class="seg" id="s_mus"></div></div>
    <div class="row"><span class="lbl">Sound volume</span><input type="range" id="s_vol" min="0" max="1" step=".05"></div>
    <div class="row"><span class="lbl">Camera turn speed</span><input type="range" id="s_sens" min=".4" max="2.5" step=".1"></div>
    <div class="row"><span class="lbl">Fire button size</span><div class="seg" id="s_fs"></div></div>
    <div class="row"><span class="lbl">Camera</span><div class="seg" id="s_cam"></div></div>
    <div class="row"><span class="lbl">Fire button opacity</span><input type="range" id="s_fo" min=".3" max="1" step=".05"></div>
    <div class="row"><span class="lbl">Badge</span><select id="iconSel"></select></div>
    <p class="small">Gamepad: left stick move · right stick aim · A or RT fire · X or LB rocket · B or RB dash · Y overdrive.</p>
    <button class="b" data-back>Back</button>
  </div>

  <div class="card" id="shopC" hidden>
    <p class="kick">HANGAR</p>
    <p id="coinLine"></p><p id="saveInd" hidden class="small"><span class="spin"></span>Saving…</p>
    <div class="seg"><button id="tArm" aria-pressed="true">Armor</button><button id="tCol" aria-pressed="false">Paint</button><button id="tGear" aria-pressed="false">Gear</button></div>
    <p id="shopMsg" class="small" style="min-height:1.3em"></p>
    <div id="shopList"></div>
    <button class="b" data-back>Back</button>
  </div>

  <div class="card" id="socC" hidden>
    <p class="kick">YOUR ONLINE STATS</p>
    <div class="stg"><div><b id="sP">0</b><span>Played</span></div><div><b id="sW">0</b><span>Wins</span></div><div><b id="sL">0</b><span>Losses</span></div><div><b id="sD">0</b><span>Draws</span></div><div><b id="sK">0</b><span>Kills</span></div></div>
    <p class="small">Best campaign score: <b id="sB">0</b></p><p class="small" id="sCamp"></p><p class="kick" style="margin-top:14px">DAILY MISSIONS</p><div id="dm"></div>
    <p class="kick" style="margin-top:14px">ONLINE LEADERBOARD</p>
    <div class="seg" id="lbTabs" style="margin-bottom:6px"></div><div id="lead"><div class="li"><span class="spin"></span>Loading…</div></div>
    <p class="kick" style="margin-top:14px">LOBBY CHAT <span style="opacity:.6;letter-spacing:.05em">(messages vanish after 5 min)</span></p>
    <div class="rlog" id="chatLog" style="height:150px"></div>
    <form class="rform" id="chatForm"><input id="chatText" maxlength="180" placeholder="Say something…" autocomplete="off" aria-label="Chat message"><button type="submit">SEND</button></form>
    <p id="chatHint" class="small" style="margin:6px 0 0"></p>
    <button class="b" data-back>Back</button>
  </div>
</div>

<div id="goPop" class="ov" hidden style="z-index:20;background:rgba(3,6,16,.55);pointer-events:none"><div class="card" style="text-align:center"><p class="kick">MATCH STARTING</p><h1 id="goN">5</h1><div id="goL"></div></div></div>
<div id="end" class="ov" hidden><div class="card" style="text-align:center"><p class="kick" id="eK">MISSION OVER</p><h1 id="eT"></h1><div id="eL"></div><p id="eR" style="color:var(--yl)"></p><div id="endChat" hidden><div class="rlog" id="endLog" style="height:110px;margin-top:10px"></div><form class="rform" id="endForm"><input id="endText" maxlength="180" placeholder="Say something…" autocomplete="off" aria-label="Chat message"><button type="submit">SEND</button></form></div><button class="go" id="again">PLAY AGAIN</button><button class="b" id="eLeave">Main menu</button></div></div>
<div id="pauseOv" class="ov" hidden style="z-index:25"><div class="card" style="text-align:center"><p class="kick">PAUSED</p><h1>PAUSED</h1><button class="go" id="resume">RESUME</button><button class="b" id="quit">Quit to menu</button></div></div>
<div id="rotPop" class="ov" hidden style="z-index:40;background:rgba(3,6,16,.9)" role="alertdialog" aria-modal="true" aria-labelledby="rotT"><div class="card" style="text-align:center"><p class="kick">SCREEN</p><h1 id="rotT" style="font-size:clamp(28px,8vw,42px)">LANDSCAPE VIEW</h1><p id="rotTxt">This game plays in landscape. Turn your phone sideways, or tap OK to switch the screen to landscape view. The game continues when your screen is landscape.</p><button class="go" id="rotOk">OK</button></div></div>
<div id="toast" class="panel" hidden></div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script><script src="mech-db.js?v=1"></script><script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<script>
(function(){
'use strict';
const $=id=>document.getElementById(id),R=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),lerpA=(a,b,t)=>a+wrap(b-a)*Math.min(1,t);
const hx=n=>'#'+((n>>>0)&0xffffff).toString(16).padStart(6,'0');
const show=i=>{$(i).hidden=false},hide=i=>{$(i).hidden=true};
if(typeof THREE==='undefined'){$('home').innerHTML='<p>The 3D engine could not load. Check your connection and reload.</p>';return}
const T=THREE,V=new T.Vector3();
/* ================= storage helpers, settings, stats ================= */
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const ST=Object.assign({diff:1,land:'city',dens:.15,vol:.5,music:true,sens:1,fs:'m',snd:true,cam:'c',fo:1},ls.get('vsMechSet',{}));
const saveS=()=>ls.set('vsMechSet',ST);
const STATS=Object.assign({played:0,wins:0,losses:0,draws:0,kills:0,best:0,ow:0,cp:0,cw:0,ck:0},ls.get('vsMechStats',{}));
function saveStats(){ls.set('vsMechStats',STATS);$('sP').textContent=STATS.played;$('sW').textContent=STATS.wins;$('sL').textContent=STATS.losses;$('sD').textContent=STATS.draws;$('sK').textContent=STATS.kills;$('sB').textContent=STATS.best;{const e=$('sCamp');if(e)e.textContent='Campaign: '+STATS.cp+' played · '+STATS.cw+' won · '+STATS.ck+' hostiles destroyed'}updHome()}
function recordOnce(id){const ids=ls.get('vsMechRec',{});if(ids[id])return false;ids[id]=1;const k=Object.keys(ids);if(k.length>300)delete ids[k[0]];ls.set('vsMechRec',ids);return true}

/* shared profile (read by the VitalStar index): wallets/{uid}/game/profile */
const WT=[0,25,55,100,150,210,280,360,450,550,660,780,910,1050,1200,1360,1530,1710,1900,2100];
const ICONS=['🔰','🥉','🥈','🥇','🛡️','⚔️','🎖️','🏅','💥','🦅','🦂','🐍','🦁','🐺','🔥','⚡','💎','👑','☄️','🌟'];
let xp=ls.get('vsMechXP',0),profRef=null,profOff=null,profLoaded=false,profPick='',profExists=false,profCreateCoins=0,profUid=null,baseP=null;
const pLvl=()=>{let l=1;for(let i=1;i<WT.length;i++)if(STATS.ow>=WT[i])l=i+1;return l};
const pIcon=()=>{const i=ICONS.indexOf(profPick);return i>=0&&i<pLvl()?profPick:ICONS[Math.min(pLvl(),ICONS.length)-1]};
function pushProfile(){if(!profRef||!profLoaded)return;const FV=firebase.firestore.FieldValue,o={mech:{xp,ow:STATS.ow,played:STATS.played,wins:STATS.wins,losses:STATS.losses,draws:STATS.draws,kills:STATS.kills,cp:STATS.cp,cw:STATS.cw,ck:STATS.ck,daily:getDaily()},name:myName,updated:FV.serverTimestamp()};
/* coins: the shared profile is the wallet. Send only the CHANGE since the last sync, so Tank, Mech and the index all add to the same balance */
o.level=pLvl();o.icon=pIcon();if(profPick)o.iconPick=profPick;if(!profExists)o.coins=profCreateCoins;else if(shopLoaded&&baseP!=null&&SHOP.coins!==baseP){o.coins=FV.increment(SHOP.coins-baseP);baseP=SHOP.coins}
profRef.set(o,{merge:true}).catch(()=>{});
if(profUid){const m={played:STATS.played,wins:STATS.wins,best:STATS.best,playerName:myName,updatedAt:FV.serverTimestamp()};if(shopLoaded&&baseP!=null)m.coins=SHOP.coins;fsdb.collection('users').doc(profUid).collection('gameStats').doc('summary').set(m,{merge:true}).catch(()=>{})}}
function loadProfile(uid){if(!fsdb)return;if(profOff){profOff();profOff=null}profLoaded=false;baseP=null;profUid=uid;profRef=fsdb.collection('wallets').doc(uid).collection('game').doc('profile');
/* the index page keeps its own summary (played / wins / coins / best): merge it so both show the same record */
const sumP=fsdb.collection('users').doc(uid).collection('gameStats').doc('summary').get().then(x=>x.exists?x.data():{}).catch(()=>({}));
sumP.then(v=>{[['played',v.played],['wins',v.wins],['best',v.best]].forEach(([k,n])=>{n=Number(n)||0;if(n>STATS[k])STATS[k]=Math.floor(n)});saveStats()});
profOff=profRef.onSnapshot(sn=>{const p=sn.exists?sn.data():null;profLoaded=true;profExists=!!p;
if(p){const s=p.mech||{};if(typeof s.xp==='number'&&s.xp>xp)xp=s.xp;['played','wins','losses','draws','kills','ow','cp','cw','ck'].forEach(k=>{const v=s[k];if(typeof v==='number'&&v>STATS[k])STATS[k]=Math.floor(v)});profPick=typeof p.iconPick==='string'?p.iconPick:'';ls.set('vsMechXP',xp);if(s.daily&&s.daily.day===new Date().toDateString()&&Array.isArray(s.daily.m)){const D=getDaily();let ch=0;D.m.forEach((m,i)=>{const r=s.daily.m[i];if(!r||r.t!==m.t)return;if(r.done&&!m.done){m.done=1;m.g=m.n;ch=1}else if(!m.done&&r.g>m.g){m.g=r.g;ch=1}});if(ch){ls.set('vsMechDaily',D);renderMissions()}}
if(typeof p.coins==='number'){const rc=Math.max(0,Math.floor(p.coins));SHOP.coins=baseP==null?rc:Math.max(0,rc+(SHOP.coins-baseP));baseP=rc;updShop();if(pendCoins&&shopLoaded){SHOP.coins+=pendCoins;pendCoins=0;saveShop()}}
saveStats()}
else{(async()=>{let c=0;try{const t=await fsdb.collection('wallets').doc(uid).collection('game').doc('tank').get();if(t.exists&&typeof t.data().coins==='number')c=Math.max(0,Math.floor(t.data().coins))}catch(e){}
try{const v=await sumP;c=Math.max(c,Math.floor(Number(v.coins)||0))}catch(e){}profCreateCoins=c;await nameReady;if(!profExists)pushProfile()})()}},()=>{})}
const DF=()=>[{hp:.6,sp:.8,dmg:.6,n:.7},{hp:1,sp:1,dmg:1,n:1},{hp:1.5,sp:1.2,dmg:1.5,n:1.3}][ST.diff]||{hp:1,sp:1,dmg:1,n:1};
/* ================= hangar: armor + paint, saved in Firestore wallets/{uid}/game/mech ================= */
const COLS=[['cyan','Cyan',0x22ffff,0],['lime','Lime',0x9ad43a,3],['orange','Orange',0xe8742a,3],['violet','Violet',0xa855f7,4],['pink','Pink',0xff4fa8,5],['crimson','Crimson',0xd8323a,5],['sky','Sky',0x5aa0d8,5],['snow','Snow',0xe6ecef,6],['stealth','Stealth',0x4a5060,6],['gold','Gold',0xe6b830,10]];
const ARMC=[0,50,100,150,220,300,400,520,650,800,1000],TN=['Rookie','Scout','Trooper','Ranger','Guardian','Vanguard','Striker','Titan','Warlord','Overlord','Supreme'];
const SHOP={coins:0,arm:0,use:0,col:'cyan',own:{cyan:1}};
/* mech tiers 0..10: size 1x-2x, strength 1x-3x, speed 1x-1.4x, fire rate 1x-1.7x, damage and rocket size 1x-2x */
const tier=n=>clamp(n|0,0,10),sizeM=n=>1+.1*tier(n),strM=n=>1+.2*tier(n),spdM=n=>1+.04*tier(n),fireM=n=>1+.07*tier(n),dmgM=n=>1+.1*tier(n),hitR=n=>2.2*sizeM(n),RCD=3;
let useArm=-1;const myCol=()=>(COLS.find(c=>c[0]===SHOP.col)||COLS[0])[2],armLv=()=>useArm>=0?useArm:SHOP.use,camP0=()=>ST.cam==='o'?1.25:.83;
let shopRef=null,shopOff=null,shopLoaded=false,pendCoins=0,saving=0,shopTab='arm';
const UPS=[['uf','Fire rate','-6% cooldown'],['ud','Damage','+20% damage'],['uc','Dash cooldown','-8% cooldown']],UPC=[40,80,140,220,320],WPS=[['rifle','Rifle','Default',0],['shotgun','Shotgun','5 pellets, 0.8x damage each',150],['minigun','Minigun','Rapid fire, 0.6x damage each',250]],WD={rifle:1,shotgun:.8,minigun:.6};
const upg=k=>(+SHOP.own[k])||0,wsel=()=>{const w=SHOP.own.w;return w&&(w==='rifle'||SHOP.own['w_'+w])?w:'rifle'};
function updShop(){const cn=$('coinN');cn.classList.toggle('sk',!shopLoaded);cn.textContent=shopLoaded?SHOP.coins:'Loading';if(!$('shopC').hidden)renderShop();updHome()}
function applyShop(v){Object.assign(SHOP,{coins:Math.max(0,Math.floor(+v.coins||0)),arm:tier(+v.arm),use:Math.min(tier(+(v.use!=null?v.use:v.arm)),tier(+v.arm)),col:v.col||'cyan',own:Object.assign({cyan:1},v.own||{})})}
function updSave(){$('saveInd').hidden=!saving;document.querySelectorAll('#shopList button').forEach(b=>b.classList.toggle('ld',saving>0))}
function pushShop(){if(!shopLoaded||!shopRef)return;saving++;updSave();shopRef.set({arm:SHOP.arm,use:SHOP.use,col:SHOP.col,own:SHOP.own,updated:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).catch(e=>toast('Could not save coins: '+e.message)).finally(()=>{saving--;updSave()})}
function saveShop(){updShop();pushShop();pushProfile()}
function loadShop(uid){if(!fsdb)return;if(shopOff){shopOff();shopOff=null}shopLoaded=false;shopRef=fsdb.collection('wallets').doc(uid).collection('game').doc('mech');
shopOff=shopRef.onSnapshot(snap=>{const v=snap.exists?snap.data():null,keep=SHOP.coins;applyShop(v||{});if(baseP!=null)SHOP.coins=keep;shopLoaded=true;if(pendCoins&&baseP!=null){SHOP.coins+=pendCoins;pendCoins=0;saveShop()}updShop();if(phase==='idle'||phase==='lobby')makeShow()},e=>toast('Could not load your coins: '+e.message))}
function addCoins(n){if(!n)return;if(shopLoaded&&baseP!=null){for(let r=n;r>0;r-=50){SHOP.coins+=Math.min(50,r);saveShop()}}else pendCoins+=n}
/* ================= firebase ================= */
const CFG={apiKey:'AIzaSyAvkpeMcgoJ6k7n_VergJnqvDNjgi681lc',authDomain:'vitalstargames.firebaseapp.com',databaseURL:'https://vitalstargames-default-rtdb.firebaseio.com',projectId:'vitalstargames',storageBucket:'vitalstargames.firebasestorage.app',messagingSenderId:'969606402370',appId:'1:969606402370:web:503ca884ac1b01f355b8db'};
let db=null,auth=null,fsdb=null,connected=false,off=0;
try{if(!firebase.apps.length)firebase.initializeApp(CFG);auth=firebase.auth();db=MechDatabase.create({endpoint:'https://mech-warrior.amehchristianc.workers.dev',auth});try{fsdb=firebase.firestore()}catch(e){}db.ref('.info/connected').on('value',s=>{connected=!!s.val();$('net').textContent=connected?'Online':'Reconnecting…'});db.ref('.info/serverTimeOffset').on('value',s=>{off=+s.val()||0})}catch(e){$('net').textContent='Online unavailable: '+(e&&e.message||e)}
const now=()=>Date.now()+off,TS=()=>MechDatabase.ServerValue.TIMESTAMP;
let myId=(()=>{let i=null;try{i=localStorage.getItem('vs_mech_pid')}catch(e){}if(!i){i='p'+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(36).padStart(2,'0')).join('');try{localStorage.setItem('vs_mech_pid',i)}catch(e){}}return i})();
let myName='VitalStar Pilot';const cl=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,14):'';
function profileName(d){if(!d||typeof d!=='object')return '';for(const k of ['fullName','fullname','full_name','displayName','display_name','name','username']){const v=cl(d[k]);if(v)return v}const f=cl(d.firstName||d.first_name||d.firstname);if(f)return f;for(const k of ['profile','user','personalInfo','personal_info','details','data']){const v=profileName(d[k]);if(v)return v}return ''}
async function syncName(u){if(!ref)myId=u.uid;let n=cl(u.displayName);if(db&&!n)for(const p of ['users/','profiles/','userProfiles/']){try{const f=profileName((await db.ref(p+u.uid).once('value')).val());if(f){n=f;break}}catch(e){}}
if(!n&&fsdb){for(const c of ['users','profiles','userProfiles']){try{const s=await fsdb.collection(c).doc(u.uid).get();if(s.exists){const f=profileName(s.data());if(f){n=f;break}}}catch(e){}}}if(n)myName=n}
let nameDone;const nameReady=new Promise(r=>{nameDone=r});
function nameFin(){const a=$('autoName');a.classList.remove('sk');a.textContent=myName;nameDone();updHome()}
$('autoName').classList.add('sk');$('autoName').textContent='Loading name';setTimeout(nameFin,5000);if(!auth)nameFin();
if(auth)auth.onAuthStateChanged(u=>{if(u){loadShop(u.uid);loadProfile(u.uid);syncName(u).catch(()=>{}).finally(nameFin)}else auth.signInAnonymously().catch(e=>{$('net').textContent='Sign-in failed: '+e.message;nameFin()})});
function toast(s){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{t.hidden=true},3200)}
function authReady(){return new Promise(r=>{if(!auth||auth.currentUser)return r();const u=auth.onAuthStateChanged(x=>{if(x){u();r()}});setTimeout(r,6000)})}
function withLoad(b,fn){return async(...a)=>{if(b.classList.contains('ld'))return;b.classList.add('ld');b.disabled=true;try{return await fn(...a)}finally{b.classList.remove('ld');b.disabled=false}}}
let wl=null;async function setWake(on){try{if(on){if(!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}}else if(wl){const w=wl;wl=null;await w.release()}}catch(e){wl=null}}
/* ================= scene ================= */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const scn=new T.Scene();scn.background=new T.Color(0x070b18);scn.fog=new T.FogExp2(0x070b18,.0035);
const cam=new T.PerspectiveCamera(55,1,.5,600);
function rs(){ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?72:55;cam.updateProjectionMatrix()}addEventListener('resize',rs);rs();
scn.add(new T.HemisphereLight(0x7799ff,0x0a0a14,.8));
const sun=new T.DirectionalLight(0xffffff,.9);sun.position.set(18,40,12);sun.castShadow=true;sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?512:1024);{const c=sun.shadow.camera;c.left=c.bottom=-38;c.right=c.top=38;c.far=100}scn.add(sun,sun.target);
const pLight=new T.PointLight(0x33ffff,0,16);scn.add(pLight);const mzl=new T.PointLight(0xffcc66,0,22);scn.add(mzl);
{const p=[];for(let i=0;i<400;i++){const a=R(0,6.28),e=R(.1,1.2),r=450;p.push(Math.cos(a)*r,Math.sin(e)*r+10,Math.sin(a)*r)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));scn.add(new T.Points(g,new T.PointsMaterial({color:0xaaccff,size:2.2,fog:false})))}
/* seeded random so every online player builds the identical city */
let sd=1;const sr=()=>(sd=sd*16807%2147483647)/2147483647;const seedSet=n=>{sd=(Math.abs(Math.floor(n))%2147483646)+1};
function hashStr(s){let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h}
const LAND={city:{bg:0x070b18,gr:0x0f141f,grid:0x8a7a2a,h:[.55,.7],s:.25,l:[.1,.18],win:1,cap:[0x22ddff,0xff44aa,0xffcc33],wall:0x0a5a7a},
desert:{bg:0x3a2412,gr:0x6b4f2e,grid:0x9a7a4a,h:[.06,.1],s:.45,l:[.25,.35],win:0,cap:[0xffaa33,0xff7733,0xffdd66],wall:0x8a4a1a},
snow:{bg:0x16243a,gr:0xaab8cc,grid:0x6a8ab0,h:[.55,.6],s:.2,l:[.6,.8],win:0,cap:[0x88ddff,0xffffff,0x66aaff],wall:0x3a6a9a},
volcano:{bg:0x140505,gr:0x1c0f0d,grid:0xff4400,h:[0,.04],s:.5,l:[.1,.18],win:1,cap:[0xff4400,0xff8800,0xffcc00],wall:0xaa2a0a}};
const LANDS=[['City','city'],['Desert','desert'],['Snow','snow'],['Volcano','volcano']];
const winT={},bmap=new Map();let cityG=null,cityKey='';
const wc=document.createElement('canvas');wc.width=wc.height=64;{const x=wc.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,64,64);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(Math.random()<.65){x.fillStyle=['#8ff','#ffd27a','#fff'][(i+j)%3];x.fillRect(i*16+3,j*16+4,10,8)}}
const wt=new T.CanvasTexture(wc);wt.wrapS=wt.wrapT=T.RepeatWrapping;
function buildCity(land,dens,seed){const key=land+'|'+dens+'|'+seed;if(key===cityKey&&cityG)return;cityKey=key;
if(cityG){scn.remove(cityG);cityG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}cityG=new T.Group();scn.add(cityG);bmap.clear();seedSet(seed*7919+13);
const L=LAND[land]||LAND.city,bgc=new T.Color(L.bg);scn.background=bgc;scn.fog.color=bgc;
const ground=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshStandardMaterial({color:L.gr,metalness:.4,roughness:.7}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;cityG.add(ground);
const grid=new T.GridHelper(360,15,L.grid,L.grid);grid.material.transparent=true;grid.material.opacity=.35;grid.position.y=.03;cityG.add(grid);
const neon=L.cap.map(c=>new T.MeshBasicMaterial({color:c}));
for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){const skip=sr()>dens;if((!i&&!j)||skip)continue;const h=(7+sr()*19)*(Math.hypot(i,j)<2.5?1.4:1);let t=null;if(L.win){const rows=Math.max(1,Math.round(h/5));t=winT[rows];if(!t){t=winT[rows]=wt.clone();t.needsUpdate=true;t.repeat.set(2,rows)}}
const mt=new T.MeshStandardMaterial(Object.assign({color:new T.Color().setHSL(L.h[0]+sr()*(L.h[1]-L.h[0]),L.s,L.l[0]+sr()*(L.l[1]-L.l[0])),metalness:.5,roughness:.5},t?{emissive:0xffffff,emissiveMap:t,map:t,emissiveIntensity:.9}:{}));
const b=new T.Mesh(new T.BoxGeometry(14,h,14),mt);b.position.set(i*24,h/2,j*24);b.castShadow=b.receiveShadow=true;cityG.add(b);const bE={b,c:null,hp:18,h};bmap.set(i+','+j,bE);
const c=new T.Mesh(new T.BoxGeometry(14.4,.5,14.4),neon[(i+j+11)%3]);c.position.set(i*24,h+.2,j*24);cityG.add(c);bE.c=c}
const wm=new T.MeshStandardMaterial({color:0x10304a,emissive:L.wall,transparent:true,opacity:.04,depthWrite:false});
for(const[w,d,x,z]of[[290,2,0,138],[290,2,0,-138],[2,290,138,0],[2,290,-138,0]]){const m=new T.Mesh(new T.BoxGeometry(w,16,d),wm);m.position.set(x,8,z);cityG.add(m)}
const ln=new T.MeshBasicMaterial({color:L.cap[0]});
for(const[w,d,x,z]of[[258,.6,0,128],[258,.6,0,-128],[.6,258,128,0],[.6,258,-128,0]]){const m=new T.Mesh(new T.BoxGeometry(w,.15,d),ln);m.position.set(x,.1,z);cityG.add(m)}}
function coll(p,r){const i=Math.round(p.x/24),j=Math.round(p.z/24);if(!bmap.has(i+','+j))return;const dx=p.x-i*24,dz=p.z-j*24,l=7+r;if(Math.abs(dx)<l&&Math.abs(dz)<l){if(l-Math.abs(dx)<l-Math.abs(dz))p.x=i*24+(dx<0?-l:l);else p.z=j*24+(dz<0?-l:l)}}
function dmgB(p,d){if(mode!=='camp'||!cityG)return;const i=Math.round(p.x/24),j=Math.round(p.z/24),e=bmap.get(i+','+j);if(!e||Math.abs(p.x-i*24)>=7||Math.abs(p.z-j*24)>=7)return;e.hp-=d;try{e.b.material.color.offsetHSL(0,0,-.006)}catch(_){}
if(e.hp>0)return;bmap.delete(i+','+j);const x=i*24,z=j*24;cityG.remove(e.b);if(e.c)cityG.remove(e.c);e.b.geometry.dispose();if(e.b.material)e.b.material.dispose();if(e.c)e.c.geometry.dispose();
for(let k=0;k<4;k++)burst(x+R(-6,6),R(2,e.h),z+R(-6,6),0xffaa55,12,14);burst(x,e.h/2,z,0x888888,26,10);fx(x,3,z,0xff9944,14,.8);fx(x,.1,z,0xffdd88,22,.7,1);shake=Math.max(shake,1.4);sfx('boom')}
function hitB(p){const i=Math.round(p.x/24),j=Math.round(p.z/24);return bmap.has(i+','+j)&&Math.abs(p.x-i*24)<7&&Math.abs(p.z-j*24)<7}
/* ================= mech model ================= */
/* one design per tier: w/h/d torso, t torso style, hd head, lg legs, sh shoulders, g barrels per arm, bk backpack */
const MS=[
{w:1.2,h:.8,d:.9,t:'box',hd:'cyclops',lg:'thin',sh:0,g:1,bk:0},
{w:1.3,h:.9,d:1.1,t:'wedge',hd:'visor',lg:'back',sh:0,g:1,bk:'antenna'},
{w:1.6,h:1.1,d:1.1,t:'box',hd:'visor',lg:'std',sh:'box',g:1,bk:'jets'},
{w:1.5,h:1.2,d:1.1,t:'round',hd:'dome',lg:'back',sh:'fin',g:1,bk:'jets'},
{w:2.0,h:1.2,d:1.3,t:'hex',hd:'visor',lg:'heavy',sh:'shield',g:1,bk:0},
{w:1.7,h:1.3,d:1.2,t:'wedge',hd:'horn',lg:'std',sh:'pods',g:2,bk:'jets'},
{w:1.6,h:1.0,d:1.6,t:'wedge',hd:'cyclops',lg:'back',sh:'spike',g:2,bk:'wings'},
{w:2.3,h:1.5,d:1.4,t:'box',hd:'dome',lg:'heavy',sh:'box',g:2,bk:'cannon'},
{w:2.0,h:1.4,d:1.4,t:'hex',hd:'horn',lg:'heavy',sh:'spike',g:2,bk:'wings'},
{w:2.4,h:1.5,d:1.5,t:'round',hd:'horn',lg:'heavy',sh:'pods',g:2,bk:'cannon'},
{w:2.5,h:1.6,d:1.6,t:'hex',hd:'crown',lg:'heavy',sh:'pods',g:3,bk:'wings',halo:1}];
const GEO={};
function merge(list){const pos=[],nor=[];for(const[geo,m]of list){const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m);const a=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<a.length;i++){pos.push(a[i]);nor.push(n[i])}g.dispose()}
const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return o}
function mechGeo(lv){if(GEO[lv])return GEO[lv];const S=MS[lv],P={hip:[{},{}],up:{}},tmp=new T.Object3D();
const add=(set,key,geo,x,y,z,rx,ry,rz)=>{tmp.position.set(x,y,z);tmp.rotation.set(rx||0,ry||0,rz||0);tmp.updateMatrix();(set[key]||(set[key]=[])).push([geo,tmp.matrix.clone()])};
const B=(x,y,z)=>new T.BoxGeometry(x,y,z),C=(a,b,h,n)=>new T.CylinderGeometry(a,b,h,n||8),K=(r,h,n)=>new T.ConeGeometry(r,h,n||6),H=Math.PI/2,U=P.up,{w,h,d}=S,cy=2.2+h/2,top=2.2+h,ax=w/2+.4;
/* legs */
for(const L of P.hip){const k=S.lg;
if(k==='thin'){add(L,'body',C(.17,.14,1,8),0,-.5,0);add(L,'acc',new T.SphereGeometry(.22,8,6),0,-1,0);add(L,'dark',C(.13,.17,.9,8),0,-1.4,0);add(L,'body',B(.55,.2,.9),0,-1.8,.2)}
else if(k==='back'){add(L,'body',B(.42,1.1,.5),0,-.45,-.28,.55);add(L,'acc',B(.5,.35,.5),0,-.92,-.55);add(L,'dark',B(.32,1.15,.4),0,-1.37,-.2,-.62);add(L,'body',B(.6,.22,1.25),0,-1.79,.35);add(L,'glow',B(.1,.35,.1),0,-.9,-.83)}
else{const f=k==='heavy'?1.45:1;add(L,'body',B(.55*f,1,.65*f),0,-.5,0);add(L,'acc',B(.6*f,.3,.7*f),0,-.1,.05);add(L,'dark',B(.45*f,.9,.55*f),0,-1.4,.15);add(L,'body',B(.8*f,.28,1.2*f),0,-1.82,.28);add(L,'glow',B(.1,.5,.1),0,-1.4,.15+.32*f);if(k==='heavy')add(L,'acc',B(.7,.5,.25),0,-1.15,.55)}}
/* torso */
add(U,'dark',B(w*.85,.4,d*.85),0,2.1,0);
if(S.t==='box')add(U,'body',B(w,h,d),0,cy,0);
else if(S.t==='hex')add(U,'body',C(w*.62,w*.48,h,6),0,cy,0);
else if(S.t==='round'){add(U,'body',new T.SphereGeometry(w*.55,12,8),0,cy,0);add(U,'dark',C(w*.57,w*.57,.18,14),0,cy,0)}
else{add(U,'body',C(w*.72,w*.42,h,4),0,cy,0,0,Math.PI/4);add(U,'body',K(w*.35,d*.8,4),0,cy,d*.55,H)}
add(U,'acc',B(w*.65,h*.45,.2),0,cy+.1,d*.52);add(U,'glow',B(w*.18,.18,.08),0,cy+.1,d*.52+.13);
/* head */
const hy=top+.28;
if(S.hd==='cyclops'){add(U,'body',C(.34,.4,.45),0,hy,.1);add(U,'glow',new T.SphereGeometry(.17,8,6),0,hy,.46)}
else if(S.hd==='dome'){add(U,'body',new T.SphereGeometry(.45,10,6,0,TAU,0,H),0,top,.1);add(U,'glow',B(.55,.12,.1),0,top+.18,.52)}
else{add(U,'body',B(.7,.5,.7),0,hy,.1);add(U,'glow',B(.55,.14,.1),0,hy,.5);
if(S.hd==='horn'||S.hd==='crown')for(const x of[-1,1])add(U,'acc',K(.1,.75),x*.33,hy+.5,.15,0,0,-x*.45);
if(S.hd==='crown')for(const x of[-1,0,1])add(U,'glow',K(.08,.6),x*.2,hy+.55,0)}
/* arms, guns, shoulders */
for(const x of[-1,1]){add(U,'dark',B(.42,.42,1.5),x*ax,2.4,.55);add(U,'acc',B(.55,.5,.6),x*ax,2.75,0);
for(let i=0;i<S.g;i++){const dy=S.g===1?0:S.g===2?(i?-.16:.16):(i-1)*.22;add(U,'body',C(.1,.1,1.1),x*ax,2.4+dy,1.75,H);add(U,'glow',C(.07,.07,.1),x*ax,2.4+dy,2.32,H)}
const sx=x*(w/2+.38),sy=top-.15;
if(S.sh==='box')add(U,'acc',B(.8,.65,1),sx,sy,0);
else if(S.sh==='fin'){add(U,'acc',B(.5,.4,.8),sx,sy,0);add(U,'acc',B(.1,.9,.7),sx+x*.2,sy+.5,-.15,-.4,0,-x*.35)}
else if(S.sh==='shield'){add(U,'acc',B(.2,1.5,1.4),sx+x*.35,sy-.3,.1,0,0,x*.12);add(U,'dark',B(.5,.5,.8),sx,sy,0)}
else if(S.sh==='pods'){add(U,'dark',B(.85,.75,1.15),sx,sy+.3,-.1);for(const px of[-.2,.2])for(const py of[-.17,.17])add(U,'glow',C(.11,.11,.1),sx+px,sy+.3+py,.5,H)}
else if(S.sh==='spike'){add(U,'acc',B(.7,.5,.9),sx,sy,0);for(const z of[-.28,.28])add(U,'body',K(.14,.7),sx+x*.15,sy+.55,z,0,0,-x*.35)}
/* backpack */
const bz=-d/2-.25;
if(S.bk==='jets'){add(U,'dark',C(.24,.3,.9),x*.45,cy,bz);add(U,'glow',C(.17,.1,.2),x*.45,cy-.55,bz)}
else if(S.bk==='wings'){add(U,'acc',B(1.6,.1,.6),x*(w/2+.55),top+.2,bz-.1,0,x*.3,x*.5);add(U,'glow',B(1.3,.05,.12),x*(w/2+.55),top+.1,bz-.4,0,x*.3,x*.5)}
else if(S.bk==='cannon'){add(U,'dark',C(.2,.26,1.9),x*.55,top+.35,-.5,H*.82);add(U,'glow',C(.14,.14,.1),x*.55,top+.62,.4,H*.82)}}
if(S.bk==='antenna'){add(U,'dark',B(.6,.6,.35),0,cy,-d/2-.2);add(U,'body',C(.03,.03,1.2),.3,top+.5,-d/2-.2);add(U,'glow',B(.12,.12,.12),.3,top+1.1,-d/2-.2)}
if(S.halo)add(U,'glow',new T.TorusGeometry(1.5,.07,6,28),0,top+1.35,0,H);
const done=set=>{const o={};for(const k in set)o[k]=merge(set[k]);return o};
return GEO[lv]={up:done(P.up),hip:P.hip.map(done)}}
/* s is the extra scale; arm picks the design. Campaign enemies pass their own design */
function mech(col,s,boss,arm){const lv=tier(arm),S=MS[lv],geo=mechGeo(lv),root=new T.Group(),up=new T.Group();root.add(up);const mats=[];
const M=(c,e=0,m=.7,r=.4)=>{const x=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,emissive:e,flatShading:true});x.userData.e=new T.Color(e).getHex();mats.push(x);return x};
const mt={body:M(0x2b3550),dark:M(0x161c2e),acc:M(col,new T.Color(col).multiplyScalar(.18),.5,.4),glow:new T.MeshBasicMaterial({color:col})};
const fill=(par,set)=>{for(const k in set){const q=new T.Mesh(set[k],mt[k]);q.castShadow=k!=='glow';par.add(q)}};
fill(up,geo.up);const legs=[],mz=[];
[-1,1].forEach((x,i)=>{const hip=new T.Group();hip.position.set(x*Math.max(.5,S.w*.36),1.9,0);root.add(hip);fill(hip,geo.hip[i]);legs.push(hip);
const o=new T.Object3D();o.position.set(x*(S.w/2+.4),2.4,2.4);up.add(o);mz.push(o)});
root.scale.setScalar(s);return{root,up,legs,mats,muzzles:mz}}
function label(n,col){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.font='700 34px system-ui,sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='#050914';x.fillStyle=hx(col);x.strokeText(n,128,44);x.fillText(n,128,44);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true,fog:false}));s.scale.set(7,1.75,1);s.renderOrder=12;return s}
/* menu showcase mech */
let showM=null;function makeShow(){if(showM)scn.remove(showM.root);showM=mech(myCol(),1.5*(1+.03*armLv()),false,armLv());showM.root.position.y=.6;showM.root.visible=phase==='idle'||phase==='lobby';scn.add(showM.root)}
const plat=new T.Group(),spin=new T.Group(),scanR=[];
{const flat=(c,o)=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,opacity:o,depthWrite:false});
const base=new T.Mesh(new T.CylinderGeometry(5.2,5.9,.55,48),new T.MeshStandardMaterial({color:0x18223c,metalness:.8,roughness:.35}));base.position.y=.28;base.receiveShadow=true;plat.add(base,spin);
[[4.5,4.75,0x19d3ff],[3.2,3.32,0xff9a2f],[5.0,5.08,0xa855f7]].forEach(([a,b,c])=>{const r=new T.Mesh(new T.RingGeometry(a,b,64).rotateX(-Math.PI/2),flat(c,.95));r.position.y=.58;plat.add(r)});
const bg=new T.BoxGeometry(.7,.18,.3),A=new T.MeshBasicMaterial({color:0xffb02e}),B=new T.MeshBasicMaterial({color:0x19d3ff});
for(let i=0;i<24;i++){const a=i/24*TAU,q=new T.Mesh(bg,i%2?A:B);q.position.set(Math.cos(a)*5.45,.5,Math.sin(a)*5.45);q.rotation.y=-a-Math.PI/2;spin.add(q)}
for(let i=0;i<3;i++){const r=new T.Mesh(new T.RingGeometry(3.7,3.82,48).rotateX(-Math.PI/2),flat(0x19d3ff,.5));plat.add(r);scanR.push(r)}
const pl=new T.PointLight(0x33ccff,1.6,26);pl.position.set(0,2,5);plat.add(pl)}
scn.add(plat);
let viewShop='';
function showcase(t){const on=!!showM&&showM.root.visible&&!(me&&phase!=='idle'&&phase!=='lobby');plat.visible=on;
const shop=on&&!$('shopC').hidden&&!$('menu').hidden,vk=shop?innerWidth+'x'+innerHeight:'';if(vk!==viewShop){viewShop=vk;if(shop)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.22,0,innerWidth,innerHeight);else cam.clearViewOffset()}
if(!on)return;spin.rotation.y=t/3500;showM.up.rotation.y=Math.sin(t/1400)*.35;showM.root.position.y=.6+Math.sin(t/700)*.05;
scanR.forEach((r,i)=>{const k=(t/2600+i/3)%1;r.position.y=.7+k*8.5;r.scale.setScalar(1-k*.25);r.material.opacity=.55*Math.sin(k*Math.PI)})}
/* homepage panels */
function updHome(){if(!$('hStats'))return;const u=armLv();$('hName').textContent=TN[u].toUpperCase();$('hSub').textContent='LV '+u+' · '+(u+1)+' / '+(SHOP.arm+1)+' unlocked';$('hPrev').disabled=$('hNext').disabled=SHOP.arm<1;
const box=$('hStats');box.replaceChildren();[['Size',sizeM(u),2],['Strength',strM(u),3],['Speed',spdM(u),1.4],['Fire rate',fireM(u),1.7],['Damage',dmgM(u),2]].forEach(([n,v,m])=>{const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('i'),f=document.createElement('u'),c=document.createElement('em');a.textContent=n;f.style.width=Math.round(v/m*100)+'%';b.append(f);c.textContent=+v.toFixed(2)+'x';d.append(a,b,c);box.append(d)});
const L=pLvl(),lo=WT[L-1],hi=WT[L];$('lvN').textContent=pIcon()+' Level '+L;$('lvBar').style.width=(hi==null?100:Math.round((STATS.ow-lo)/(hi-lo)*100))+'%';
const D=getDaily();$('hMis').textContent='Daily missions '+D.m.filter(m=>m.done).length+'/'+D.m.length}
function swapMech(step){if(!shopLoaded)return toast('Still loading your mechs…');const n=SHOP.arm+1;if(n<2)return;SHOP.use=(SHOP.use+step+n)%n;saveShop();makeShow();sfx('pick')}
/* ================= audio ================= */
let ac=null,mg=null,rvIn=null,muted=!ST.snd,step=0,nt=0,nb=null,eng=null;
function aInit(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});mg=ac.createGain();mg.gain.value=ST.vol*.7;const cp=ac.createDynamicsCompressor();cp.threshold.value=-22;cp.knee.value=20;cp.ratio.value=8;const og=ac.createGain();og.gain.value=.8;mg.connect(cp);cp.connect(og);og.connect(ac.destination);
const n=Math.floor(ac.sampleRate*.5),ib=ac.createBuffer(1,n,ac.sampleRate);for(let ch=0;ch<1;ch++){const d=ib.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}const rv=ac.createConvolver();rv.buffer=ib;rvIn=ac.createGain();rvIn.gain.value=.4;rvIn.connect(rv);rv.connect(mg);
nt=ac.currentTime+.1;setInterval(sched,25);engInit()}catch(e){ac=null}}if(ac&&ac.state==='suspended')ac.resume().catch(()=>{})}
function wet(g,w){if(!w||!rvIn)return;const s=ac.createGain();s.gain.value=w;g.connect(s);s.connect(rvIn)}
let av=0;function tn(f,t,d,ty,v,f2,w){if(!ac||av>20)return;av++;const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.001,t+d);o.onended=()=>{av--};o.connect(g);g.connect(mg);wet(g,w);o.start(t);o.stop(t+d+.02)}
function ns(t,d,v,hp,w){if(!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}if(av>20)return;av++;const s=ac.createBufferSource();s.buffer=nb;s.onended=()=>{av--};const f=ac.createBiquadFilter();f.type=hp>2000?'highpass':'lowpass';f.frequency.value=hp;const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(mg);wet(g,w);s.start(t);s.stop(t+d)}
function engInit(){if(eng||!ac)return;const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o2.type='square';o.frequency.value=46;o2.frequency.value=23;f.type='lowpass';f.frequency.value=240;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(mg);o.start();o2.start();eng={o,o2,g,f}}
let engT=0;function engUpd(){if(!eng||!ac)return;const nw=performance.now();if(nw-engT<100)return;engT=nw;const on=!muted&&!paused&&phase==='play'&&me&&!me.dead&&ac.state==='running',sp=on?Math.min(1,Math.hypot(me.vx,me.vz)/30):0,t=ac.currentTime;eng.g.gain.setTargetAtTime(on?.03+.05*sp:0,t,.1);eng.o.frequency.setTargetAtTime(46+sp*50,t,.1);eng.o2.frequency.setTargetAtTime(23+sp*25,t,.1);eng.f.frequency.setTargetAtTime(220+sp*500,t,.1)}
/* sound set: heavy synthwave mech weapons with a short reverb tail */
const SF={shoot(){const t=ac.currentTime,j=R(.94,1.06);tn(1100*j,t,.08,'sawtooth',.16,180);tn(95*j,t,.14,'square',.16,38);ns(t,.05,.22,5800)},
ric(){const t=ac.currentTime;ns(t,.06,.12,5200);tn(R(2800,3600),t,.16,'triangle',.05,1200,.2)},
far(){const t=ac.currentTime;tn(520,t,.07,'sawtooth',.05,140);ns(t,.1,.07,1800)},
boom(){const t=ac.currentTime;ns(t,.8,.55,420,.35);tn(90,t,.6,'sawtooth',.32,26,.2);tn(48,t,.7,'sine',.5,20)},
hurt(){const t=ac.currentTime;tn(240,t,.3,'square',.2,55);ns(t,.18,.3,2200)},
dash(){const t=ac.currentTime;ns(t,.3,.25,3000,.2);tn(220,t,.25,'triangle',.18,1100,.2)},
over(){const t=ac.currentTime;[0,4,7,12].forEach((n,i)=>tn(110*Math.pow(2,n/12),t+i*.07,1,'sawtooth',.16,440*Math.pow(2,n/12),.35));ns(t,.9,.4,300,.3)},
pick(){const t=ac.currentTime;tn(740,t,.1,'triangle',.12,0,.2);tn(1110,t+.07,.18,'triangle',.12,0,.25)},
wave(){const t=ac.currentTime;[0,.2,.4].forEach((d,i)=>tn(180+i*90,t+d,.35,'sawtooth',.14,360+i*90,.3))},
win(){const t=ac.currentTime;[0,3,7,12,15,19].forEach((n,i)=>tn(330*Math.pow(2,n/12),t+i*.14,.55,'triangle',.16,0,.4))},
tick(){tn(880,ac.currentTime,.07,'square',.1,0,.15)},
ui(){tn(1500,ac.currentTime,.04,'triangle',.07)},
step(){const t=ac.currentTime;tn(70,t,.1,'sine',.22,35);ns(t,.05,.08,500)}};
const sT={};function sfx(n){if(ac&&!muted&&ac.state==='running'&&SF[n]){if(n==='ric'||n==='far'||n==='step'||n==='ui'||n==='shoot'||n==='boom'){const t=performance.now();if(t-(sT[n]||0)<(n==='step'?140:n==='shoot'?55:n==='boom'?90:70))return;sT[n]=t}SF[n]()}}
document.addEventListener('pointerdown',e=>{if(e.target&&e.target.closest&&e.target.closest('button'))sfx('ui')},{capture:true,passive:true});
const pent=[0,3,5,7,10,12,15],bassN=[0,0,7,5,0,0,10,8],MROOT=[45,41,48,43],MIV=[[0,3,7],[0,4,7],[0,4,7],[0,4,7]],MARP=[0,7,12,7,0,7,12,15];
function sched(){if(!ac||ac.state!=='running'||muted||!ST.music)return;const g=phase==='play'||phase==='count',m=phase==='idle'||phase==='lobby'||phase==='over';if(!g&&!m)return;if(g!==sched.g){sched.g=g;step=0}if(nt<ac.currentTime)nt=ac.currentTime;const f=n=>440*Math.pow(2,(n-69)/12);
if(g){const bpm=140+Math.min(S?S.wave:1,4)*10,sp=60/bpm/4;
while(nt<ac.currentTime+.15){const k=step%16,b=bassN[Math.floor(step/16)%8];
if(k%4===0)tn(150,nt,.15,'sine',.5,40);if(k===4||k===12)ns(nt,.12,.25,1200);if(k%2===0)ns(nt,.04,.12,7000);
tn(f(36+b+(k%4===2?12:0)),nt,sp*.9,'sawtooth',.1);
if(k%2===1||Math.random()<.4)tn(f(60+b+pent[Math.floor(Math.random()*7)]+(Math.random()<.2?12:0)),nt,sp*1.5,'square',.045,0,.25);
nt+=sp;step++}}
else{const sp=60/96/4;
while(nt<ac.currentTime+.15){const k=step%16,bar=Math.floor(step/16)%4,r=MROOT[bar];
if(k===0)MIV[bar].forEach(iv=>tn(f(r+12+iv),nt,sp*15,'sawtooth',.028,0,.5));
if(k%8===0)tn(120,nt,.14,'sine',.22,40);if(k%4===2)ns(nt,.03,.05,7500);
if(k%4===0)tn(f(r),nt,sp*3,'sawtooth',.07);
if(k%2===0)tn(f(r+24+MARP[(k/2)%8]),nt,sp*1.8,'square',.026,0,.4);
nt+=sp;step++}}}
/* ================= game state ================= */
let shots=0,hitsN=0,streak=0,bestS=0,hitM=0;const dmgArr=[];
let mode='home',phase='idle',paused=false,pT=0,me=null,S=null,ref=null,R_=null,unsubs=[],runId=0;
let startT=0,endT=0,dur=120,lastN=-1,shake=0,slow=0,hitF=0,gT=0,sendT=0,fireH=false,camYaw=0,camPit=.83,camDist=28;
const aimRay=new T.Raycaster(),aimNdc=new T.Vector2(),aimPl=new T.Plane(new T.Vector3(0,1,0),-2.3),aimV=new T.Vector3(),AQ={x:0,z:0};let mouseOn=false,mouseX=0,mouseY=0;
const keys={},RP={},bl=[],eb=[],pt=[],fxl=[],crates=[];
const dyn=new T.Group();scn.add(dyn);
const mC={},bm=c=>mC[c]||(mC[c]=new T.MeshBasicMaterial({color:c})),pg=new T.BoxGeometry(.25,.25,.25),fxg=new T.SphereGeometry(1,12,10),rgG=new T.RingGeometry(.92,1,48),bgG=new T.BoxGeometry(.18,.18,1.8),ebg=new T.SphereGeometry(.35,8,8);
const barG=new T.PlaneGeometry(2.8,.28),barBg=new T.MeshBasicMaterial({color:0x101828,transparent:true,opacity:.7,depthTest:false}),barFg=new T.MeshBasicMaterial({color:0x3ddc84,depthTest:false});
const ODMG=10,SPW=[[84,84],[-84,84],[-84,-84],[84,-84],[0,84]];
const CR=[[12,12,'h'],[-12,12,'e'],[12,-12,'e'],[-12,-12,'h'],[60,60,'h'],[-60,-60,'h'],[60,-60,'e'],[-60,60,'e']],CYC=20000;
function clearRun(){runId++;bl.length=eb.length=pt.length=fxl.length=crates.length=0;for(const k in RP)delete RP[k];
while(dyn.children.length){const c=dyn.children[0];c.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isSprite&&o.material&&o.material.map)o.material.map.dispose()});dyn.remove(c)}
me=null;S=null;pLight.intensity=0;firing(false);stick.on=false;hide('jb')}
/* particles and flashes are reused instead of being created for every shot */
const ptPool=[],fxPool=[[],[]],PMAX=matchMedia('(pointer:coarse)').matches?140:240;
function burst(x,y,z,c,n,sp){for(let i=0;i<n;i++){if(pt.length>PMAX)break;const m=ptPool.pop()||new T.Mesh(pg,bm(c));m.material=bm(c);m.position.set(x,y,z);const a=R(0,6.28),v=R(2,sp);dyn.add(m);pt.push({m,vx:Math.cos(a)*v,vy:R(-.2,1)*v*.8+3,vz:Math.sin(a)*v,l:R(.4,1)})}}
function fx(x,y,z,c,size,life,ring){const k=ring?1:0;let m=fxPool[k].pop();if(!m){m=new T.Mesh(ring?rgG:fxg,new T.MeshBasicMaterial({transparent:true,opacity:.9,side:2}));if(ring)m.rotation.x=-Math.PI/2}m.material.color.setHex(c);m.material.opacity=.9;m.position.set(x,y,z);m.scale.setScalar(.1);dyn.add(m);fxl.push({m,k,l:life,mx:life,sz:size})}
function updFx(dt){mzl.intensity=Math.max(0,mzl.intensity-dt*60);for(let i=pt.length-1;i>=0;i--){const q=pt[i];q.vy-=14*dt;q.m.position.x+=q.vx*dt;q.m.position.y=Math.max(.1,q.m.position.y+q.vy*dt);q.m.position.z+=q.vz*dt;q.vx*=.98;q.vz*=.98;q.l-=dt;q.m.scale.setScalar(Math.max(.01,q.l*1.5));if(q.l<=0){dyn.remove(q.m);ptPool.push(q.m);pt.splice(i,1)}}
for(let i=fxl.length-1;i>=0;i--){const f=fxl[i];f.l-=dt;const t=1-f.l/f.mx;f.m.scale.setScalar(Math.max(.01,f.sz*Math.sqrt(t)));f.m.material.opacity=.9*Math.max(0,1-t);if(f.l<=0){dyn.remove(f.m);fxPool[f.k].push(f.m);fxl.splice(i,1)}}}
/* lower the resolution, then drop shadows, if the phone is struggling */
const PRMAX=Math.min(devicePixelRatio||1,1.5);let PR=PRMAX,slowT=0;
function adapt(dt){if(dt>.028)slowT+=dt;else slowT=Math.max(0,slowT-dt*.5);if(slowT<2)return;slowT=0;if(PR>1){PR=Math.max(1,PR-.25);ren.setPixelRatio(PR);ren.setSize(innerWidth,innerHeight,false)}else if(sun.castShadow)sun.castShadow=false}
function explodeAt(x,z,big){burst(x,2,z,0xff8844,big?40:16,big?14:9);burst(x,2,z,0xffee88,big?20:8,10);fx(x,2,z,0xffaa44,big?9:4,.6);fx(x,.1,z,0x88ddff,big?15:6,.5,1);shake=Math.max(shake,big?1.2:.4);sfx('boom')}
function streakSay(){const t=['','KILL!','DOUBLE KILL!','TRIPLE KILL!','RAMPAGE!','UNSTOPPABLE!','GODLIKE!'];say(t[Math.min(streak,6)]);if(streak>=3&&mode==='online'&&me)me.hp=Math.min(100,me.hp+10)}
function say(t){const b=$('ban');b.textContent=t;b.classList.remove('show');void b.offsetWidth;b.classList.add('show')}
function createMe(cc){shots=hitsN=streak=bestS=0;hitM=0;dmgArr.length=0;cc=cc==null?myCol():cc;const m=mech(cc,sizeM(armLv()),false,armLv());dyn.add(m.root);aimPl.constant=-2.4*sizeM(armLv());pLight.color.setHex(cc);pLight.intensity=1.4;
me={id:myId,name:myName,ic:pIcon(),arm:armLv(),rc:0,col:cc,team:0,o:m.root,m,vx:0,vz:0,hp:100,yaw:0,aim:0,ph:0,fc:0,dash:0,dcd:0,inv:0,side:0,dx:0,dz:1,kills:0,deaths:0,en:0,dead:false,resp:0};
const al=new T.Mesh(new T.BoxGeometry(.06,.06,1),new T.MeshBasicMaterial({color:0xff3d9a,transparent:true,opacity:.4,depthWrite:false}));al.visible=false;
const am=new T.MeshBasicMaterial({color:0xff3d9a,transparent:true,opacity:.95,side:2,depthTest:false}),rg=new T.Group();
const r1=new T.Mesh(new T.RingGeometry(.8,1,32).rotateX(-Math.PI/2),am),r2=new T.Mesh(new T.CircleGeometry(.16,12).rotateX(-Math.PI/2),am);rg.add(r1,r2);
for(let i=0;i<4;i++){const t=new T.Mesh(new T.PlaneGeometry(.12,.55).rotateX(-Math.PI/2),am);t.position.set(Math.sin(i*Math.PI/2)*1.25,0,Math.cos(i*Math.PI/2)*1.25);t.rotation.y=i*Math.PI/2;rg.add(t)}
r1.renderOrder=r2.renderOrder=9;rg.visible=false;dyn.add(al,rg);me.aimL=al;me.aimR=rg;{const sh=new T.Mesh(new T.SphereGeometry(3.4*sizeM(armLv()),20,14),new T.MeshBasicMaterial({color:0x22ffff,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending}));sh.visible=false;dyn.add(sh);me.sh=sh}}
function placeMe(x,z){me.o.position.set(x,0,z);me.yaw=Math.atan2(-x,-z);me.aim=me.yaw;camYaw=Math.atan2(x,z)}
/* ================= input ================= */
let TOUCHCAP=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||'ontouchstart' in window,touch=TOUCHCAP;
let stick={on:false,id:-1,ox:0,oy:0,x:0,y:0};
const PAD={on:0,lx:0,ly:0,rx:0,ry:0,fire:0,rk:0},padPrev=[0,0];
function readPad(){PAD.on=0;PAD.fire=PAD.rk=0;let p=null;try{const g=navigator.getGamepads?navigator.getGamepads():[];for(const x of g)if(x&&x.connected){p=x;break}}catch(e){}if(!p)return;PAD.on=1;const a=p.axes,b=i=>!!(p.buttons[i]&&p.buttons[i].pressed);PAD.lx=a[0]||0;PAD.ly=a[1]||0;PAD.rx=a[2]||0;PAD.ry=a[3]||0;PAD.fire=(b(7)||b(0))?1:0;PAD.rk=(b(4)||b(2))?1:0;const d=b(5)||b(1),o=b(3);if(d&&!padPrev[0])dash();if(o&&!padPrev[1])overdrive();padPrev[0]=d;padPrev[1]=o}
function firing(v){fireH=v}
function mv(){let x=0,z=0;if(keys.a||keys.arrowleft)x--;if(keys.d||keys.arrowright)x++;if(keys.w||keys.arrowup)z--;if(keys.s||keys.arrowdown)z++;
if(stick.on&&Math.hypot(stick.x,stick.y)>.12){x=stick.x;z=stick.y}else if(PAD.on&&Math.hypot(PAD.lx,PAD.ly)>.2){x=PAD.lx;z=PAD.ly}let l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const cc=Math.cos(camYaw),ss=Math.sin(camYaw);return{x:cc*x+ss*z,z:cc*z-ss*x}}
addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement&&document.activeElement.tagName))return;const k=e.key.toLowerCase();keys[k]=1;if(!TOUCHCAP)touch=false;if(phase==='play'||phase==='count'){if(k==='shift')dash();if(k==='e')overdrive();if(k===' ')e.preventDefault()}if(k==='p'||k==='escape')doPause(!paused)});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
const zone=$('zone'),jb=$('jb'),jk=$('jk');
zone.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;touch=true;stick={on:true,id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0};jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';show('jb');jk.style.transform='';try{zone.setPointerCapture(e.pointerId)}catch(_){}});
zone.addEventListener('pointermove',e=>{if(!stick.on||e.pointerId!==stick.id)return;let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const d=Math.hypot(dx,dy);if(d>55){dx*=55/d;dy*=55/d}stick.x=dx/55;stick.y=dy/55;jk.style.transform='translate('+dx+'px,'+dy+'px)'});
const sEnd=e=>{if(e.pointerId!==stick.id)return;stick.on=false;stick.x=stick.y=0;hide('jb')};zone.addEventListener('pointerup',sEnd);zone.addEventListener('pointercancel',sEnd);
const orb=$('orbit');let lk=null;
function turnCam(dx,dy){camYaw-=dx*.008*ST.sens;camPit=clamp(camPit+dy*.004*ST.sens,.3,1.35)}
orb.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||lk)return;touch=true;lk={id:e.pointerId,x:e.clientX,y:e.clientY};try{orb.setPointerCapture(e.pointerId)}catch(_){}});
orb.addEventListener('pointermove',e=>{if(!lk||lk.id!==e.pointerId)return;turnCam(e.clientX-lk.x,e.clientY-lk.y);lk.x=e.clientX;lk.y=e.clientY});
const oEnd=e=>{if(lk&&lk.id===e.pointerId)lk=null};orb.addEventListener('pointerup',oEnd);orb.addEventListener('pointercancel',oEnd);
let mOrb=false,mx0=0,my0=0;
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.target.closest('.card,.btn,button,input,select,#tbar,.chatbox'))return;if(e.button===0)fireH=true;if(e.button===2){mOrb=true;mx0=e.clientX;my0=e.clientY}});
addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')return;if(e.button===0)fireH=false;if(e.button===2)mOrb=false});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&mOrb){turnCam(e.clientX-mx0,e.clientY-my0);mx0=e.clientX;my0=e.clientY}});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mouseX=e.clientX;mouseY=e.clientY;mouseOn=true}},{passive:true});addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){mouseX=e.clientX;mouseY=e.clientY;mouseOn=true}else mouseOn=false},{passive:true,capture:true});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(e.target.closest&&e.target.closest('.card,.chatbox'))return;camDist=clamp(camDist*(1+e.deltaY*.001),14,60)},{passive:true});
function hold(id,dn,up){const el=$(id);el.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();touch=true;try{el.setPointerCapture(e.pointerId)}catch(_){}dn()});['pointerup','pointercancel'].forEach(v=>el.addEventListener(v,()=>{if(up)up()}))}
/* FIRE button doubles as the aim stick: hold it to shoot, drag it to aim */
const fs={on:false,id:-1,ox:0,oy:0,x:0,y:0},bfE=$('bf');
bfE.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();touch=true;mouseOn=false;fs.on=true;fs.id=e.pointerId;fs.ox=e.clientX;fs.oy=e.clientY;fs.x=fs.y=0;try{bfE.setPointerCapture(e.pointerId)}catch(_){}fireH=true});
bfE.addEventListener('pointermove',e=>{if(!fs.on||e.pointerId!==fs.id)return;let dx=e.clientX-fs.ox,dy=e.clientY-fs.oy;const d=Math.hypot(dx,dy);if(d>55){dx*=55/d;dy*=55/d}fs.x=dx/55;fs.y=dy/55;bfE.style.transform='translate('+dx*.5+'px,'+dy*.5+'px)'});
const fEnd=e=>{if(e.pointerId!==fs.id)return;fs.on=false;fs.x=fs.y=0;fireH=false;bfE.style.transform=''};bfE.addEventListener('pointerup',fEnd);bfE.addEventListener('pointercancel',fEnd);
hold('bd',dash);hold('br',rocket);hold('bs',overdrive);
/* FIX #2: drop every held input when the window loses focus or the tab is hidden, so a missed keyup/pointerup can't leave the mech walking or firing by itself */
function releaseInputs(){for(const k in keys)keys[k]=0;fireH=false;mOrb=false;lk=null;stick.on=false;stick.x=stick.y=0;hide('jb');fs.on=false;fs.x=fs.y=0;bfE.style.transform=''}
addEventListener('blur',releaseInputs);
/* ================= actions ================= */
/* real bullet: brass casing + steel tip + white-hot tracer streak, very fast */
const BSP=440,BLIFE=.22,AIMR=48;
const bBody=new T.CylinderGeometry(.11,.11,.7,8).rotateX(Math.PI/2),bTip=new T.ConeGeometry(.11,.35,8).rotateX(Math.PI/2).translate(0,0,.52),bTrail=new T.BoxGeometry(.2,.2,8).translate(0,0,-4.3),bCore=new T.BoxGeometry(.08,.08,8.4).translate(0,0,-4.1),bGlow=new T.SphereGeometry(.55,8,8);
const bBr=new T.MeshBasicMaterial({color:0xe0b050}),bTp=new T.MeshBasicMaterial({color:0xd5dae2}),bWh=new T.MeshBasicMaterial({color:0xffffff}),trM={};
const trailM=c=>trM[c]||(trM[c]=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false}));
const glM={};const glowM=c=>glM[c]||(glM[c]=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));
function spawnBullet(x,y,z,a,o,col,lf){const g=new T.Group();g.add(new T.Mesh(bBody,bBr),new T.Mesh(bTip,bTp),new T.Mesh(bCore,bWh),new T.Mesh(bTrail,trailM(col)),new T.Mesh(bGlow,glowM(col)));g.position.set(x,y,z);g.rotation.y=a;dyn.add(g);bl.push({m:g,vx:Math.sin(a)*BSP,vz:Math.cos(a)*BSP,l:lf||BLIFE,o})}
function nearest(pp,range){let tg=null,bd=range;if(mode==='camp'){for(const e of S.e){const d=Math.hypot(e.o.position.x-pp.x,e.o.position.z-pp.z);if(d<bd){bd=d;tg=e.o.position}}}else{for(const id in RP){const q=RP[id];if(q.dead)continue;const d=Math.hypot(q.x-pp.x,q.z-pp.z);if(d<bd){bd=d;tg=q.o.position}}}return tg}
function shootMe(){const p=me;p.side^=1;p.m.muzzles[p.side].getWorldPosition(V);const on=mode==='online',a=Math.atan2(p.o.position.x+Math.sin(p.aim)*(p.aimD||AIMR)-V.x,p.o.position.z+Math.cos(p.aim)*(p.aimD||AIMR)-V.z)+R(-.012,.012);const wp=wsel();p.fc=(on?(wp==='shotgun'?.55:wp==='minigun'?.13:.26):wp==='shotgun'?.5:wp==='minigun'?.06:.12)*(1-.06*upg('uf'))/fireM(p.arm);
spawnBullet(V.x,V.y,V.z,a+(wp==='minigun'?R(-.05,.05):0),myId,on?p.col:0xffee66,wp==='shotgun'?.12:undefined);const um=+(WD[wp]*(1+.2*upg('ud'))).toFixed(2);bl[bl.length-1].u=um;if(wp==='shotgun')for(let i=-2;i<=2;i++)if(i){spawnBullet(V.x,V.y,V.z,a+i*.07,myId,on?p.col:0xffee66,.12);bl[bl.length-1].u=um;if(on&&ref){const r2=ref.child('shots').push({o:myId,x:+V.x.toFixed(1),z:+V.z.toFixed(1),a:+(a+i*.07).toFixed(3),t:TS()});setTimeout(()=>r2.remove(),2500)}}fx(V.x+Math.sin(a)*.5,V.y,V.z+Math.cos(a)*.5,0xfff2aa,2.6,.05);fx(V.x,V.y,V.z,0xff9933,1.8,.08);fx(V.x,V.y,V.z,0x777777,1.3,.3);burst(V.x,V.y-.3,V.z,0xe0b050,1,5);mzl.position.set(V.x,V.y,V.z);mzl.intensity=3;sfx('shoot');shots++;shake=Math.max(shake,.04);
if(on&&ref){const r=ref.child('shots').push({o:myId,x:+V.x.toFixed(1),z:+V.z.toFixed(1),a:+a.toFixed(3),t:TS()});setTimeout(()=>r.remove(),2500)}}
const armOf=id=>id===myId?armLv():(RP[id]?RP[id].arm:0);
function sendHit(id,w,u){if(!ref)return;const h={v:id,o:myId,t:TS()};if(w)h.w=1;if(u)h.u=u;const r=ref.child('hits').push(h);r.catch(e=>{if(!sendHit.w){sendHit.w=1;toast('Hit not sent: '+e.message)}});setTimeout(()=>r.remove().catch(()=>{}),3000)}
function dash(){if(!me||me.dead||phase!=='play'||me.dcd>0)return;const p=me,m=mv();let x=m.x,z=m.z;if(!x&&!z){x=Math.sin(p.aim);z=Math.cos(p.aim)}const l=Math.hypot(x,z)||1;p.dx=x/l;p.dz=z/l;p.dash=.2;p.dcd=1.1*(1-.08*upg('uc'));p.inv=Math.max(p.inv,.35);sfx('dash')}
function overdrive(){if(!me||me.dead||phase!=='play'||me.en<100)return;me.en=0;sfx('over');const q=me.o.position;fx(q.x,1,q.z,0x22ffff,18,.7,1);fx(q.x,2,q.z,0x88ffff,6,.4);shake=Math.max(shake,1.2);me.inv=Math.max(me.inv,1);
if(mode==='camp'){for(const e of eb)dyn.remove(e.m);eb.length=0;for(const e of S.e.slice())if(Math.hypot(e.o.position.x-q.x,e.o.position.z-q.z)<18)hit(e,10*dmgM(me.arm))}
else if(ref){const r=ref.child('blasts').push({o:myId,x:+q.x.toFixed(1),z:+q.z.toFixed(1),t:TS()});setTimeout(()=>r.remove(),3000)}}
/* FIX #3: returns true only when damage was really applied (false while invulnerable / dead), so callers can tell whether a hit landed */
function hurtMe(by,d,src){const p=me;if(!p||p.dead||p.inv>0||phase!=='play')return false;const camp=mode==='camp';p.hp-=d*(camp?DF().dmg:1)/strM(p.arm);p.inv=camp?.5:0;shake=Math.max(shake,camp?.7:.35);hitF=1;sfx('hurt');if(camp)streak=0;{const sr=src||RP[by];if(sr&&sr.x!=null){dmgArr.push({x:sr.x,z:sr.z,t:1});if(dmgArr.length>6)dmgArr.shift()}}burst(p.o.position.x,2,p.o.position.z,0xffffff,6,7);
if(p.hp>0)return true;p.hp=0;p.dead=true;p.deaths++;p.o.visible=false;const q=p.o.position;explodeAt(q.x,q.z,true);
if(camp){endCampaign(false)}else{p.resp=now()+3000;streak=0;say('DESTROYED');if(ref){const r=ref.child('kills').push({k:by,kn:(RP[by]&&RP[by].name)||'Pilot',ki:(RP[by]&&RP[by].ic)||'',vi:pIcon(),v:myId,vn:myName,t:TS()});setTimeout(()=>r.remove(),5000)}}return true}
function respawn(){const p=me;let best=SPW[0],bd=-1;for(const s of SPW){let md=1e9;for(const id in RP){const q=RP[id];if(q.dead)continue;md=Math.min(md,Math.hypot(q.x-s[0],q.z-s[1]))}if(md>bd){bd=md;best=s}}
placeMe(best[0],best[1]);p.hp=100;p.dead=false;p.inv=2;p.vx=p.vz=0;p.o.visible=true}
/* ================= player update ================= */
function updateMe(dt){const p=me,o=p.o,pp=o.position;
if(p.dead){p.aimL.visible=p.aimR.visible=false;if(p.sh)p.sh.visible=false;if(mode==='online'&&now()>=p.resp)respawn();return}
const m=mv();if(p.dash>0){p.dash-=dt;p.vx=p.dx*48;p.vz=p.dz*48;burst(pp.x,1,pp.z,0x33ffff,1,2)}else{p.vx=m.x*17*spdM(p.arm);p.vz=m.z*17*spdM(p.arm)}
pp.x+=p.vx*dt;pp.z+=p.vz*dt;coll(pp,1.2*sizeM(p.arm));
for(const id in RP){const q=RP[id];if(q.dead)continue;const ax=pp.x-q.x,az=pp.z-q.z,d=Math.hypot(ax,az);const gap=1.6*(sizeM(p.arm)+sizeM(q.arm));if(d<gap&&d>.001){pp.x=q.x+ax/d*gap;pp.z=q.z+az/d*gap}}
pp.x=clamp(pp.x,-128,128);pp.z=clamp(pp.z,-128,128);
const spd=Math.hypot(p.vx,p.vz);p.ph+=dt*spd*.55;{const sn=Math.sin(p.ph);if(spd>3&&!p.dash&&Math.sign(sn)!==Math.sign(p.lS||1))sfx('step');p.lS=sn}if(spd>.5)p.yaw=lerpA(p.yaw,Math.atan2(p.vx,p.vz),dt*10);o.rotation.y=p.yaw;
p.dcd-=dt;p.inv-=dt;o.visible=p.inv<=0||p.inv>.6||Math.floor(gT*20)%2===0;if(p.sh){p.sh.visible=p.inv>.6;if(p.sh.visible){p.sh.position.set(pp.x,2.2*sizeM(p.arm),pp.z);p.sh.rotation.y+=dt;p.sh.material.opacity=.18+.08*Math.sin(gT*10)}}
let ta=p.aim;
if(mouseOn){aimRay.setFromCamera(aimNdc.set(mouseX/innerWidth*2-1,-(mouseY/innerHeight)*2+1),cam);const hp=aimRay.ray.intersectPlane(aimPl,aimV);if(hp&&Math.hypot(hp.x-pp.x,hp.z-pp.z)>1.5)ta=Math.atan2(hp.x-pp.x,hp.z-pp.z)}
if(!mouseOn&&fs.on&&Math.hypot(fs.x,fs.y)>.12){const cc=Math.cos(camYaw),ss=Math.sin(camYaw);ta=Math.atan2(cc*fs.x+ss*fs.y,cc*fs.y-ss*fs.x)}
if(PAD.on&&Math.hypot(PAD.rx,PAD.ry)>.25){const cc=Math.cos(camYaw),ss=Math.sin(camYaw);ta=Math.atan2(cc*PAD.rx+ss*PAD.ry,cc*PAD.ry-ss*PAD.rx)}
p.aim=lerpA(p.aim,ta,dt*32);
{const ax=Math.sin(p.aim),az=Math.cos(p.aim);let d=AIMR;for(let k=4;k<AIMR;k+=1.5){AQ.x=pp.x+ax*k;AQ.z=pp.z+az*k;if(hitB(AQ)){d=Math.max(4,k-1.5);break}}p.aimD=d;
p.aimL.visible=p.aimR.visible=true;p.aimL.position.set(pp.x+ax*d/2,2.4*sizeM(p.arm),pp.z+az*d/2);p.aimL.scale.z=d;p.aimL.rotation.y=p.aim;
p.aimR.position.set(pp.x+ax*d,.25,pp.z+az*d);p.aimR.scale.setScalar(clamp(cam.position.distanceTo(p.aimR.position)*.05,.8,2.6));p.aimR.rotation.y+=dt*1.5}p.m.up.rotation.y=wrap(p.aim-p.yaw);const sw=Math.sin(p.ph)*.7*Math.min(1,spd/17);p.m.legs[0].rotation.x=sw;p.m.legs[1].rotation.x=-sw;
p.fc-=dt;p.rc=Math.max(0,p.rc-dt);if((fireH||keys[' ']||PAD.fire)&&p.fc<=0)shootMe();if(keys.f||PAD.rk)rocket();
if(mode==='camp')p.hp=Math.min(100,p.hp+dt*.5);else p.en=Math.min(100,p.en+dt*3.5);
pLight.position.set(pp.x,3,pp.z)}
/* rockets: slow, heavy, bigger on higher mechs */
const rkBody=new T.CylinderGeometry(.22,.22,1.5,8).rotateX(Math.PI/2),rkNose=new T.ConeGeometry(.22,.55,8).rotateX(Math.PI/2).translate(0,0,1),rkFin=new T.BoxGeometry(.9,.06,.4).translate(0,0,-.65);
function spawnRocket(x,y,z,a,o,col,arm){const g=new T.Group(),f=new T.Mesh(bGlow,glowM(0xffaa44));f.position.z=-1;g.add(new T.Mesh(rkBody,bTp),new T.Mesh(rkNose,bm(col)),new T.Mesh(rkFin,bm(col)),f);g.position.set(x,y,z);g.rotation.y=a;g.scale.setScalar(dmgM(arm));dyn.add(g);bl.push({m:g,vx:Math.sin(a)*75,vz:Math.cos(a)*75,l:1.5,o,arm,rk:1,tr:0})}
function rocket(){const p=me;if(!p||p.dead||phase!=='play'||p.rc>0)return;p.rc=RCD/fireM(p.arm);const k=sizeM(p.arm),x=p.o.position.x+Math.sin(p.aim)*2.6*k,z=p.o.position.z+Math.cos(p.aim)*2.6*k,y=2.4*k;
spawnRocket(x,y,z,p.aim,myId,p.col,p.arm);shots++;fx(x,y,z,0xffaa44,2.4*dmgM(p.arm),.15);sfx('dash');shake=Math.max(shake,.25);
if(mode==='online'&&ref){const r=ref.child('shots').push({o:myId,x:+x.toFixed(1),z:+z.toFixed(1),a:+p.aim.toFixed(3),w:1,t:TS()});setTimeout(()=>r.remove(),2500)}}
function boomRocket(b){const p=b.m.position,k=dmgM(b.arm);burst(p.x,p.y,p.z,0xff8844,14,11);fx(p.x,p.y,p.z,0xffaa44,3.5*k,.45);sfx('boom');shake=Math.max(shake,.3);
if(mode==='camp'&&S&&b.o===myId)for(const e of S.e.slice())if(Math.hypot(e.o.position.x-p.x,e.o.position.z-p.z)<e.r+4*k)hit(e,5*k)}
function updBullets(dt){for(let i=bl.length-1;i>=0;i--){const b=bl[i],p=b.m.position,n=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vz)*dt/.9)),sx=b.vx*dt/n,sz=b.vz*dt/n,ex=b.rk?.6:0;let dead=false;
if(b.rk){b.tr-=dt;if(b.tr<=0){b.tr=.07;burst(p.x,p.y,p.z,0x999999,1,2)}}
for(let k=0;k<n&&!dead;k++){p.x+=sx;p.z+=sz;
if(hitB(p)){dmgB(p,b.rk?6:(b.o===myId?1:.5));burst(p.x,p.y,p.z,0xffcc66,7,9);fx(p.x,p.y,p.z,0x888888,1.2,.35);sfx('ric');dead=true;break}
if(mode==='camp'&&S&&b.o===myId){for(const e of S.e){if(Math.hypot(e.o.position.x-p.x,e.o.position.z-p.z)<e.r+.4+ex){burst(p.x,p.y,p.z,0xffee88,3,6);hitsN++;hitM=.2;if(!b.rk)hit(e,(1+.2*upg('ud'))*(WD[wsel()]||1)*dmgM(me.arm));dead=true;break}}}
else if(mode==='online'){for(const id in RP){const q=RP[id];if(id===b.o||q.dead||(isTdm()&&q.team===me.team))continue;if(Math.hypot(q.x-p.x,q.z-p.z)<hitR(q.arm)+ex){burst(p.x,p.y,p.z,0xffee88,3,6);dead=true;if(b.o===myId&&phase==='play'&&me&&!me.dead){sendHit(id,b.rk,b.u);hitsN++;hitM=.2};break}}
if(!dead&&b.o!==myId&&me&&!me.dead&&phase==='play'&&Math.hypot(me.o.position.x-p.x,me.o.position.z-p.z)<hitR(me.arm)*.9+ex){burst(p.x,p.y,p.z,0xffee88,3,6);dead=true;const sh=RP[b.o];if(sh&&sh.bot&&!(isTdm()&&sh.team===me.team))hurtMe(b.o,ODMG*(b.rk?3:1)*dmgM(sh.arm))}}}
b.l-=dt;if(b.l<=0)dead=true;
if(dead){if(b.rk)boomRocket(b);dyn.remove(b.m);bl.splice(i,1)}}}
/* ================= campaign ================= */
function startCampaign(){aInit();lockLand();clearRun();mode='camp';buildCity(ST.land,ST.dens,Math.floor(R(1,1e6)));createMe();placeMe(0,0);camYaw=0;camPit=camP0();cityKey='';
S={run:1,e:[],pk:[],sc:0,k:0,wave:0,maxW:4};phase='play';uiPlay();nextWave()}
function nextWave(){S.wave++;const w=S.wave,fin=w===S.maxW;sfx('wave');say(fin?'FINAL WAVE: DESTROY THE WARLORD':'WAVE '+w+' OF '+S.maxW);
for(let i=0,nn=Math.round((6+w*3)*DF().n);i<nn;i++){const r=Math.random();spawn(w>=3&&r<.25?'brute':r<(w>=2?.55:.15)?'gunner':'drone')}if(w>=2)for(let i=0;i<w-1;i++)spawn('sniper');if(w>=3)swarm(6);if(fin)spawn('boss')}
function swarm(n){const q=spos();for(let i=0;i<n;i++){spawn('drone');const e=S.e[S.e.length-1];e.o.position.x=q.x+R(-4,4);e.o.position.z=q.z+R(-4,4);e.o.scale.setScalar(.7)}}
function spos(){const p=me.o.position;let x=0,z=0;for(let k=0;k<30;k++){const l=(Math.floor(R(-5,5))+.5)*24,f=R(-120,120);if(Math.random()<.5){x=l;z=f}else{x=f;z=l}if(Math.hypot(x-p.x,z-p.z)>50)break}return{x,z}}
function spawn(type){const w=S.wave;let o,d;
if(type==='drone'){const g=new T.Group(),mt=new T.MeshStandardMaterial({color:0x331111,emissive:0xff2233,metalness:.8,roughness:.3});mt.userData.e=0xff2233;const m=new T.Mesh(new T.OctahedronGeometry(.8),mt);m.castShadow=true;g.add(m);const rr=new T.Mesh(new T.TorusGeometry(1.1,.07,6,20),new T.MeshBasicMaterial({color:0xff5566}));rr.rotation.x=1.57;g.add(rr);o=g;d={hp:1,r:1.3,sp:11+w,mats:[mt],rr}}
else{const c={gunner:0xffaa33,sniper:0x33ffcc,brute:0xbb55ff,boss:0xff2299}[type],s={gunner:.8,sniper:.9,brute:1.4,boss:2.6}[type],mm=mech(c,s,type==='boss',{gunner:2,sniper:1,brute:7,boss:10}[type]);o=mm.root;
d={m:mm,mats:mm.mats,r:{gunner:1.5,sniper:1.6,brute:2.6,boss:5}[type],hp:{gunner:3+(w>>2),sniper:2+(w>>1),brute:8+w,boss:45+w*5}[type],sp:{gunner:8,sniper:6,brute:7,boss:5.5}[type],cd:R(.5,2)}}
const DD=DF();d.hp=Math.max(1,Math.round(d.hp*DD.hp));d.sp*=DD.sp;const sp=spos();o.position.set(sp.x,type==='drone'?1.8:0,sp.z);dyn.add(o);
const bw=type==='boss'?.8:.25,bc=new T.Mesh(new T.CylinderGeometry(bw,bw,70,6),new T.MeshBasicMaterial({color:{drone:0xff4455,gunner:0xffaa33,sniper:0x33ffcc,brute:0xbb55ff,boss:0xff2299}[type],transparent:true,opacity:.45,fog:false}));dyn.add(bc);
S.e.push(Object.assign({o,bc,type,ph:R(0,6),fl:0,hc:0,sd:Math.random()<.5?1:-1,sw:R(1,3),dt2:R(1,3),db:0,mhp:d.hp},d))}
function hit(e,n){e.hp-=n;e.fl=.08;e.mats.forEach(m=>m.emissive.setHex(0x888888));if(e.hp<=0)kill(e)}
function kill(e){const i=S.e.indexOf(e);if(i<0)return;S.e.splice(i,1);dyn.remove(e.o);dyn.remove(e.bc);const p=e.o.position,b=e.type==='boss';
S.sc+=b?500:e.type==='brute'?60:e.type==='gunner'?30:e.type==='sniper'?40:10;S.k++;streak++;bestS=Math.max(bestS,streak);streakSay();me.en=Math.min(100,me.en+(b?60:e.type==='drone'?4:9));
burst(p.x,2,p.z,e.type==='drone'?0xff4455:0xffaa33,b?60:18,b?18:10);burst(p.x,2,p.z,0xffee88,8,8);fx(p.x,2,p.z,0xffaa44,b?9:3.5,.5);fx(p.x,.1,p.z,0xffdd88,b?14:5,.4,1);
shake=Math.max(shake,b?1.6:.35);sfx('boom');if(b)slow=1.2;
if(Math.random()<(e.type==='drone'?.06:.25)||b){const m=new T.Mesh(new T.OctahedronGeometry(.6),bm(0x44ff88));m.position.set(p.x,1,p.z);dyn.add(m);S.pk.push({m,l:12})}}
function eshoot(e,a,sp,dm){const m=new T.Mesh(ebg,bm(0xff55aa));m.position.set(e.o.position.x,2*(e.o.scale.x||1),e.o.position.z);dyn.add(m);eb.push({m,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp,l:5,dm:dm||8,ox:e.o.position.x,oz:e.o.position.z})}
function updCamp(dt){const p=me,pp=p.o.position;if(!S.run)return;
for(const e of S.e.slice()){const q=e.o.position;e.bc.position.set(q.x,30,q.z);e.ph+=dt*6;if(e.fl>0){e.fl-=dt;if(e.fl<=0)e.mats.forEach(m=>m.emissive.setHex(m.userData.e))}
const dx=pp.x-q.x,dz=pp.z-q.z,d=Math.hypot(dx,dz)||1,ang=Math.atan2(dx,dz);
e.sw-=dt;if(e.sw<=0){e.sw=R(1.5,3.5);e.sd=-e.sd}e.dt2-=dt;e.db-=dt;if(e.dt2<=0&&e.type==='gunner'){e.dt2=R(2,4);e.db=.25}
const keep=e.type==='gunner'?13:e.type==='sniper'?32:0;const dir=d>keep+2?1:d<keep-2?-.5:0;const stf=e.type==='drone'?0:e.sd*.7,spd2=e.sp*(e.db>0?3:1);
q.x+=(dx/d*dir-dz/d*stf)*spd2*dt;q.z+=(dz/d*dir+dx/d*stf)*spd2*dt;coll(q,Math.min(e.r*.5,2.5));
if(e.type==='drone'){q.y=1.8+Math.sin(e.ph)*.4;e.o.rotation.y+=dt*4;e.rr.rotation.z+=dt*8}
else{e.o.rotation.y=lerpA(e.o.rotation.y,ang,dt*5);const sw=Math.sin(e.ph)*.6*(dir?1:0);e.m.legs[0].rotation.x=sw;e.m.legs[1].rotation.x=-sw;
e.cd-=dt;if(e.cd<=0){if(e.type==='gunner'){e.cd=1.2;const tt=d/15;eshoot(e,Math.atan2(dx+p.vx*tt,dz+p.vz*tt),15)}else if(e.type==='sniper'){e.cd=2.6;const tt=d/34;eshoot(e,Math.atan2(dx+p.vx*tt,dz+p.vz*tt),34,16)}else if(e.type==='brute'){e.cd=2;for(let i=-1;i<=1;i++)eshoot(e,ang+i*.25,13)}else{e.cd=1.8;for(let i=0;i<14;i++)eshoot(e,i/14*6.28+gT,11);for(let i=-2;i<=2;i++)eshoot(e,ang+i*.12,18)}}}
/* FIX #3: a ramming drone only dies (and pays out) if its hit actually landed; while you're invulnerable it just keeps chasing */
if(!p.dead&&d<e.r+1.3*sizeM(p.arm)){if(e.type==='drone'){if(hurtMe('e',10,e.o.position)&&S.run)kill(e)}else{e.hc-=dt;if(e.hc<=0){e.hc=.8;hurtMe('e',e.type==='boss'?25:15,e.o.position)}}}}
for(let i=eb.length-1;i>=0;i--){const b=eb[i];b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.l-=dt;if(hitB(b.m.position)){dmgB(b.m.position,.5);b.l=0}if(b.l>0&&!p.dead&&Math.hypot(b.m.position.x-pp.x,b.m.position.z-pp.z)<1.4*sizeM(p.arm)){b.l=0;hurtMe('e',b.dm||8,{x:b.ox,z:b.oz})}if(b.l<=0){dyn.remove(b.m);eb.splice(i,1)}}
for(let i=S.pk.length-1;i>=0;i--){const k=S.pk[i];k.l-=dt;k.m.rotation.y+=dt*3;k.m.position.y=1+Math.sin(gT*4)*.3;if(!p.dead&&Math.hypot(k.m.position.x-pp.x,k.m.position.z-pp.z)<2*sizeM(p.arm)){k.l=0;sfx('pick');p.hp=Math.min(100,p.hp+25);burst(k.m.position.x,1,k.m.position.z,0x44ff88,12,6)}if(k.l<=0){dyn.remove(k.m);S.pk.splice(i,1)}}
if(S.run&&S.e.length===0){if(S.wave>=S.maxW)endCampaign(true);else{nextWave();p.hp=Math.min(100,p.hp+30)}}}
function endCampaign(win){if(!S||!S.run)return;S.run=0;phase='ending';const rid=runId;
if(win){sfx('win');slow=2;for(let i=0;i<12;i++)setTimeout(()=>{if(rid!==runId||!me)return;const q=me.o.position;burst(q.x+R(-8,8),R(6,14),q.z+R(-8,8),[0x22ffff,0xff44aa,0xffee66,0x44ff88][i%4],30,16);fx(q.x+R(-8,8),R(6,12),q.z+R(-8,8),0xffffff,5,.5)},i*250)}
setTimeout(()=>{if(rid===runId)campEnd(win)},win?3500:1300)}
function campEnd(win){phase='over';const reward=win?1:0,sc=S.sc,wv=S.wave,kl=S.k;
if(recordOnce('camp-'+Date.now())){STATS.cp++;if(win)STATS.cw++;STATS.ck+=kl;if(sc>STATS.best)STATS.best=sc;xp+=10*kl+(win?50:10);ls.set('vsMechXP',xp);pushProfile();addCoins(reward);saveStats();submitBest(sc)}
endScreen(win?'CITY LIBERATED!':'MECH DESTROYED','MISSION OVER',['Score '+sc,'Wave '+wv+' of 4','Hostiles destroyed '+kl,'Best score '+STATS.best],reward?'+'+reward+(reward>1?' coins':' coin')+' ('+kl+' kills)':'No coins this time ('+kl+' kills)')}
/* ================= online arena ================= */
function mkRemote(id,v){const col=v.col!=null?v.col:0xff4455,arm=tier(v.ar),m=mech(col,sizeM(arm),false,arm),o=m.root;dyn.add(o);const l=label((v.ic?v.ic+' ':'')+(v.name||'Pilot'),col);l.position.y=6.6;l.scale.multiplyScalar(1/sizeM(arm));o.add(l);
const bar=new T.Group(),bg=new T.Mesh(barG,barBg),fg=new T.Mesh(barG,barFg);bg.renderOrder=10;fg.renderOrder=11;fg.position.z=.01;bar.add(bg,fg);dyn.add(bar);
const bc=new T.Mesh(new T.CylinderGeometry(.25,.25,70,6),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.4,fog:false}));dyn.add(bc);
return RP[id]={id,arm,ic:v.ic||'',buf:[],tk:[],name:v.name||'Pilot',bot:!!v.bot,team:0,col,o,m,bar,fg,bc,x:0,z:0,tx:0,tz:0,px:0,pz:0,h:0,th:0,aim:0,ta:0,hp:100,dead:false,kills:0,deaths:0,ph:0,init:false}}
function rmRemote(id){const q=RP[id];if(!q)return;q.o.traverse(c=>{if(c.isSprite){c.material.map.dispose();c.material.dispose()}});dyn.remove(q.o);dyn.remove(q.bar);dyn.remove(q.bc);delete RP[id]}
const gen=()=>Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
async function createRoom(){aInit();lockLand();if(!db)return toast('Online needs a connection.');const nm=$('roomName').value.replace(/\s+/g,' ').trim().slice(0,24);if(!nm){$('roomName').focus();return toast('Enter a room name first.')}
try{await nameReady;await authReady();if(auth&&auth.currentUser&&!ref)myId=auth.currentUser.uid;let c=gen(),r=db.ref('mechRooms/'+c);if((await r.get()).exists()){c=gen();r=db.ref('mechRooms/'+c)}const tier=+$('tierO').value;if(tier>=0&&SHOP.arm<tier)return toast('You need to own '+TN[tier]+' to host this room.');const pw=$('roomPw').value.trim(),pwh=pw?await hashPw(pw):null;useArm=tier>=0?tier:-1;await r.set({status:'waiting',hostId:myId,tier,pw:pwh,duration:+$('durO').value,land:ST.land,dens:ST.dens<.3?.3:ST.dens,name:nm,created:TS()});await enter(c,r)}catch(e){toast('Could not create room: '+e.message)}}
async function joinRoom(c){aInit();lockLand();if(!db)return toast('Online needs a connection.');try{await nameReady;await authReady();if(auth&&auth.currentUser&&!ref)myId=auth.currentUser.uid;const r=db.ref('mechRooms/'+c),d=(await r.get()).val();if(!d)return toast('Room not found.');const ps=d.players||{};if(d.status!=='waiting'&&!ps[myId])return toast('That match already started.');if(Object.keys(ps).length>=5&&!ps[myId])return toast('Room is full (5 pilots).');const tr=d.tier==null?-1:d.tier;if(tr>=0&&SHOP.arm<tr)return toast('This room needs '+TN[tr]+'. Upgrade first.');if(d.pw&&!ps[myId]){const pw=await askPw();if(pw==null){showCard('cJoin');watchRooms(true);return}if(await hashPw(pw)!==d.pw){showCard('cJoin');watchRooms(true);return toast('Wrong password.')}}useArm=tr>=0?tr:-1;await enter(c,r)}catch(e){toast('Could not join: '+e.message)}}
async function hashPw(p){const t='mech|'+p;try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of t)h=((h<<5)+h+c.charCodeAt(0))|0;return'f'+(h>>>0).toString(16)}}
function askPw(){return new Promise(res=>{$('pwIn').value='';showCard('cPw');$('pwIn').focus();const done=v=>{$('pwOk').onclick=$('pwBack').onclick=null;res(v)};$('pwOk').onclick=()=>done($('pwIn').value.trim());$('pwBack').onclick=()=>done(null)})}
let roomsRef=null,roomsL=null;
function watchRooms(on){if(roomsRef){roomsRef.off('value',roomsL);roomsRef=null}if(!on||!db)return;const box=$('rooms');box.replaceChildren(loadingEl('Loading rooms…'));roomsRef=db.ref('mechRooms').orderByChild('created').limitToLast(60);
roomsL=roomsRef.on('value',s=>{box.replaceChildren();let n=0;s.forEach(c=>{const d=c.val()||{},ps=d.players||{},ids=Object.keys(ps);if(!ids.length&&now()-(Number(d.created)||0)>600000){c.ref.remove().catch(()=>{});return}if(d.status!=='waiting'||!ids.length||ids.length>=5)return;n++;
const b=document.createElement('button');b.className='b';b.style.cssText='display:flex;justify-content:space-between;gap:8px;text-align:left';const a=document.createElement('span');a.textContent=(d.pw?'🔒 ':'')+(d.name||((ps[ids[0]].name||'Pilot')+"'s room"))+(d.tier>=0?' · '+TN[d.tier]:'');const q=document.createElement('span');q.textContent=ids.length+'/4 · '+Math.round((d.duration||120)/60)+' min';b.append(a,q);b.onclick=withLoad(b,()=>joinRoom(c.key));box.append(b)});
if(!n){const p=document.createElement('p');p.className='small';p.textContent='No open rooms yet. Create one!';box.append(p)}},e=>{box.textContent='Could not load rooms: '+e.message})}
function loadingEl(t){const p=document.createElement('p');p.className='small';const i=document.createElement('span');i.className='spin';p.append(i,document.createTextNode(t));return p}
/* FIX #1: the room used to be watched with ONE listener on the whole room node, so onRoom() re-ran for every position / shot / chat write (~20x per second per pilot).
   Now each small room field has its own listener; the fast-changing children (pos, shots, kills, hits, blasts, chat) no longer trigger it. */
const RK=['status','go','duration','land','dens','name','hostId','created','players','tmode','tier','pw'],RC={},seenRC={};
async function enter(c,r){watchRooms(false);
await r.child('players/'+myId).set({name:myName,ic:pIcon(),col:myCol(),ar:armLv(),ready:false,x:0,z:0,h:0,a:0,hp:100,k:0,d:0,dead:false});r.child('players/'+myId).onDisconnect().remove();r.child('pos/'+myId).onDisconnect().remove();
ref=r;mode='online';resetChat();phase='lobby';
for(const k in RC)delete RC[k];for(const k in seenRC)delete seenRC[k];
const rl=RK.map(k=>{const q=r.child(k),f=q.on('value',s=>{RC[k]=k==='players'?(s.val()||{}):s.val();seenRC[k]=1;if(RK.every(x=>seenRC[x]))onRoom()});return()=>q.off('value',f)}),
l2=r.child('shots').on('child_added',s=>{const v=s.val();if(!v||v.o===myId||now()-v.t>1500||(phase!=='play'&&phase!=='count'))return;const q=RP[v.o];if(q){(q.tk||(q.tk=[])).push(now());if(q.tk.length>40)q.tk.shift()}const ar=q?q.arm:0,col=q?q.col:0xffee66,y=2.4*sizeM(ar);if(v.w)spawnRocket(v.x,y,v.z,v.a,v.o,col,ar);else spawnBullet(v.x,y,v.z,v.a,v.o,col);sfx('far')}),
l3=r.child('kills').on('child_added',s=>{const v=s.val();if(!v||now()-v.t>4000||phase==='lobby')return;feedKill(v);if(BOT[v.k])BOT[v.k].k++;if(v.k===myId&&me&&!me.dead){me.kills++;me.en=Math.min(100,me.en+30);streak++;bestS=Math.max(bestS,streak);streakSay();sfx('pick')}}),
l4=r.child('blasts').on('child_added',s=>{const v=s.val();if(!v||v.o===myId||now()-v.t>1500||phase!=='play')return;fx(v.x,1,v.z,0x22ffff,18,.7,1);fx(v.x,2,v.z,0x88ffff,6,.4);if(me&&!me.dead&&Math.hypot(me.o.position.x-v.x,me.o.position.z-v.z)<18&&!(isTdm()&&RP[v.o]&&RP[v.o].team===me.team))hurtMe(v.o,32*dmgM(armOf(v.o)))}),
l6=r.child('hits').on('child_added',s=>{const v=s.val();if(!v||now()-v.t>3000||phase!=='play'||!me)return;if(v.v!==myId){if(RP[v.v]&&RP[v.v].bot&&amHost())botHit(v);return}if(!okHit(v))return;hurtMe(v.o,ODMG*(v.w?3:1)*clamp(+v.u||1,.3,2.5)*dmgM(armOf(v.o)))}),
l7=r.child('pos').on('child_added',applyPos),l8=r.child('pos').on('child_changed',applyPos),
cq=r.child('chat').limitToLast(40),l5=cq.on('child_added',s=>addRoomMsg(s.val()));
unsubs=[...rl,()=>r.child('shots').off('child_added',l2),()=>r.child('kills').off('child_added',l3),()=>r.child('blasts').off('child_added',l4),()=>cq.off('child_added',l5),()=>r.child('hits').off('child_added',l6),()=>r.child('pos').off('child_added',l7),()=>r.child('pos').off('child_changed',l8)];toLobby()}
function okHit(v){const q=RP[v.o];if(!q||!q.tk)return false;const t=now();while(q.tk.length&&t-q.tk[0]>4000)q.tk.shift();if(!q.tk.length)return false;if(me&&Math.hypot(q.x-me.o.position.x,q.z-me.o.position.z)>130)return false;q.tk.shift();return true}
function applyPos(s){const id=s.key,v=s.val();if(id===myId||!v)return;const q=RP[id];if(!q)return;if(!q.init){q.init=true;q.x=q.tx=v.x;q.z=q.tz=v.z}q.tx=v.x;q.tz=v.z;if(q.buf){q.buf.push({x:v.x,z:v.z,h:v.h||0,a:v.a||0,t:now()});if(q.buf.length>30)q.buf.shift()}q.th=v.h||0;q.ta=v.a||0;q.vx=v.vx||0;q.vz=v.vz||0;q.st=v.t||0}
function feedKill(v){const f=$('feed'),d=document.createElement('div');const col=id=>id===myId&&me?me.col:(RP[id]?RP[id].col:0xffffff);const a=document.createElement('b'),b=document.createElement('b');a.textContent=(v.ki?v.ki+' ':'')+(v.kn||'Pilot');b.textContent=(v.vi?v.vi+' ':'')+(v.vn||'Pilot');a.style.color=hx(col(v.k));b.style.color=hx(col(v.v));d.append(a,document.createTextNode(' 🚀 '),b);f.append(d);while(f.children.length>4)f.firstChild.remove();setTimeout(()=>d.remove(),6000)}
function onRoom(){const d=RC.status==null?null:Object.assign({},RC);if(!d){if(phase!=='idle'){toast('Room closed.');exitRoom(false)}return}R_=d;const ps=d.players||{};
if(!ps[myId]&&phase!=='idle'){toast('You left the room.');exitRoom(false);return}
const ids=Object.keys(ps).sort();
for(const id in RP)if(!ps[id]){toast(RP[id].name+' left');rmRemote(id)}
if(phase==='count'||phase==='play'||phase==='ending'||phase==='over'){for(const id in ps){if(id===myId)continue;const v=ps[id];let q=RP[id];if(!q){if(phase==='over')continue;q=mkRemote(id,v)}

if(v.dead&&!q.dead)explodeAt(q.x,q.z,false);if(q.dead&&!v.dead){q.x=q.tx;q.z=q.tz;if(q.buf)q.buf.length=0}q.hp=v.hp==null?100:v.hp;q.dead=!!v.dead;q.kills=v.k||0;q.deaths=v.d||0}}
if(phase==='count'&&ids.length<2&&hostOf(d,ids)===myId&&!onRoom.cx){onRoom.cx=1;const u={go:null,status:'waiting'};for(const i of ids)u['players/'+i+'/ready']=!!ps[i].bot;ref.update(u).catch(()=>{}).finally(()=>{onRoom.cx=0});toast('Not enough pilots. Match cancelled.')}
if(d.status==='waiting'){if(phase!=='lobby'){toLobby()}drawLobby(d,ids,ps);if(ids[0]===myId&&d.hostId!==myId&&(!d.hostId||!ps[d.hostId]))ref.child('hostId').set(myId).catch(()=>{});
if(ids.length>1&&ids.every(i=>ps[i].ready)&&hostOf(d,ids)===myId&&!onRoom.st){onRoom.st=1;ref.update({go:now()+5000,status:'live'}).catch(e=>{console.error(e);toast('Could not start: '+e.message)}).finally(()=>{onRoom.st=0})}}
else if(d.status==='live'&&phase==='lobby'&&d.go)beginOnline(d,ids);
else if(d.status==='finished'&&(phase==='count'||phase==='play'||phase==='ending'))finishOnline()}
function toLobby(){phase='lobby';mode='online';clearRun();hideGameUI();hide('end');hide('pauseOv');makeShow();show('menu');showCard('lobby');setWake(false);if(R_)drawLobby(R_,Object.keys(R_.players||{}).sort(),R_.players||{})}
function isReady(){return !!(R_&&R_.players&&R_.players[myId]&&R_.players[myId].ready)}
const hostOf=(d,ids)=>d&&d.hostId&&(d.players||{})[d.hostId]?d.hostId:ids[0];
function drawLobby(d,ids,ps){$('rc').textContent=d.name||'ROOM';const t=$('tags');t.replaceChildren();ids.forEach(i=>{const e=document.createElement('div');e.className='tag'+(ps[i].ready?' on':'');const a=document.createElement('span');a.textContent=(ps[i].name||'Pilot')+(i===hostOf(d,ids)?' (host)':'');a.style.color=hx(ps[i].col!=null?ps[i].col:0xffffff);const b=document.createElement('span');b.textContent=ps[i].ready?'READY':'waiting';e.append(a,b);t.append(e)});
const host=hostOf(d,ids)===myId;$('rdur').value=d.duration;$('rdur').disabled=!host;$('rland').value=d.land||'city';$('rland').disabled=!host;$('rmode').value=d.tmode||'ffa';$('rmode').disabled=!host;$('addBot').hidden=!host||ids.length>=5;$('rmBot').hidden=!host||!ids.some(i=>ps[i].bot);$('ready').textContent=isReady()?'CANCEL READY':"I'M READY";
const left=d.status==='live'?0:null;$('note').textContent=ids.length<2?'Waiting for another pilot…':'Everyone must press Ready.';buildCity(d.land||'city',d.dens==null?.3:d.dens,hashStr(ref?ref.key:'x'))}
const amHost=()=>!!(ref&&R_&&hostOf(R_,Object.keys(R_.players||{}).sort())===myId);
const BOT={},BCOL=[0xff8844,0x88ff44,0xdd66ff,0xffd24a],TCOL=[0x2f8fff,0xff4455];
function isTdm(){return !!(R_&&R_.tmode==='tdm')}
function botHit(v){const b=BOT[v.v],q=RP[v.v];if(!b||b.dead||!q)return;b.hp-=ODMG*(v.w?3:1)*clamp(+v.u||1,.3,2.5)*dmgM(armOf(v.o))/strM(q.arm);if(b.hp>0)return;b.dead=true;b.d++;b.rs=now()+3000;const kn=v.o===myId?myName:((RP[v.o]&&RP[v.o].name)||'Pilot'),r=ref.child('kills').push({k:v.o,kn,ki:v.o===myId?pIcon():((RP[v.o]&&RP[v.o].ic)||''),vi:q.ic||'',v:v.v,vn:q.name,t:TS()});setTimeout(()=>r.remove().catch(()=>{}),5000)}
function updBots(dt,tn){if(!ref||phase!=='play'||!amHost())return;const tdm=isTdm();
for(const id in RP){const q=RP[id];if(!q.bot)continue;const b=BOT[id]||(BOT[id]={x:q.tx,z:q.tz,h:0,hp:100,dead:false,rs:0,cd:1.5,k:0,d:0,sd:1,sw:2,sg:'',st:0});
if(b.dead){if(tn>=b.rs){const s=SPW[Math.floor(Math.random()*4)];b.x=s[0];b.z=s[1];b.hp=100;b.dead=false}}
else{let tg=null,bd=1e9;const cand=(x,z,tm)=>{if(tdm&&tm===q.team)return;const d=Math.hypot(x-b.x,z-b.z);if(d<bd){bd=d;tg={x,z}}};
if(me&&!me.dead)cand(me.o.position.x,me.o.position.z,me.team);for(const o in RP){const r=RP[o];if(o!==id&&!r.dead)cand(r.x,r.z,r.team)}
let aim=b.h,mx=0,mz=0;if(tg){const dx=tg.x-b.x,dz=tg.z-b.z,d=bd||1;b.sw-=dt;if(b.sw<=0){b.sw=R(1,3);b.sd=-b.sd}const dir=d>18?1:d<10?-.6:0;mx=(dx/d*dir-dz/d*b.sd*.7)*14*spdM(q.arm);mz=(dz/d*dir+dx/d*b.sd*.7)*14*spdM(q.arm);aim=Math.atan2(dx,dz);
b.cd-=dt;if(b.cd<=0&&d<46){b.cd=(.6+Math.random()*.3)/fireM(q.arm);const a=aim+R(-.1,.1),r2=ref.child('shots').push({o:id,x:+(b.x+Math.sin(a)*2).toFixed(1),z:+(b.z+Math.cos(a)*2).toFixed(1),a:+a.toFixed(3),t:TS()});setTimeout(()=>r2.remove().catch(()=>{}),2500)}}
const P={x:b.x+mx*dt,z:b.z+mz*dt};coll(P,1.2*sizeM(q.arm));b.x=clamp(P.x,-128,128);b.z=clamp(P.z,-128,128);if(mx||mz)b.h=lerpA(b.h,Math.atan2(mx,mz),dt*8);
b.st-=dt;if(b.st<=0){b.st=.066;ref.child('pos/'+id).set({x:+b.x.toFixed(2),z:+b.z.toFixed(2),h:+b.h.toFixed(2),a:+aim.toFixed(2),vx:+mx.toFixed(1),vz:+mz.toFixed(1),t:TS()}).catch(()=>{})}}
const sg=Math.round(b.hp)+'|'+b.k+'|'+b.d+'|'+(b.dead?1:0);if(sg!==b.sg){b.sg=sg;ref.child('players/'+id).update({hp:Math.round(b.hp),k:b.k,d:b.d,dead:b.dead}).catch(()=>{})}}}
$('rmode').onchange=()=>{if(!amHost()){if(R_)$('rmode').value=R_.tmode||'ffa';return toast('Only the host can change the room.')}ref.child('tmode').set($('rmode').value).catch(e=>toast('Could not change: '+e.message))};
$('addBot').onclick=()=>{if(!ref||!amHost())return;const ps=(R_&&R_.players)||{},ids=Object.keys(ps);if(ids.length>=5)return;const n=ids.filter(i=>ps[i].bot).length+1,id='bot'+Date.now().toString(36)+n;ref.child('players/'+id).set({name:'Bot '+n,col:BCOL[n%4],ar:armLv(),ready:true,bot:1,x:0,z:0,h:0,a:0,hp:100,k:0,d:0,dead:false}).then(()=>{ref.child('players/'+id).onDisconnect().remove();ref.child('pos/'+id).onDisconnect().remove()}).catch(e=>toast('Could not add bot: '+e.message))};
$('rmBot').onclick=()=>{if(!ref||!amHost())return;const ps=(R_&&R_.players)||{},id=Object.keys(ps).filter(i=>ps[i].bot).pop();if(!id)return;ref.child('players/'+id).remove().catch(e=>toast(e.message));ref.child('pos/'+id).remove().catch(()=>{})};
$('rdur').onchange=()=>{if(!amHost()){if(R_)$('rdur').value=R_.duration;return toast('Only the host can change the room.')}ref.child('duration').set(+$('rdur').value).catch(e=>toast('Could not change: '+e.message))};$('rland').onchange=()=>{if(!amHost()){if(R_)$('rland').value=R_.land||'city';return toast('Only the host can change the room.')}ref.child('land').set($('rland').value).catch(e=>toast('Could not change: '+e.message))};
$('ready').onclick=()=>{aInit();lockLand();if(!ref)return;const v=!isReady(),b=$('ready');b.classList.add('ld');b.disabled=true;ref.child('players/'+myId+'/ready').set(v).catch(e=>toast('Could not update ready: '+e.message)).finally(()=>{b.classList.remove('ld');b.disabled=false})};
function beginOnline(d,ids){try{beginOnline2(d,ids)}catch(e){console.error(e);toast('Could not start the match.')}}
function beginOnline2(d,ids){clearRun();mode='online';dur=d.duration||120;startT=d.go;endT=d.go+dur*1000;phase='count';lastN=-1;
buildCity(d.land||'city',d.dens==null?.3:d.dens,hashStr(ref.key));const tdm=isTdm();for(const k in BOT)delete BOT[k];const tm0=Math.max(0,ids.indexOf(myId))%2;createMe(tdm?TCOL[tm0]:undefined);me.team=tdm?tm0:0;camPit=camP0();
ids.forEach((id,i)=>{const s=SPW[tdm?(i===4?4:(i%2)*2+((i>>1)%2)):i%5];if(id===myId)placeMe(s[0],s[1]);else{const q=mkRemote(id,tdm?Object.assign({},d.players[id],{col:TCOL[i%2]}):d.players[id]);q.team=tdm?i%2:0;q.x=q.tx=s[0];q.z=q.tz=s[1];q.h=q.th=Math.atan2(-s[0],-s[1]);q.aim=q.ta=q.h}});
CR.forEach(([x,z,k])=>{const m=new T.Mesh(new T.OctahedronGeometry(.9),bm(k==='h'?0x44ff88:0x33ccff));m.position.set(x,1.2,z);dyn.add(m);crates.push({x,z,k,m,taken:-1})});
$('feed').replaceChildren();uiPlay();aInit();showGo(d,ids)}
function showGo(d,ids){const L=$('goL');L.replaceChildren();ids.forEach(i=>{const v=d.players[i]||{},e=document.createElement('div');e.className='tag';e.textContent=(v.ic?v.ic+' ':'')+(v.name||'Pilot')+(v.bot?' (bot)':'');e.style.color=hx(v.col!=null?v.col:0xffffff);L.append(e)});$('goN').textContent=5;show('goPop')}
function updOnline(dt,tn){updBots(dt,tn);
for(const id in RP){const q=RP[id],k=Math.min(1,dt*16),ag=q.st?clamp((tn-q.st)/1000,0,.3):0;let gx=q.tx+(q.vx||0)*ag,gz=q.tz+(q.vz||0)*ag;{const b=q.buf;if(b&&b.length){const rt=tn-130;while(b.length>2&&b[1].t<=rt)b.shift();const a=b[0],c=b[1];if(c&&rt>a.t){const f=clamp((rt-a.t)/Math.max(1,c.t-a.t),0,1);gx=a.x+(c.x-a.x)*f;gz=a.z+(c.z-a.z)*f;q.th=lerpA(a.h,c.h,f);q.ta=lerpA(a.a,c.a,f)}else{gx=a.x;gz=a.z;q.th=a.h;q.ta=a.a}}}if(Math.hypot(gx-q.x,gz-q.z)>14){q.x=gx;q.z=gz}q.px=q.x;q.pz=q.z;q.x+=(gx-q.x)*k;q.z+=(gz-q.z)*k;q.h=lerpA(q.h,q.th,dt*12);q.aim=lerpA(q.aim,q.ta,dt*12);
const o=q.o;o.position.set(q.x,0,q.z);o.rotation.y=q.h;q.m.up.rotation.y=wrap(q.aim-q.h);const sp=Math.hypot(q.x-q.px,q.z-q.pz)/Math.max(dt,.001);q.ph+=dt*sp*.55;const sw=Math.sin(q.ph)*.7*Math.min(1,sp/17);q.m.legs[0].rotation.x=sw;q.m.legs[1].rotation.x=-sw;
o.visible=!q.dead;q.bar.visible=!q.dead;q.bc.visible=!q.dead;q.bar.position.set(q.x,5.4*sizeM(q.arm),q.z);q.bar.quaternion.copy(cam.quaternion);const f=clamp(q.hp/100,0,1);q.fg.scale.x=Math.max(.001,f);q.fg.position.x=-(1-f)*1.4;q.bc.position.set(q.x,30,q.z)}
const cyc=Math.floor((tn-startT)/CYC);
for(const c of crates){const av=c.taken!==cyc&&tn>=startT;c.m.visible=av;if(!av)continue;c.m.rotation.y+=dt*2;c.m.position.y=1.2+Math.sin(gT*3+c.x)*.25;
if(phase==='play'&&me&&!me.dead&&Math.hypot(c.x-me.o.position.x,c.z-me.o.position.z)<2.8*sizeM(me.arm)){if(c.k==='h'){if(me.hp>=100)continue;me.hp=Math.min(100,me.hp+35);say('REPAIR')}else{me.en=Math.min(100,me.en+50);say('ENERGY')}c.taken=cyc;sfx('pick')}}
sendT-=dt;if(ref&&me&&phase!=='over'&&sendT<=0){sendT=.066;const p=me.o.position,er=e=>{if(!updOnline.w){updOnline.w=1;toast('Cannot sync with other pilots: '+e.message)}};ref.child('pos/'+myId).set({x:+p.x.toFixed(2),z:+p.z.toFixed(2),h:+me.yaw.toFixed(2),a:+me.aim.toFixed(2),vx:+(me.dead?0:me.vx).toFixed(1),vz:+(me.dead?0:me.vz).toFixed(1),t:TS()}).catch(er);const sg=Math.round(me.hp)+'|'+me.kills+'|'+me.deaths+'|'+(me.dead?1:0);if(sg!==updOnline.sg){updOnline.sg=sg;ref.child('players/'+myId).update({hp:Math.round(me.hp),k:me.kills,d:me.deaths,dead:!!me.dead}).catch(er)}}}
function finishOnline(){if(phase==='over'||!me)return;phase='over';const arr=[me].concat(Object.values(RP)).sort((a,b)=>(b.kills-a.kills)||(a.deaths-b.deaths)),top=arr[0].kills,tied=arr.filter(p=>p.kills===top).length>1,mine=me.kills===top,res0=mine?(tied?'draw':'win'):'loss',tdm=isTdm(),ts=[0,0];arr.forEach(p=>{ts[p.team|0]+=p.kills});const res=tdm?(ts[0]===ts[1]?'draw':(ts[me.team|0]>ts[1-(me.team|0)]?'win':'loss')):res0,bg=Object.values(RP).some(q=>q.bot);
const reward=Math.floor(me.kills/2)+(res==='win'?4:0),rid='on-'+(ref?ref.key:'')+'-'+startT+'-'+myId;let rtxt=bg?'Practice match with bots: no coins or stats':'';
if(!bg&&recordOnce(rid)){STATS.played++;STATS.kills+=me.kills;if(res==='win'){STATS.wins++;STATS.ow++}else if(res==='loss')STATS.losses++;else STATS.draws++;xp+=10*me.kills+(res==='win'?50:res==='draw'?20:10);ls.set('vsMechXP',xp);pushProfile();addCoins(reward);saveStats();missionTick(me.kills,res==='win');rtxt=reward?'+'+reward+(reward>1?' coins':' coin')+' ('+me.kills+' kills)':'No coins this time ('+me.kills+' kills)';submitLeader(res,me.kills).catch(()=>{})}
if(bg&&recordOnce(rid)){const bc=res==='win'?1:0;if(bc){addCoins(bc);rtxt='+'+bc+' coins (bot match)'}}
if(ref)ref.child('status').transaction(c=>c==='live'?'finished':undefined).catch(()=>{});
endScreen(res==='win'?'VICTORY':res==='draw'?'DRAW':'DEFEATED','MATCH OVER',(tdm?['Blue '+ts[0]+' – '+ts[1]+' Red']:[]).concat(arr.map((p,i)=>(i+1)+'. '+(p.ic?p.ic+' ':'')+p.name+' — '+p.kills+' kills'+(tdm?(p.team?' (Red)':' (Blue)'):''))),rtxt)}
async function exitRoom(rm){useArm=-1;const botIds=(amHost()&&R_&&R_.players)?Object.keys(R_.players).filter(i=>R_.players[i].bot):[];unsubs.forEach(f=>f());unsubs=[];clearRun();resetChat();const r=ref;ref=null;R_=null;phase='idle';mode='home';paused=false;hide('pauseOv');hideGameUI();hide('end');makeShow();show('menu');showCard('home');setWake(false);
if(r&&rm){try{await r.child('players/'+myId).onDisconnect().cancel();await r.child('pos/'+myId).onDisconnect().cancel();await r.child('pos/'+myId).remove();await r.child('players/'+myId).remove();for(const i of botIds){await r.child('players/'+i).remove();await r.child('pos/'+i).remove()}if(!(await r.child('players').get()).val())await r.remove()}catch(e){}}}
$('again').onclick=withLoad($('again'),async()=>{if(mode==='camp'){startCampaign();return}
if(!ref)return;if(!R_||R_.status!=='finished'){toast('Waiting for the match to close…');return}const u={go:null};for(const i in (R_.players||{})){u['players/'+i+'/ready']=!!R_.players[i].bot;u['players/'+i+'/k']=0;u['players/'+i+'/d']=0;u['players/'+i+'/hp']=100;u['players/'+i+'/dead']=false}u.status='waiting';try{await ref.update(u)}catch(e){toast('Could not restart: '+e.message)}});
async function submitLeader(res,kills){if(!db)return;await db.ref('mechLeaderboard/'+myId).transaction(c=>{c=c||{id:myId,name:myName,wins:0,losses:0,draws:0,played:0,kills:0};c.name=myName;c.played=(c.played||0)+1;c.kills=(c.kills||0)+kills;{const w=weekId();if(c.wkId!==w){c.wkId=w;c.wk=0}c.wk=(c.wk||0)+kills}const k=res==='win'?'wins':res==='loss'?'losses':'draws';c[k]=(c[k]||0)+1;c.updatedAt=MechDatabase.ServerValue.TIMESTAMP;return c})}
const weekId=()=>Math.floor(Date.now()/6048e5);let LBD=[],lbTab='w';
const LBT=[['w','Wins',x=>x.wins||0,x=>(x.wins||0)+' W · '+(x.kills||0)+' K'],['k','Kills',x=>x.kills||0,x=>(x.kills||0)+' K'],['wk','This week',x=>x.wkId===weekId()?(x.wk||0):0,x=>(x.wk||0)+' K'],['b','Campaign',x=>x.best||0,x=>(x.best||0)+' pts']];
function drawLeader(){const r=$('lead');r.replaceChildren();const t=LBT.find(z=>z[0]===lbTab)||LBT[0],a=LBD.filter(x=>t[2](x)>0).sort((p,q)=>t[2](q)-t[2](p)).slice(0,10);if(!a.length){const e=document.createElement('div');e.className='li';e.textContent='No results yet';r.append(e);return}a.forEach((x,i)=>{const e=document.createElement('div');e.className='li';const n=document.createElement('span');n.textContent=(i+1)+'. '+String(x.name||'Pilot');const w=document.createElement('b');w.textContent=t[3](x);e.append(n,w);r.append(e)})}
{const bx=$('lbTabs');LBT.forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t[1];b.setAttribute('aria-pressed',String(t[0]===lbTab));b.onclick=()=>{lbTab=t[0];[...bx.children].forEach(c=>c.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');drawLeader()};bx.append(b)})}
function loadLeader(){if(!db)return;db.ref('mechLeaderboard').orderByChild('wins').limitToLast(100).on('value',s=>{LBD=[];s.forEach(x=>{LBD.push(x.val())});drawLeader()},e=>{$('lead').textContent='Leaderboard unavailable: '+e.message})}
async function submitBest(sc){if(!db||!sc)return;try{await db.ref('mechLeaderboard/'+myId).transaction(c=>{c=c||{id:myId,name:myName,wins:0,losses:0,draws:0,played:0,kills:0};if(sc<=(c.best||0))return;c.name=myName;c.best=sc;return c})}catch(e){}}
/* ---------- daily missions ---------- */
function getDaily(){const day=new Date().toDateString();let D=ls.get('vsMechDaily',null);if(!D||D.day!==day){const n=Math.floor(Date.now()/864e5);D={day,m:[{t:'k',n:10,g:0,r:5,done:0},{t:'p',n:1,g:0,r:3,done:0},{t:'w',n:1,g:0,r:7,done:0}]};ls.set('vsMechDaily',D)}return D}
const MTX={k:n=>'Destroy '+n+' enemies online',p:n=>'Finish '+n+' online match',w:n=>'Win '+n+' online match'};
function renderMissions(){const D=getDaily(),b=$('dm');b.replaceChildren();D.m.forEach(m=>{const e=document.createElement('div');e.className='tag'+(m.done?' on':'');const a=document.createElement('span');a.textContent=MTX[m.t](m.n);const c=document.createElement('span');c.textContent=m.done?'Done +'+m.r:m.g+'/'+m.n+' · '+m.r+' coins';e.append(a,c);b.append(e)})}
function missionTick(kl,win){const D=getDaily();D.m.forEach(m=>{if(m.done)return;m.g+=m.t==='k'?kl:m.t==='p'?1:(win?1:0);if(m.g>=m.n){m.g=m.n;m.done=1;addCoins(m.r);toast('Mission complete: +'+m.r+' coins')}});ls.set('vsMechDaily',D);renderMissions();updHome();pushProfile()}
loadLeader();
/* ---------- public lobby chat (Stats screen, messages vanish after 5 min) ---------- */
const CHAT_TTL=300000;let lastChat=0;
function addChat(m){if(!m||typeof m.text!=='string')return;const id=m.id||'',ts=Number(m.time);if(ts&&ts<=now()-CHAT_TTL)return;if(id&&document.querySelector('[data-chat-id="'+CSS.escape(id)+'"]'))return;const el=document.createElement('div');el.className='msg';if(id)el.dataset.chatId=id;if(ts)el.dataset.ts=String(ts);const b=document.createElement('b');b.textContent=(m.ic?m.ic+' ':'')+String(m.name||'Pilot').slice(0,24)+' ';const t=document.createElement('span');t.textContent=String(m.text).slice(0,180);const tm=document.createElement('time');tm.textContent=ts?new Date(ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';el.append(b,t,tm);const L=$('chatLog');L.append(el);L.scrollTop=L.scrollHeight;while(L.children.length>60)L.firstChild.remove()}
$('chatForm').onsubmit=async e=>{e.preventDefault();const text=$('chatText').value.trim();if(!text)return;if(!db||!connected)return toast('Chat needs a connection.');const n=Date.now();if(n-lastChat<1800)return toast('Please wait before sending another message.');lastChat=n;try{const r=db.ref('mechLobbyChat').push();await r.set({id:r.key,playerId:myId,name:myName,ic:pIcon(),text:text.slice(0,180),time:TS()});$('chatText').value=''}catch(err){toast('Chat send failed: '+err.message)}};
function startChat(){if(!db)return;const r=db.ref('mechLobbyChat').limitToLast(40);r.on('child_added',s=>addChat(s.val()),e=>{$('chatHint').textContent='Chat unavailable: '+e.message});r.on('child_removed',s=>{const el=document.querySelector('[data-chat-id="'+CSS.escape(s.key)+'"]');if(el)el.remove()});$('chatHint').textContent='Public chat. Be kind.'}
async function purgeChat(){if(!db||!connected)return;try{const cut=now()-CHAT_TTL,s=await db.ref('mechLobbyChat').orderByKey().limitToFirst(50).once('value'),up={};s.forEach(x=>{const t=Number(x.val()&&x.val().time);if(!t||t<=cut)up[x.key]=null});if(Object.keys(up).length)await db.ref('mechLobbyChat').update(up)}catch(e){}}
if(db){startChat();setTimeout(purgeChat,4000);setInterval(()=>{const cut=now()-CHAT_TTL;document.querySelectorAll('#chatLog .msg[data-ts]').forEach(el=>{if(Number(el.dataset.ts)<=cut)el.remove()});purgeChat()},30000)}else $('chatHint').textContent='Chat needs a connection.';
/* ---------- room chat: lobby, during the match, and after it ---------- */
const rMsgs=new Set();let unread=0,chatOpen=false,lastRC=0;
function rcLine(m){const el=document.createElement('div');el.className='msg';const b=document.createElement('b');b.textContent=(m.ic?m.ic+' ':'')+String(m.name||'Pilot').slice(0,24)+' ';const t=document.createElement('span');t.textContent=String(m.text).slice(0,180);el.append(b,t);return el}
function updChatBtn(){$('chatBtn').textContent=unread?'CHAT ('+unread+')':'CHAT'}
function addRoomMsg(m){if(!m||typeof m.text!=='string'||!m.id||rMsgs.has(m.id))return;rMsgs.add(m.id);
['lobLog','mLog','endLog'].forEach(i=>{const L=$(i);L.append(rcLine(m));L.scrollTop=L.scrollHeight;while(L.children.length>60)L.firstChild.remove()});
if(phase==='count'||phase==='play'||phase==='ending'){if(chatOpen)return;if(m.pid!==myId){unread++;updChatBtn()}const f=$('feed'),e=rcLine(m);f.append(e);while(f.children.length>3)f.firstChild.remove();setTimeout(()=>e.remove(),7000)}}
function openChat(on){chatOpen=on;$('mChat').hidden=!on;if(on){unread=0;updChatBtn();$('feed').replaceChildren();fireH=false;for(const k in keys)keys[k]=0;stick.on=false;hide('jb');const L=$('mLog');L.scrollTop=L.scrollHeight;$('mText').focus()}else $('mText').blur()}
function resetChat(){rMsgs.clear();unread=0;['lobLog','mLog','endLog'].forEach(i=>$(i).replaceChildren());$('feed').replaceChildren();openChat(false);updChatBtn()}
function sendRoom(inp){const text=inp.value.trim();if(!text)return;if(!ref||!connected)return toast('Chat needs a connection.');const n=Date.now();if(n-lastRC<1000)return toast('Slow down a little.');lastRC=n;const r=ref.child('chat').push();r.set({id:r.key,pid:myId,name:myName,ic:pIcon(),text:text.slice(0,180),time:TS()}).catch(er=>toast('Chat send failed: '+er.message));inp.value=''}
$('chatBtn').onclick=()=>openChat(!chatOpen);
{const e=$('emo');['😂','👍','🔥','GG','😎'].forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onpointerdown=ev=>ev.stopPropagation();b.onclick=()=>sendRoom({value:t});e.append(b)})}
{const q=document.createElement('div');q.className='seg';['GG','Nice!','Help!','👍','😂'].forEach(t=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>sendRoom({value:t});q.append(b)});$('mChat').insertBefore(q,$('mLog'))}
[['lobForm','lobText'],['mForm','mText'],['endForm','endText']].forEach(([f,t])=>$(f).onsubmit=e=>{e.preventDefault();sendRoom($(t))});
/* ================= UI plumbing ================= */
const CARDS=['home','cCamp','cCreate','cJoin','lobby','setC','shopC','socC','cPw'];
function showCard(id){CARDS.forEach(c=>{$(c).hidden=c!==id});if(id!=='cJoin')watchRooms(false)}
function lockLand(){if(!TOUCHCAP)return;try{const so=screen.orientation,de=document.documentElement,l=()=>{if(so&&so.lock)so.lock('landscape').catch(()=>{})};if(!document.fullscreenElement&&de.requestFullscreen)de.requestFullscreen().then(l).catch(l);else l()}catch(e){}}
/* FIX #5: wipe the HUD text cache and the leftover online scoreboard whenever a run starts, so setT() can't skip a needed update */
function resetHud(){for(const k in hudC)delete hudC[k];$('sb').replaceChildren()}
function uiPlay(){hide('menu');hide('end');hide('pauseOv');resetHud();show('hud');$('c').style.cursor='crosshair';show('tbar');$('pauseBtn').hidden=mode!=='camp';$('chatBtn').hidden=mode!=='online';$('emo').hidden=mode!=='online';unread=0;updChatBtn();openChat(false);show('bf');show('br');show('bd');show('bs');if(TOUCHCAP){show('zone');show('orbit')}else{$('bf').hidden=$('br').hidden=$('bd').hidden=$('bs').hidden=true}showM&&(showM.root.visible=false);setWake(true);ambLast=''}
function hideGameUI(){openChat(false);$('c').style.cursor='';['hud','tbar','zone','orbit','jb','bf','br','bd','bs','bb','rot','emo','goPop'].forEach(hide);$('feed').replaceChildren();if(showM)showM.root.visible=true}
function endScreen(title,kick,lines,reward){hideGameUI();phase='over';$('eK').textContent=kick;$('eT').textContent=title;const l=$('eL');l.replaceChildren();lines.forEach(t=>{const e=document.createElement('div');e.className='tag';e.textContent=t;l.append(e)});if(shots>0){const e=document.createElement('div');e.className='tag';e.textContent='Accuracy '+Math.round(100*Math.min(1,hitsN/shots))+'% · Best streak '+bestS;l.append(e)}$('eR').textContent=reward||'';$('endChat').hidden=mode!=='online';if(showM)showM.root.visible=false;show('end');setWake(false)}
function toMenu(){useArm=-1;if(mode==='online'&&ref)return exitRoom(true);clearRun();phase='idle';mode='home';paused=false;hide('pauseOv');hideGameUI();hide('end');makeShow();show('menu');showCard('home');setWake(false)}
$('leave').onclick=withLoad($('leave'),()=>toMenu());$('eLeave').onclick=withLoad($('eLeave'),()=>toMenu());$('lv2').onclick=withLoad($('lv2'),()=>exitRoom(true));$('quit').onclick=withLoad($('quit'),()=>toMenu());
function doPause(on){if(on===paused)return;if(on){if(mode!=='camp'||phase!=='play')return;paused=true;show('pauseOv');fireH=false;stick.on=false;hide('jb');try{ac&&ac.suspend()}catch(e){}}else{paused=false;hide('pauseOv');last=performance.now();try{ac&&ac.resume()}catch(e){}}}
$('pauseBtn').onclick=()=>doPause(true);$('resume').onclick=()=>doPause(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseInputs();doPause(true)}else if(phase!=='idle')setWake(true)});
function seg(id,key,opts,cb){const el=$(id);el.replaceChildren();opts.forEach(([l,v])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.setAttribute('aria-pressed',String(ST[key]===v));b.onclick=()=>{ST[key]=v;saveS();[...el.children].forEach(c=>c.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');if(cb)cb(v)};el.append(b)})}
const prev=()=>{if(phase==='idle')buildCity(ST.land,ST.dens,7)};
seg('s_diff','diff',[['Easy',0],['Normal',1],['Hard',2]]);seg('s_land','land',LANDS,prev);seg('s_land2','land',LANDS,prev);seg('s_dens','dens',[['Few',.15],['Some',.4],['Many',.7]],prev);seg('s_dens2','dens',[['Some',.4],['Many',.7]],prev);
seg('s_mus','music',[['On',true],['Off',false]]);seg('s_fs','fs',[['Small','s'],['Medium','m'],['Large','l']],applyFs);
$('s_vol').value=ST.vol;$('s_vol').oninput=e=>{ST.vol=+e.target.value;saveS();if(mg)mg.gain.value=ST.vol*.7};$('s_sens').value=ST.sens;$('s_sens').oninput=e=>{ST.sens=+e.target.value;saveS()};
function applyFs(){document.documentElement.style.setProperty('--fsz',{s:78,m:96,l:120}[ST.fs]+'px');$('oSnd').textContent=muted?'🔇':'🔊'}applyFs();
$('oSnd').onclick=()=>{aInit();muted=!muted;ST.snd=!muted;saveS();applyFs()};
$('hPrev').onclick=()=>swapMech(-1);$('hNext').onclick=()=>swapMech(1);$('onX').onclick=()=>hide('onPanel');$('hMisB').onclick=()=>$('oSoc').click();
LANDS.forEach(([l,v])=>{const o=document.createElement('option');o.value=v;o.textContent=l;$('rland').append(o)});
$('mCamp').onclick=()=>{hide('onPanel');showCard('cCamp');prev()};
$('mOn').onclick=()=>{if(!db)return toast('Online needs a connection.');$('onPanel').hidden=!$('onPanel').hidden};
$('mCreate').onclick=()=>{showCard('cCreate');prev()};$('mJoin').onclick=()=>{showCard('cJoin');watchRooms(true)};$('backJ').onclick=()=>showCard('home');
$('create').onclick=withLoad($('create'),()=>createRoom());
$('vsQuick').onclick=withLoad($('vsQuick'),async()=>{if(!db)return toast('Online needs a connection.');if(!shopLoaded)return toast('Still loading your mechs…');
try{await nameReady;await authReady();const rooms=(await db.ref('mechRooms').orderByChild('created').limitToLast(40).get()).val()||{};
const code=Object.keys(rooms).reverse().find(k=>{const d=rooms[k],c=Object.keys(d.players||{}).length;return d.status==='waiting'&&c>0&&c<5&&!d.pw&&!(d.tier>=0&&d.tier>SHOP.arm)});
if(code)return await joinRoom(code);$('roomName').value=(myName+"'s room").slice(0,24);await createRoom()}catch(e){toast('Quick match failed: '+e.message)}});$('roomName').onkeydown=e=>{if(e.key==='Enter')$('create').click()};
/* landscape popup is compulsory: it shows whenever a touch screen is upright, in every phase, and goes away only when the screen is landscape again */
let rotFn=null;const upright=()=>TOUCHCAP&&innerHeight>innerWidth,ROT0=$('rotTxt').textContent;
function askRot(fn){if(fn)rotFn=fn;releaseInputs();if($('rotPop').hidden){show('rotPop');if(mode==='camp'&&phase==='play')doPause(true)}try{$('rotOk').focus()}catch(e){}}
function syncRot(){if(!TOUCHCAP)return;const up=upright(),pop=!$('rotPop').hidden;if(up){if(!pop)askRot();else releaseInputs()}else if(pop){hide('rotPop');rotFn=null;$('rotTxt').textContent=ROT0}}
$('rotOk').onclick=()=>{lockLand();setTimeout(()=>{syncRot();if(upright())$('rotTxt').textContent='Your screen is still upright. Turn your phone sideways and switch off rotation lock to continue.'},600)};
addEventListener('resize',syncRot);addEventListener('orientationchange',syncRot);syncRot();
$('start').onclick=()=>{const b=$('start');if(upright()&&!b.asked){b.asked=1;return askRot(()=>$('start').onclick())}b.asked=0;if(b.classList.contains('ld'))return;b.classList.add('ld');setTimeout(()=>{try{startCampaign()}finally{b.classList.remove('ld')}},50)};
function fillIcons(){const e=$('iconSel');e.replaceChildren();const L=Math.min(pLvl(),ICONS.length);for(let i=0;i<L;i++){const o=document.createElement('option');o.value=ICONS[i];o.textContent=ICONS[i]+' Level '+(i+1);e.append(o)}e.value=pIcon()}
$('iconSel').onchange=e=>{profPick=e.target.value;pushProfile();updHome()};
seg('s_cam','cam',[['Chase','c'],['Overhead','o']]);function applyFo(){document.documentElement.style.setProperty('--fop',ST.fo)}applyFo();$('s_fo').value=ST.fo;$('s_fo').oninput=e=>{ST.fo=+e.target.value;saveS();applyFo()};
{const o=document.createElement('option');o.value=-1;o.textContent="Each pilot's own";$('tierO').append(o);for(let n=0;n<=10;n++){const q=document.createElement('option');q.value=n;q.textContent=TN[n]+' (Lv '+n+')';$('tierO').append(q)}}
$('oSet').onclick=()=>{fillIcons();showCard('setC')};$('oShop').onclick=()=>{shopTab='arm';renderShop();showCard('shopC')};$('oSoc').onclick=()=>{renderMissions();showCard('socC')};
document.querySelectorAll('[data-back]').forEach(b=>{b.onclick=()=>showCard('home')});
function renderShop(msg){if(!shopLoaded){$('coinLine').replaceChildren(loadingEl('Loading your coins… (needs a connection)'));$('shopMsg').textContent='';$('shopList').replaceChildren();return}
$('coinLine').textContent='Coins: '+SHOP.coins+'. Campaign: 1 coin for a win. Online: 1 coin per 2 kills, +4 for the winner. Bot match: 1 coin for a win.';$('shopMsg').textContent=msg||'';$('tArm').setAttribute('aria-pressed',String(shopTab==='arm'));$('tCol').setAttribute('aria-pressed',String(shopTab==='col'));$('tGear').setAttribute('aria-pressed',String(shopTab==='gear'));const L=$('shopList');L.replaceChildren();
if(shopTab==='arm'){for(let n=0;n<=10;n++){const own=n<=SHOP.arm,cur=n===SHOP.use,next=n===SHOP.arm+1,d=document.createElement('div');d.className='shr';d.style.opacity=own||next?1:.5;const s=document.createElement('span'),t=document.createElement('b');t.textContent=TN[n]+' (Lv '+n+')';const sm=document.createElement('small');sm.textContent='Size '+sizeM(n).toFixed(1)+'x · Strength '+strM(n).toFixed(1)+'x · Speed '+spdM(n).toFixed(2)+'x · Fire '+fireM(n).toFixed(2)+'x · Damage '+dmgM(n).toFixed(1)+'x';s.append(t,document.createElement('br'),sm);
const b=document.createElement('button');b.className='b';b.textContent=cur?'In use':own?'Use':'Buy '+ARMC[n];if(next)b.style.borderColor='var(--yl)';
b.onclick=()=>{if(own){if(!cur){SHOP.use=n;saveShop();sfx('pick');makeShow();renderShop('Switched to '+TN[n]+'.')}return}if(!next)return renderShop('Buy '+TN[SHOP.arm+1]+' first.');if(SHOP.coins<ARMC[n])return renderShop('Not enough coins. '+TN[n]+' costs '+ARMC[n]+'.');SHOP.coins-=ARMC[n];SHOP.arm=SHOP.use=n;saveShop();sfx('pick');makeShow();renderShop('Upgraded to '+TN[n]+'.')};d.append(s,b);L.append(d)}}
else if(shopTab==='gear'){renderGear(L)}else{const g=document.createElement('div');g.className='pg';COLS.forEach(c=>{const own=SHOP.own[c[0]],eq=SHOP.col===c[0],b=document.createElement('button'),i=document.createElement('i');i.style.background=hx(c[2]);if(eq)i.style.outline='3px solid #fff';b.append(i,document.createTextNode(eq?'ON':own?'✓':c[3]));
b.onclick=()=>{if(own){SHOP.col=c[0]}else if(SHOP.coins>=c[3]){SHOP.coins-=c[3];SHOP.own[c[0]]=1;SHOP.col=c[0];sfx('pick')}else return renderShop('Not enough coins. '+c[1]+' costs '+c[3]+'.');saveShop();makeShow();renderShop()};g.append(b)});L.append(g)}updSave()}
function renderGear(L){
UPS.forEach(([k,t,sub])=>{const lv=upg(k),d=document.createElement('div');d.className='shr';const sp=document.createElement('span'),b1=document.createElement('b');b1.textContent=t+' (Lv '+lv+'/5)';const sm=document.createElement('small');sm.textContent=sub+' per level';sp.append(b1,document.createElement('br'),sm);const b=document.createElement('button');b.className='b';b.textContent=lv>=5?'MAX':'Buy '+UPC[lv];b.onclick=()=>{if(lv>=5)return;if(SHOP.coins<UPC[lv])return renderShop('Not enough coins. '+t+' costs '+UPC[lv]+'.');SHOP.coins-=UPC[lv];SHOP.own[k]=lv+1;saveShop();sfx('pick');renderShop(t+' upgraded.')};d.append(sp,b);L.append(d)});
WPS.forEach(([k,t,sub,c])=>{const own=k==='rifle'||!!SHOP.own['w_'+k],cur=wsel()===k,d=document.createElement('div');d.className='shr';const sp=document.createElement('span'),b1=document.createElement('b');b1.textContent=t;const sm=document.createElement('small');sm.textContent=sub;sp.append(b1,document.createElement('br'),sm);const b=document.createElement('button');b.className='b';b.textContent=cur?'In use':own?'Equip':'Buy '+c;b.onclick=()=>{if(cur)return;if(!own){if(SHOP.coins<c)return renderShop('Not enough coins. '+t+' costs '+c+'.');SHOP.coins-=c;SHOP.own['w_'+k]=1}SHOP.own.w=k;saveShop();sfx('pick');renderShop(t+' equipped.')};d.append(sp,b);L.append(d)})}
$('tGear').onclick=()=>{shopTab='gear';renderShop()};
$('tArm').onclick=()=>{shopTab='arm';renderShop()};$('tCol').onclick=()=>{shopTab='col';renderShop()};
/* ================= HUD + radar ================= */
const rdc=$('rd').getContext('2d');
function radar(){const c=rdc,h=60;c.clearRect(0,0,120,120);c.strokeStyle='rgba(25,211,255,.3)';c.beginPath();c.arc(h,h,h-2,0,TAU);c.stroke();c.beginPath();c.arc(h,h,28,0,TAU);c.stroke();const pp=me.o.position,cy=Math.cos(camYaw),sy=Math.sin(camYaw);
const dot=(x,z,col,r)=>{const wx=(x-pp.x)/90*h,wz=(z-pp.z)/90*h;let dx=wx*cy-wz*sy,dz=wx*sy+wz*cy;const d=Math.hypot(dx,dz),far=d>h-5;if(far){dx*=(h-5)/d;dz*=(h-5)/d}c.globalAlpha=far?.5:1;c.fillStyle=col;c.beginPath();c.arc(h+dx,h+dz,r,0,TAU);c.fill();c.globalAlpha=1};
if(mode==='camp'){for(const e of S.e)dot(e.o.position.x,e.o.position.z,e.type==='boss'?'#ff2299':'#ff4444',e.type==='boss'?5:3)}
else{for(const k of crates)if(k.m.visible)dot(k.x,k.z,k.k==='h'?'#44ff88':'#33ccff',3);for(const id in RP){const q=RP[id];if(!q.dead)dot(q.x,q.z,hx(q.col),4)}}
c.fillStyle='#22ffff';c.beginPath();c.arc(h,h,3.5,0,TAU);c.fill()}
const hudC={};function setT(id,t){if(hudC[id]!==t){hudC[id]=t;$(id).textContent=t}}
let ambLast='';
function hud(tn){const p=me;$('hpb').style.width=p.hp+'%';$('enb').style.width=p.en+'%';$('bs').classList.toggle('rdy',p.en>=100);$('br').style.opacity=p.rc>0?.4:1;
if(mode==='camp'){setT('i1','SCORE '+S.sc);setT('i2','WAVE '+S.wave+'/'+S.maxW+' · '+S.e.length+' hostiles');const bo=S.e.find(e=>e.type==='boss');$('bb').hidden=!bo;if(bo)$('bb').firstChild.style.width=100*bo.hp/bo.mhp+'%';setT('sb','')}
else{const left=Math.max(0,Math.ceil((endT-tn)/1000));setT('i1',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));setT('i2','KILLS '+p.kills+' · DEATHS '+p.deaths);
const arr=[p].concat(Object.values(RP)).sort((a,b)=>b.kills-a.kills),key=arr.map(a=>a.name+a.kills).join('|');if(key!==ambLast){ambLast=key;const s=$('sb');s.replaceChildren();arr.forEach(a=>{const d=document.createElement('div');d.textContent=(a.ic?a.ic+' ':'')+a.name+'  '+a.kills;d.style.color=hx(a.col);s.append(d)})}}
if(gT-radT>.05||gT<radT){radT=gT;radar()}}
let radT=0;
const tg=$('tg'),tgc=tg.getContext('2d'),TV=new T.Vector3();
function drawTg(dt){const W=innerWidth,H=innerHeight;if(tg.width!==W||tg.height!==H){tg.width=W;tg.height=H}const c=tgc;c.clearRect(0,0,W,H);if(!me||me.dead||(phase!=='play'&&phase!=='count'))return;
const pp=me.o.position,L=[];
if(mode==='camp'&&S){for(const e of S.e)L.push({x:e.o.position.x,z:e.o.position.z,y:e.type==='drone'?3:e.r*2+1.5,hp:e.hp/e.mhp,al:0})}
else if(mode==='online'){for(const id in RP){const q=RP[id];if(q.dead)continue;L.push({x:q.x,z:q.z,y:6.4*sizeM(q.arm),hp:q.hp/100,al:isTdm()&&q.team===me.team,nm:q.name})}}
let lock=null,bd=.22;for(const t of L){if(t.al)continue;const dx=t.x-pp.x,dz=t.z-pp.z;if(Math.hypot(dx,dz)>AIMR+14)continue;const df=Math.abs(wrap(Math.atan2(dx,dz)-me.aim));if(df<bd){bd=df;lock=t}}
c.lineWidth=2;c.textAlign='center';c.font='700 11px system-ui,sans-serif';
for(const t of L){const d=Math.hypot(t.x-pp.x,t.z-pp.z),col=t.al?'#44ff88':t===lock?'#ff3d9a':'#ffe04a';TV.set(t.x,t.y,t.z).project(cam);const beh=TV.z>1;let sx=(TV.x*.5+.5)*W,sy=(-TV.y*.5+.5)*H;
if(beh||sx<24||sx>W-24||sy<24||sy>H-24){if(d>90)continue;let dx=sx-W/2,dy=sy-H/2;if(beh){dx=-dx;dy=-dy}const an=Math.atan2(dy,dx),r=Math.min((W/2-30)/Math.max(.01,Math.abs(Math.cos(an))),(H/2-30)/Math.max(.01,Math.abs(Math.sin(an)))),ax=W/2+Math.cos(an)*r,ay=H/2+Math.sin(an)*r;c.save();c.translate(ax,ay);c.rotate(an);c.fillStyle=col;c.globalAlpha=.85;c.beginPath();c.moveTo(11,0);c.lineTo(-7,-8);c.lineTo(-7,8);c.closePath();c.fill();c.restore();c.globalAlpha=1;continue}
const z=clamp(1400/(d+20),14,60),k=z*.35;c.strokeStyle=col;c.fillStyle=col;c.beginPath();for(const[ax,ay]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.moveTo(sx+ax*z,sy+ay*(z-k));c.lineTo(sx+ax*z,sy+ay*z);c.lineTo(sx+ax*(z-k),sy+ay*z)}c.stroke();
c.fillStyle='rgba(0,0,0,.55)';c.fillRect(sx-z,sy-z-9,z*2,4);c.fillStyle=col;c.fillRect(sx-z,sy-z-9,z*2*clamp(t.hp,0,1),4);c.fillText(Math.round(d)+'m'+(t.nm?' · '+t.nm:''),sx,sy+z+12)}
if(hitM>0){hitM-=dt;c.strokeStyle='#fff';c.lineWidth=3;const x=W/2,y=H/2;c.beginPath();c.moveTo(x-10,y-10);c.lineTo(x-4,y-4);c.moveTo(x+10,y-10);c.lineTo(x+4,y-4);c.moveTo(x-10,y+10);c.lineTo(x-4,y+4);c.moveTo(x+10,y+10);c.lineTo(x+4,y+4);c.stroke()}
if(dmgArr.length){const fx0=-Math.sin(camYaw),fz0=-Math.cos(camYaw),rx0=Math.cos(camYaw),rz0=-Math.sin(camYaw);for(let i=dmgArr.length-1;i>=0;i--){const a=dmgArr[i];a.t-=dt;if(a.t<=0){dmgArr.splice(i,1);continue}const dx=a.x-pp.x,dz=a.z-pp.z,sx=dx*rx0+dz*rz0,sy=-(dx*fx0+dz*fz0),an=Math.atan2(sy,sx);c.save();c.translate(W/2+Math.cos(an)*110,H/2+Math.sin(an)*110);c.rotate(an);c.globalAlpha=Math.min(1,a.t*1.5);c.fillStyle='#ff2233';c.beginPath();c.moveTo(16,0);c.lineTo(-8,-12);c.lineTo(-3,0);c.lineTo(-8,12);c.closePath();c.fill();c.restore()}c.globalAlpha=1}}
/* ================= main loop ================= */
let last=0;
function update(dt){const tn=now();
if(phase==='count'){const n=Math.ceil((startT-tn)/1000);if(n!==lastN){lastN=n;if(n>0){say(String(n));sfx('tick');$('goN').textContent=n}}if(tn>=startT){hide('goPop');phase='play';say('FIGHT!');sfx('pick');me.inv=2}}
if(mode==='online'&&phase==='play'&&tn>=endT){phase='ending';const rid=runId;setTimeout(()=>{if(rid===runId)finishOnline()},900)}
if(phase==='play'){updateMe(dt);if(mode==='camp')updCamp(dt)}
if(mode==='online')updOnline(dt,tn);
updBullets(dt);updFx(dt);if(me)hud(tn);
$('rot').hidden=!(TOUCHCAP&&innerHeight>innerWidth)}
function frame(t){requestAnimationFrame(frame);const rdt=Math.min(.05,Math.max(.001,(t-last)/1000||.016));last=t;readPad();if(TOUCHCAP)syncRot();
if(!paused){gT+=rdt;let dt=rdt;if(slow>0){slow-=rdt;dt*=.35}
if(me&&(phase==='count'||phase==='play'||phase==='ending'))update(dt);else if(phase==='over'){updBullets(dt);updFx(dt)}}
shake=Math.max(0,shake-rdt*2.2);hitF=Math.max(0,hitF-rdt*2.5);$('hit').style.opacity=hitF;
if(keys.q)camYaw+=rdt*1.8;if(keys.r)camYaw-=rdt*1.8;
if(me&&phase!=='idle'&&phase!=='lobby'){const pp=me.o.position,rr=camDist*(cam.aspect<.8?1.3:1)*(1+(sizeM(me.arm)-1)*.5),cp=Math.cos(camPit)*rr;
cam.position.set(pp.x+Math.sin(camYaw)*cp+R(-1,1)*shake,Math.sin(camPit)*rr+R(-1,1)*shake*.6,pp.z+Math.cos(camYaw)*cp);cam.lookAt(pp.x-Math.sin(camYaw)*5,2,pp.z-Math.cos(camYaw)*5);sun.position.set(pp.x+18,40,pp.z+12);sun.target.position.set(pp.x,0,pp.z)}
else{const a=t/9000,r=cam.aspect<1?24:16.5;cam.position.set(Math.sin(a)*r,6.5,Math.cos(a)*r);cam.lookAt(0,3.8,0);if(showM){showM.root.rotation.y=-t/2600}sun.position.set(18,40,12);sun.target.position.set(0,0,0)}
sun.target.updateMatrixWorld();showcase(t);adapt(rdt);ren.render(scn,cam);drawTg(rdt);engUpd()}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{aInit()},{passive:true,capture:true}));
addEventListener('beforeunload',()=>{if(ref){ref.child('players/'+myId).remove();ref.child('pos/'+myId).remove()}});
buildCity(ST.land,ST.dens,7);makeShow();saveStats();updShop();
requestAnimationFrame(frame);
})();
</script>
</body></html>

import{auth as Je,db as u,rtdb as Be}from"./firebase.js";import{doc as h,getDoc as ne,collection as J,addDoc as Ie,query as Ae,orderBy as We,onSnapshot as W,serverTimestamp as oe,setDoc as re,updateDoc as C,deleteDoc as Te,where as Ge}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";import{ref as Xe,onValue as Qe}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";const Ke=document.getElementById("backBtn"),D=document.getElementById("chatAvatar"),I=document.getElementById("chatName"),A=document.getElementById("chatStatus"),f=document.getElementById("messages"),g=document.getElementById("messageForm"),ge=document.getElementById("messageInput"),L=document.getElementById("imageInput"),B=document.getElementById("videoInput"),G=document.getElementById("imageBtn"),X=document.getElementById("videoBtn"),$=document.getElementById("recordBtn");let b=null,m=null,T=null,k={},Me=!1,U=null,V=null,q=null,F=null,H=null,Q="",M=null,fe=[],be=!1,he=$,p=null,K=null,P=null,xe={},ie=null,Z=!0,j=!0;const O=new Map;let R="",Pe=!1,Re=!1;const Ze=new URLSearchParams(window.location.search);m=Ze.get("uid");const ye="vitalstar_chat_appearance_v1",N="navy",E={navy:{label:"VitalStar Navy",background:"#00152f",sent:"#0757a8",received:"#102746",header:"#001f4d",accent:"#ffd400"},midnight:{label:"Midnight",background:"#070a1f",sent:"#4338ca",received:"#161b3d",header:"#0b1030",accent:"#ffd400"},ocean:{label:"Ocean",background:"#032b3a",sent:"#0e7490",received:"#0d3d52",header:"#04384b",accent:"#ffd400"},purple:{label:"Purple",background:"#1a0b36",sent:"#7c3aed",received:"#2b1858",header:"#26104d",accent:"#ffd400"},black:{label:"Black",background:"#000000",sent:"#1d4ed8",received:"#1c1c1c",header:"#0b0b0b",accent:"#ffd400"}};let v=ee(N);const Ne=document.createElement("style");Ne.textContent=':root{--vs-bg:#00152f;--vs-sent:#0757a8;--vs-received:#102746;--vs-header:#001f4d;--vs-accent:#ffd400;--vs-accent-rgb:255,212,0;--vs-lime:#bfff00;--vs-sent-glow:rgba(7,87,168,.35);--vs-sent-text:#f5f8ff;--vs-sent-meta:rgba(245,248,255,.72);--vs-sent-soft:rgba(255,255,255,.16);--vs-sent-danger:#ff9b9b;--vs-received-text:#f5f8ff;--vs-received-meta:rgba(245,248,255,.72);--vs-received-soft:rgba(255,255,255,.14);--vs-received-danger:#ff9b9b}@keyframes vitalStarSpin{to{transform:rotate(360deg)}}@keyframes vitalStarPulse{0%,100%{box-shadow:0 0 6px 1px rgba(191,255,0,.55)}50%{box-shadow:0 0 12px 3px rgba(191,255,0,.95)}}html.vs-chat-page,body.vs-chat-page{background:var(--vs-bg) !important}#vitalStarChatLoader{position:fixed;inset:0;background:radial-gradient( circle at 50% 38%,#00265a 0%,#00152f 55%,#000b1a 100% );display:flex;align-items:center;justify-content:center;z-index:2147483647;font-family:Arial,sans-serif;color:#fff}.vs-loader-box{text-align:center}.vs-loader-badge{position:relative;width:86px;height:86px;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;letter-spacing:1px;color:#ffd400;text-shadow:0 0 12px rgba(255,212,0,.55)}.vs-loader-badge::before{content:"";position:absolute;inset:0;border-radius:50%;border:4px solid rgba(255,255,255,.08);border-top-color:#ffd400;border-right-color:#bfff00;box-shadow:0 0 22px rgba(191,255,0,.45),inset 0 0 14px rgba(191,255,0,.18);animation:vitalStarSpin .9s linear infinite}.vs-loader-text{margin-top:18px;font-size:14px;letter-spacing:.3px;color:rgba(255,255,255,.82)}.vs-chat-header{background:var(--vs-header) !important;color:#fff !important;border-bottom:1px solid rgba(var(--vs-accent-rgb),.28) !important;box-shadow:0 4px 18px rgba(0,0,0,.35) !important;padding-right:150px !important}#backBtn{color:var(--vs-accent) !important}#chatName{color:#fff !important;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#chatAvatar{object-fit:cover;border:2px solid var(--vs-accent);box-shadow:0 0 10px rgba(var(--vs-accent-rgb),.35)}#chatStatus{color:var(--vs-lime) !important;font-size:12px}#chatStatus.is-online{font-weight:800;text-shadow:0 0 8px rgba(191,255,0,.7)}.vs-online-dot{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#bfff00;animation:vitalStarPulse 1.8s ease-in-out infinite}#vsHeaderActions{position:absolute;right:8px;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:5px;z-index:100}#vsCallControls{order:1;display:flex;align-items:center;gap:5px}#vsBlockUserBtn{order:2}#vsSettingsBtn{order:3}.vs-header-btn,.vs-call-btn{width:34px;height:34px;flex:0 0 34px;padding:0;border:1px solid rgba(var(--vs-accent-rgb),.30);border-radius:50%;background:rgba(var(--vs-accent-rgb),.10);color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;cursor:pointer;transition:transform .15s ease,background .2s ease}.vs-header-btn:active,.vs-call-btn:active{transform:scale(.92)}.vs-block-btn{background:rgba(239,68,68,.16);border-color:rgba(239,68,68,.42)}.vs-block-btn.is-blocked{background:rgba(34,197,94,.20);border-color:rgba(34,197,94,.50)}#messages{background:var(--vs-bg) !important;padding-top:12px !important;padding-left:10px !important;padding-right:10px !important;padding-bottom:170px !important;scroll-padding-bottom:190px !important;transition:background .25s ease}#messages .message{position:relative;width:fit-content;max-width:min(82%,420px);box-sizing:border-box;margin-top:3px !important;margin-bottom:3px !important;padding:8px 11px 6px !important;font-size:15px;line-height:1.4;word-break:break-word;overflow-wrap:anywhere;border:1px solid rgba(255,255,255,.06) !important}#messages .message.sent{margin-left:auto !important;margin-right:0 !important;background:var(--vs-sent) !important;color:var(--vs-sent-text) !important;border-radius:18px 18px 4px 18px !important;box-shadow:0 2px 10px rgba(0,0,0,.28),0 0 14px var(--vs-sent-glow) !important}#messages .message.received{margin-right:auto !important;margin-left:0 !important;background:var(--vs-received) !important;color:var(--vs-received-text) !important;border-radius:18px 18px 18px 4px !important;box-shadow:0 2px 10px rgba(0,0,0,.28) !important}#messages .message p{margin:0 !important;color:inherit !important;white-space:pre-wrap}#messages .message img,#messages .message video{max-width:100%}.message-footer{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:3px;font-size:11px}#messages .message.sent .message-footer,#messages .message.sent .message-footer span{color:var(--vs-sent-meta) !important}#messages .message.received .message-footer,#messages .message.received .message-footer span{color:var(--vs-received-meta) !important}.message-footer .vs-read{font-weight:700}.vs-delete-message{border:none;padding:1px 8px;border-radius:999px;background:rgba(239,68,68,.18);font-size:10px;font-weight:700;cursor:pointer}#messages .message.sent .vs-delete-message{color:var(--vs-sent-danger) !important}#messages .message.received .vs-delete-message{color:var(--vs-received-danger) !important}#messageForm{position:fixed !important;left:0 !important;right:0 !important;bottom:0 !important;width:100% !important;max-width:none !important;min-height:62px !important;margin:0 !important;padding:8px 10px !important;box-sizing:border-box !important;display:flex !important;align-items:center !important;gap:8px !important;visibility:visible !important;opacity:1 !important;overflow:visible !important;background:var(--vs-header) !important;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:0 !important;border-top:2px solid rgba(var(--vs-accent-rgb),.70) !important;border-radius:18px 18px 0 0 !important;box-shadow:0 -4px 18px rgba(var(--vs-accent-rgb),.20),0 -8px 30px rgba(0,0,0,.35);z-index:2147483000 !important;isolation:isolate}#messageForm *{box-sizing:border-box}#messageForm input[type="text"],#messageForm input:not([type]),#messageForm textarea{flex:1 1 auto !important;min-width:0 !important;min-height:42px;padding:10px 16px !important;border:1px solid rgba(255,255,255,.14) !important;border-radius:22px !important;background:rgba(255,255,255,.08) !important;color:#fff !important;font-size:15px;outline:none !important}#messageForm input[type="text"]:focus,#messageForm input:not([type]):focus,#messageForm textarea:focus{border-color:var(--vs-accent) !important}#messageForm input::placeholder,#messageForm textarea::placeholder{color:rgba(255,255,255,.5)}#messageForm button[type="submit"]{flex:0 0 auto;min-height:42px;padding:0 16px !important;border:none !important;border-radius:21px !important;background:var(--vs-accent) !important;color:#111 !important;font-weight:800;cursor:pointer;box-shadow:0 0 14px rgba(var(--vs-accent-rgb),.35)}#messageForm button[type="submit"]:disabled{opacity:.6}.vs-media-wrapper{position:relative;flex:0 0 auto;z-index:2147483001}.vs-media-toggle{width:42px;height:42px;border:1px solid rgba(var(--vs-accent-rgb),.40);border-radius:50%;background:rgba(var(--vs-accent-rgb),.14);color:var(--vs-accent);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;cursor:pointer;transition:transform .18s ease,background .18s ease}.vs-media-toggle.open{background:rgba(var(--vs-accent-rgb),.28);transform:rotate(45deg)}.vs-media-menu{position:absolute;left:0;bottom:52px;width:175px;padding:8px;border-radius:16px;background:var(--vs-header);border:1px solid rgba(var(--vs-accent-rgb),.28);box-shadow:0 15px 45px rgba(0,0,0,.55);display:none;flex-direction:column;gap:5px;z-index:2147483002}.vs-media-menu.open{display:flex}.vs-media-menu button{width:100% !important;min-height:42px !important;border:none !important;border-radius:11px !important;background:rgba(255,255,255,.07) !important;color:#fff !important;text-align:left !important;padding:9px 12px !important;cursor:pointer;font-size:14px;display:flex !important;align-items:center;gap:8px;margin:0 !important}.vs-media-menu button:active{background:rgba(var(--vs-accent-rgb),.22) !important}#chatMediaPreview{position:fixed !important;left:10px !important;right:10px !important;bottom:65px !important;padding:8px !important;border-radius:12px;background:var(--vs-header) !important;border:1px solid rgba(var(--vs-accent-rgb),.28);color:#ddd !important;z-index:2147482999;box-sizing:border-box !important}#messageSendingStatus{position:fixed !important;left:0 !important;right:0 !important;bottom:62px !important;z-index:2147482998;background:rgba(0,21,47,.95);color:var(--vs-accent) !important}.vs-audio-player{width:250px;max-width:100%;min-height:58px;display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:18px;border:1px solid rgba(255,255,255,.10);user-select:none}.message.sent .vs-audio-player{background:var(--vs-sent-soft);color:var(--vs-sent-text)}.message.received .vs-audio-player{background:var(--vs-received-soft);color:var(--vs-received-text)}.vs-audio-play{width:38px;height:38px;flex:0 0 38px;border:none;border-radius:50%;background:var(--vs-accent);color:#111;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;cursor:pointer;box-shadow:0 0 0 2px rgba(0,0,0,.18),0 4px 12px rgba(0,0,0,.25);transition:transform .15s ease,filter .15s ease}.vs-audio-play:active{transform:scale(.92)}.vs-audio-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}.vs-audio-track{width:100%;height:5px;border-radius:999px;background:rgba(128,128,128,.40);cursor:pointer;overflow:hidden;position:relative}.vs-audio-progress{position:absolute;left:0;top:0;bottom:0;width:0%;border-radius:999px;background:currentColor;pointer-events:none;transition:width .05s linear}.vs-audio-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px}.message.sent .vs-audio-bottom{color:var(--vs-sent-meta)}.message.received .vs-audio-bottom{color:var(--vs-received-meta)}.vs-audio-time{white-space:nowrap}.vs-audio-bars{display:flex;align-items:center;gap:2px;height:15px;opacity:.55}.vs-audio-bars span{width:2px;border-radius:2px;background:currentColor}.vs-audio-bars span:nth-child(1){height:5px}.vs-audio-bars span:nth-child(2){height:9px}.vs-audio-bars span:nth-child(3){height:13px}.vs-audio-bars span:nth-child(4){height:8px}.vs-audio-bars span:nth-child(5){height:15px}.vs-audio-bars span:nth-child(6){height:10px}.vs-audio-bars span:nth-child(7){height:6px}.vs-audio-bars span:nth-child(8){height:12px}.vs-audio-bars span:nth-child(9){height:8px}.vs-audio-bars span:nth-child(10){height:14px}.vs-audio-bars span:nth-child(11){height:7px}.vs-audio-bars span:nth-child(12){height:11px}.vs-audio-player.playing .vs-audio-bars span{animation:vsAudioBars .75s ease-in-out infinite alternate}.vs-audio-player.playing .vs-audio-bars span:nth-child(2){animation-delay:.08s}.vs-audio-player.playing .vs-audio-bars span:nth-child(3){animation-delay:.16s}.vs-audio-player.playing .vs-audio-bars span:nth-child(4){animation-delay:.24s}.vs-audio-player.playing .vs-audio-bars span:nth-child(5){animation-delay:.32s}.vs-audio-player.playing .vs-audio-bars span:nth-child(6){animation-delay:.40s}@keyframes vsAudioBars{from{transform:scaleY(.55);opacity:.45}to{transform:scaleY(1);opacity:1}}.vs-hidden-audio{display:none !important}.vs-call-overlay{position:fixed;inset:0;background:linear-gradient(180deg,#001f4d 0%,#00152f 55%,#000b1a 100%);z-index:2147483640;display:none;flex-direction:column;color:#fff;font-family:Arial,sans-serif}.vs-call-top{padding:15px;min-height:60px;display:flex;justify-content:space-between;align-items:center}.vs-call-media{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}.vs-remote-video{width:100%;height:100%;object-fit:contain;background:#000}.vs-local-video{position:absolute;right:14px;bottom:14px;width:110px;height:155px;object-fit:cover;border-radius:14px;border:2px solid rgba(var(--vs-accent-rgb),.6);background:#111}.vs-call-avatar{width:110px;height:110px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient( 135deg,#0757a8,#001f4d );border:3px solid var(--vs-accent);box-shadow:0 0 28px rgba(var(--vs-accent-rgb),.35);color:var(--vs-accent);font-size:42px;font-weight:900}.vs-call-bottom{padding:20px;display:flex;justify-content:center}.vs-end-call{width:62px;height:62px;border:none;border-radius:50%;background:#dc2626;color:#fff;font-size:24px;cursor:pointer;box-shadow:0 0 22px rgba(220,38,38,.5)}.vs-incoming-call{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(90vw,360px);padding:25px;border-radius:22px;background:#001f4d;border:1px solid rgba(var(--vs-accent-rgb),.40);box-shadow:0 20px 70px rgba(0,0,0,.6),0 0 30px rgba(var(--vs-accent-rgb),.15);text-align:center;color:#fff;z-index:2147483641}.vs-incoming-actions{display:flex;gap:12px;margin-top:20px}.vs-incoming-actions button{flex:1;border:none;border-radius:12px;padding:13px;color:#fff;font-weight:800}.vs-decline{background:#dc2626}.vs-accept{background:#16a34a}.vs-settings-overlay{position:fixed;inset:0;z-index:2147483300;background:rgba(0,6,18,.62);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;visibility:hidden;transition:opacity .25s ease,visibility .25s ease}.vs-settings-overlay.open{opacity:1;visibility:visible}.vs-settings-panel{position:absolute;top:0;right:0;bottom:0;width:min(88vw,350px);display:flex;flex-direction:column;background:linear-gradient(180deg,#00204f 0%,#001533 100%);border-left:2px solid #ffd400;box-shadow:-12px 0 40px rgba(0,0,0,.55);color:#fff;font-family:Arial,sans-serif;transform:translateX(105%);transition:transform .3s cubic-bezier(.22,.8,.3,1)}.vs-settings-overlay.open .vs-settings-panel{transform:translateX(0)}.vs-settings-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 16px 12px;border-bottom:1px solid rgba(255,212,0,.25)}.vs-settings-title{font-size:18px;font-weight:800;color:#ffd400}.vs-settings-sub{margin-top:2px;font-size:12px;color:rgba(255,255,255,.6)}.vs-settings-close{width:36px;height:36px;flex:0 0 36px;border:1px solid rgba(255,212,0,.35);border-radius:50%;background:rgba(255,212,0,.10);color:#ffd400;font-size:16px;cursor:pointer}.vs-settings-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 16px calc(24px + env(safe-area-inset-bottom))}.vs-settings-label{margin:16px 0 8px;font-size:13px;font-weight:700;color:#ffd400}.vs-settings-label:first-child{margin-top:0}.vs-theme-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.vs-theme-card{padding:6px;border:2px solid transparent;border-radius:14px;background:rgba(255,255,255,.05);color:#fff;cursor:pointer;display:flex;flex-direction:column;gap:6px;text-align:center;transition:border-color .2s ease,box-shadow .2s ease}.vs-theme-card.active{border-color:#ffd400;box-shadow:0 0 14px rgba(255,212,0,.35)}.vs-theme-preview{position:relative;display:block;height:66px;border-radius:9px;overflow:hidden;border:1px solid rgba(255,255,255,.10)}.vs-theme-bar{position:absolute;left:0;right:0;top:0;height:13px}.vs-theme-dot{position:absolute;right:6px;top:4px;width:5px;height:5px;border-radius:50%;background:#ffd400}.vs-theme-bubble{position:absolute;height:12px;border-radius:7px}.vs-theme-bubble.recv{left:7px;top:21px;width:52%}.vs-theme-bubble.sent{right:7px;top:39px;width:46%}.vs-theme-name{font-size:12px;font-weight:700}.vs-color-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin-bottom:8px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);font-size:14px}.vs-color-pick{display:flex;align-items:center;gap:10px}.vs-color-pick code{font-size:12px;color:rgba(255,255,255,.7)}.vs-color-pick input[type="color"]{width:44px;height:34px;padding:0;border:2px solid rgba(255,255,255,.25);border-radius:10px;background:none;cursor:pointer}.vs-live-preview{padding:12px;border-radius:14px;background:var(--vs-bg);border:1px solid rgba(255,255,255,.10);display:flex;flex-direction:column;gap:8px}.vs-live-bubble{max-width:85%;padding:8px 12px;font-size:13px;line-height:1.35}.vs-live-bubble.received{align-self:flex-start;background:var(--vs-received);color:var(--vs-received-text);border-radius:16px 16px 16px 4px}.vs-live-bubble.sent{align-self:flex-end;background:var(--vs-sent);color:var(--vs-sent-text);border-radius:16px 16px 4px 16px}.vs-reset-btn{width:100%;margin-top:18px;padding:13px;border:1px solid #ffd400;border-radius:12px;background:rgba(255,212,0,.12);color:#ffd400;font-size:14px;font-weight:800;cursor:pointer}.vs-reset-btn:active{background:rgba(255,212,0,.28)}@media(max-width:600px){#messageForm{padding:7px max(7px,env(safe-area-inset-right)) calc(7px + env(safe-area-inset-bottom)) max(7px,env(safe-area-inset-left)) !important}.vs-media-toggle{width:40px;height:40px}.vs-media-menu{width:165px}#vsHeaderActions{right:6px;gap:4px}#vsCallControls{gap:4px}.vs-header-btn,.vs-call-btn{width:32px;height:32px;flex-basis:32px;font-size:14px}.vs-chat-header{padding-right:146px !important}.vs-local-video{width:95px;height:135px}.vs-audio-player{width:235px}.vs-audio-play{width:36px;height:36px;flex-basis:36px}}@media(max-width:360px){.vs-header-btn,.vs-call-btn{width:30px;height:30px;flex-basis:30px}.vs-chat-header{padding-right:134px !important}}',document.head.appendChild(Ne);function we(t=""){return String(t).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}function et(){return window.crypto&&typeof window.crypto.randomUUID=="function"?window.crypto.randomUUID():Date.now()+"_"+Math.random().toString(36).slice(2)}function tt(t){if(!t)return"";const e=t.toDate?t.toDate():new Date(t);return Number.isNaN(e.getTime())?"":e.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}function se(t){if(!Number.isFinite(t)||t<0)return"0:00";t=Math.floor(t);const e=Math.floor(t/60),a=t%60;return`${e}:${String(a).padStart(2,"0")}`}function de(){f&&(f.scrollTop=f.scrollHeight)}function at(){return f?f.scrollHeight-f.scrollTop-f.clientHeight<160:!0}f?.addEventListener("scroll",()=>{Z=at()},{passive:!0});function nt(){return I?.closest("header")||I?.parentElement?.parentElement||I?.parentElement||null}function Ce(){const t=nt();if(!t)return null;let e=document.getElementById("vsHeaderActions");return e||(t.classList.add("vs-chat-header"),getComputedStyle(t).position==="static"&&(t.style.position="relative"),e=document.createElement("div"),e.id="vsHeaderActions",t.appendChild(e)),e}function ce(t){return typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)}function ke(t){const e=/^#([0-9a-f]{6})$/i.exec(t||"");if(!e)return null;const a=parseInt(e[1],16);return{r:a>>16&255,g:a>>8&255,b:a&255}}function ot(t){const e=[t.r,t.g,t.b].map(a=>{const n=a/255;return n<=.03928?n/12.92:Math.pow((n+.055)/1.055,2.4)});return .2126*e[0]+.7152*e[1]+.0722*e[2]}function De(t,e){const a=Math.max(t,e),n=Math.min(t,e);return(a+.05)/(n+.05)}function rt(t){const e=ke(t)||{r:0,g:0,b:0},a=ot(e),n=De(1,a),o=De(a,.006);return n>=o}function ee(t){const e=E[t]||E[N];return{theme:E[t]?t:N,sent:e.sent,received:e.received,background:e.background}}function it(){try{const t=localStorage.getItem(ye);if(t){const e=JSON.parse(t),a=E[e.theme]?e.theme:N,n=ee(a);return{theme:a,sent:ce(e.sent)?e.sent.toLowerCase():n.sent,received:ce(e.received)?e.received.toLowerCase():n.received,background:ce(e.background)?e.background.toLowerCase():n.background}}}catch(t){console.warn("Appearance load:",t)}return ee(N)}function $e(){try{localStorage.setItem(ye,JSON.stringify(v))}catch(t){console.warn("Appearance save:",t)}}function Ue(t,e){const a=document.documentElement,n=rt(e);a.style.setProperty(`--vs-${t}-text`,n?"#f5f8ff":"#0b1220"),a.style.setProperty(`--vs-${t}-meta`,n?"rgba(245,248,255,.72)":"rgba(11,18,32,.68)"),a.style.setProperty(`--vs-${t}-soft`,n?"rgba(255,255,255,.16)":"rgba(0,0,0,.12)"),a.style.setProperty(`--vs-${t}-danger`,n?"#ff9b9b":"#b91c1c")}function le(){const t=E[v.theme]||E[N],e=document.documentElement;e.style.setProperty("--vs-bg",v.background),e.style.setProperty("--vs-sent",v.sent),e.style.setProperty("--vs-received",v.received),e.style.setProperty("--vs-header",t.header),e.style.setProperty("--vs-accent",t.accent);const a=ke(t.accent)||{r:255,g:212,b:0};e.style.setProperty("--vs-accent-rgb",`${a.r},${a.g},${a.b}`);const n=ke(v.sent)||{r:7,g:87,b:168};e.style.setProperty("--vs-sent-glow",`rgba(${n.r},${n.g},${n.b},.35)`),Ue("sent",v.sent),Ue("received",v.received);let o=document.querySelector('meta[name="theme-color"]');o||(o=document.createElement("meta"),o.name="theme-color",document.head.appendChild(o)),o.content=t.header}function st(t){const e=E[t];return e.sent.toLowerCase()===v.sent&&e.received.toLowerCase()===v.received&&e.background.toLowerCase()===v.background}let S=null;function te(){if(!S)return;[["vsSentColor","vsSentHex",v.sent],["vsReceivedColor","vsReceivedHex",v.received],["vsBackgroundColor","vsBackgroundHex",v.background]].forEach(([e,a,n])=>{const o=S.querySelector(`#${e}`),r=S.querySelector(`#${a}`);o&&o.value!==n&&(o.value=n),r&&(r.textContent=n)}),S.querySelectorAll(".vs-theme-card").forEach(e=>{e.classList.toggle("active",st(e.dataset.theme))})}function dt(t){v=ee(t),le(),$e(),te()}function Ee(t,e){ce(e)&&(v[t]=e.toLowerCase(),le(),$e(),te())}function ct(){v=ee(N);try{localStorage.removeItem(ye)}catch(t){console.warn("Appearance reset:",t)}le(),te()}function lt(){S&&(te(),S.classList.add("open"))}function pe(){S?.classList.remove("open")}function pt(){S?.classList.contains("open")?pe():lt()}function ut(){if(document.getElementById("vsSettingsOverlay"))return;const t=document.createElement("div");t.id="vsSettingsOverlay",t.className="vs-settings-overlay",t.innerHTML=`
        <div
            class="vs-settings-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Chat Appearance"
        >

            <div class="vs-settings-head">

                <div>
                    <div class="vs-settings-title">Chat Appearance</div>
                    <div class="vs-settings-sub">Changes apply instantly</div>
                </div>

                <button
                    type="button"
                    id="vsSettingsClose"
                    class="vs-settings-close"
                    aria-label="Close settings"
                >
                    \u2715
                </button>

            </div>

            <div class="vs-settings-body">

                <div class="vs-settings-label">Chat theme</div>

                <div class="vs-theme-grid" id="vsThemeGrid"></div>

                <div class="vs-settings-label">Sent message bubble</div>

                <div class="vs-color-row">
                    <span>Your messages</span>
                    <span class="vs-color-pick">
                        <code id="vsSentHex"></code>
                        <input type="color" id="vsSentColor">
                    </span>
                </div>

                <div class="vs-settings-label">Received message bubble</div>

                <div class="vs-color-row">
                    <span>Their messages</span>
                    <span class="vs-color-pick">
                        <code id="vsReceivedHex"></code>
                        <input type="color" id="vsReceivedColor">
                    </span>
                </div>

                <div class="vs-settings-label">Chat background</div>

                <div class="vs-color-row">
                    <span>Message area</span>
                    <span class="vs-color-pick">
                        <code id="vsBackgroundHex"></code>
                        <input type="color" id="vsBackgroundColor">
                    </span>
                </div>

                <div class="vs-settings-label">Preview</div>

                <div class="vs-live-preview">
                    <div class="vs-live-bubble received">Hey! How are you?</div>
                    <div class="vs-live-bubble sent">All good, VitalStar looks great</div>
                </div>

                <button
                    type="button"
                    id="vsResetAppearance"
                    class="vs-reset-btn"
                >
                    Reset to VitalStar Default
                </button>

            </div>

        </div>
    `,document.body.appendChild(t),S=t;const e=t.querySelector("#vsThemeGrid");Object.keys(E).forEach(r=>{const s=E[r],i=document.createElement("button");i.type="button",i.className="vs-theme-card",i.dataset.theme=r;const d=document.createElement("span");d.className="vs-theme-preview",d.style.background=s.background;const x=document.createElement("span");x.className="vs-theme-bar",x.style.background=s.header;const c=document.createElement("span");c.className="vs-theme-dot",c.style.background=s.accent;const l=document.createElement("span");l.className="vs-theme-bubble recv",l.style.background=s.received;const w=document.createElement("span");w.className="vs-theme-bubble sent",w.style.background=s.sent,d.append(x,c,l,w);const Y=document.createElement("span");Y.className="vs-theme-name",Y.textContent=s.label,i.append(d,Y),i.addEventListener("click",()=>dt(r)),e.appendChild(i)}),t.addEventListener("click",r=>{r.target===t&&pe()}),t.querySelector("#vsSettingsClose").addEventListener("click",pe);const a=t.querySelector("#vsSentColor"),n=t.querySelector("#vsReceivedColor"),o=t.querySelector("#vsBackgroundColor");a.addEventListener("input",()=>Ee("sent",a.value)),n.addEventListener("input",()=>Ee("received",n.value)),o.addEventListener("input",()=>Ee("background",o.value)),t.querySelector("#vsResetAppearance").addEventListener("click",ct),document.addEventListener("keydown",r=>{r.key==="Escape"&&pe()}),te()}function Ve(){const t=Ce();if(!t||document.getElementById("vsSettingsBtn"))return;const e=document.createElement("button");e.id="vsSettingsBtn",e.type="button",e.className="vs-header-btn vs-settings-btn",e.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',e.title="Chat appearance",e.setAttribute("aria-label","Chat appearance"),e.addEventListener("click",a=>{a.stopPropagation(),pt()}),t.appendChild(e)}document.documentElement.classList.add("vs-chat-page"),document.body.classList.add("vs-chat-page"),v=it(),le(),ut(),Ve();function mt(t={}){const e=[t.lastSeen,t.lastOnline,t.updatedAt,t.timestamp,t.lastSeenAt];for(const a of e){if(a==null)continue;let n=null;if(typeof a=="number")n=a<1e10?a*1e3:a;else if(typeof a?.toMillis=="function")n=a.toMillis();else if(typeof a?.seconds=="number")n=a.seconds*1e3;else if(a instanceof Date)n=a.getTime();else if(typeof a=="string"){const o=Date.parse(a);Number.isNaN(o)||(n=o)}if(Number.isFinite(n)&&n>0&&n<=Date.now()+6e4)return n}return null}function vt(t={}){const e=mt(t);if(!e)return"Last seen recently";const a=Math.max(0,Date.now()-e),n=6e4,o=n*60,r=o*24,s=r*7,i=r*30,d=r*365;if(a<n)return"Last seen just now";if(a<o){const c=Math.floor(a/n);return`Last seen ${c} minute${c===1?"":"s"} ago`}if(a<r){const c=Math.floor(a/o);return`Last seen ${c} hour${c===1?"":"s"} ago`}if(a<s){const c=Math.floor(a/r);return`Last seen ${c} day${c===1?"":"s"} ago`}if(a<i){const c=Math.floor(a/s);return`Last seen ${c} week${c===1?"":"s"} ago`}if(a<d){const c=Math.floor(a/i);return`Last seen ${c} month${c===1?"":"s"} ago`}const x=Math.floor(a/d);return`Last seen ${x} year${x===1?"":"s"} ago`}function ue(t={}){if(A){if(xe=t,t.online===!0){A.classList.add("is-online"),A.innerHTML='<span class="vs-online-dot"></span>Online';return}A.classList.remove("is-online"),A.textContent=vt(t)}}const y=document.createElement("div");y.id="chatMediaPreview",y.style.display="none",document.body.appendChild(y);function me(){R&&(URL.revokeObjectURL(R),R=""),y.innerHTML="",y.style.display="none"}function gt(t){me(),R=URL.createObjectURL(t);const e=document.createElement("img");e.src=R,e.alt="Image preview",e.style.width="100px",e.style.height="120px",e.style.objectFit="cover",e.style.borderRadius="10px",y.appendChild(e),y.style.display="block"}function ft(t){me(),R=URL.createObjectURL(t);const e=document.createElement("video");e.src=R,e.controls=!0,e.preload="metadata",e.style.width="100px",e.style.height="120px",e.style.objectFit="cover",e.style.borderRadius="10px",y.appendChild(e),y.style.display="block"}async function Se(t){const e=new FormData;e.append("file",t),e.append("upload_preset","vitalstar_upload");const a=await fetch("https://api.cloudinary.com/v1_1/m0scmqqv/auto/upload",{method:"POST",body:e}),n=await a.json();if(console.log("Cloudinary:",n),!a.ok||!n.secure_url)throw new Error(n?.error?.message||"Upload failed.");return n.secure_url}function bt(){if(!g||Re||document.getElementById("vsMediaWrapper"))return;Re=!0;const t=document.createElement("div");t.id="vsMediaWrapper",t.className="vs-media-wrapper";const e=document.createElement("button");e.type="button",e.className="vs-media-toggle",e.textContent="\uFF0B",e.title="Media";const a=document.createElement("div");if(a.className="vs-media-menu",G)G.textContent="Image",G.style.display="flex",a.appendChild(G);else{const n=document.createElement("button");n.type="button",n.textContent="Image",n.addEventListener("click",()=>L?.click()),a.appendChild(n)}if(X)X.textContent="Video",X.style.display="flex",a.appendChild(X);else{const n=document.createElement("button");n.type="button",n.textContent="Video",n.addEventListener("click",()=>B?.click()),a.appendChild(n)}if($)$.textContent="Voice note",$.style.display="flex",a.appendChild($);else{const n=document.createElement("button");n.type="button",n.textContent="Voice note",n.addEventListener("click",qe),he=n,a.appendChild(n)}t.appendChild(e),t.appendChild(a),g.insertBefore(t,g.firstChild),e.addEventListener("click",n=>{n.stopPropagation(),a.classList.toggle("open"),e.classList.toggle("open")}),a.addEventListener("click",n=>{n.stopPropagation()}),document.addEventListener("click",()=>{ve()})}function ve(){document.querySelector(".vs-media-menu")?.classList.remove("open"),document.querySelector(".vs-media-toggle")?.classList.remove("open")}L?.addEventListener("change",()=>{const t=L.files?.[0];t&&(B&&(B.value=""),F=t,H=null,gt(t),ve())}),B?.addEventListener("change",()=>{const t=B.files?.[0];t&&(L&&(L.value=""),H=t,F=null,ft(t),ve())}),G?.addEventListener("click",t=>{t.preventDefault(),L?.click()}),X?.addEventListener("click",t=>{t.preventDefault(),B?.click()});function Le(t){he&&(he.textContent=t)}async function qe(){if(!be){if(M&&M.state==="recording"){M.stop();return}try{const t=await navigator.mediaDevices.getUserMedia({audio:!0});fe=[],M=new MediaRecorder(t),M.ondataavailable=e=>{e.data&&e.data.size>0&&fe.push(e.data)},M.onstop=async()=>{t.getTracks().forEach(e=>e.stop());try{be=!0,Le("Uploading...");const e=new Blob(fe,{type:"audio/webm"}),a=new File([e],`voice_${Date.now()}.webm`,{type:"audio/webm"});Q=await Se(a),me(),y.textContent="Voice note ready",y.style.display="block"}catch(e){console.error("Voice upload:",e),Q="",alert(e.message||"Voice note upload failed.")}finally{be=!1,Le("Voice note")}},M.start(),Le("Stop recording")}catch(t){console.error("Microphone:",t),alert("Microphone permission is required.")}}}$?.addEventListener("click",t=>{t.preventDefault(),qe()}),Je.onAuthStateChanged(async t=>{if(!t){clearChats(),window.location.href="login.html";return}if(b=t,!m||m===t.uid){window.location.href="home.html";return}if(!Me){Me=!0,T=t.uid<m?`${t.uid}_${m}`:`${m}_${t.uid}`;try{checkOwner(),f?.querySelector(".message")?ht().catch(err=>console.warn("Header:",err)):await ht(),markChatAsRead(),watchChatReadState(),bt(),Ct(),Tt(),St(),Ve(),Nt() }catch(e){console.error("Chat initialization:",e),A&&(A.textContent="Unable to load chat")}}});async function ht(){await re(h(u,"chats",T),{participants:[b.uid,m]},{merge:!0});const t=await ne(h(u,"users",m));k=t.exists()?t.data():{};const e=k.fullName||k.username||"VitalStar User";if(I&&(paintName(e,I.querySelector(".vip")!==null),isVip().then(vip=>{paintName(e,vip),saveChat()}),I.style.cursor="pointer",I.onclick=()=>{window.location.href=`profile.html?uid=${encodeURIComponent(m)}`}),D){const a=`https://ui-avatars.com/api/?name=${encodeURIComponent(e)}&background=0757a8&color=fff`,n=k.profileImage||k.profilePicture||k.photoURL||k.avatar||"";D.onerror=()=>{D.onerror=null,D.src=a},D.style.objectFit="cover",D.src=n||a}xt()}let markingChatRead=!1,chatDocUnsub=null;async function markChatAsRead(){if(!b||!T||markingChatRead)return;markingChatRead=!0;try{const chatRef=h(u,"chats",T),snap=await ne(chatRef);if(!snap.exists())return;const data=snap.data();data.lastReceiverId===b.uid&&data.lastRead===!1&&await C(chatRef,{lastRead:!0,lastDelivered:!0})}catch(error){console.error("Mark chat as read error:",error)}finally{markingChatRead=!1}}function watchChatReadState(){if(!b||!T)return;chatDocUnsub&&(chatDocUnsub(),chatDocUnsub=null);chatDocUnsub=W(h(u,"chats",T),snap=>{if(!snap.exists())return;const data=snap.data();b&&data.lastReceiverId===b.uid&&data.lastRead===!1&&markChatAsRead()},error=>{console.error("Chat read state listener:",error)})}function xt(){if(V&&(V(),V=null),!Be||!m){ue({});return}const t=Xe(Be,`status/${m}`);V=Qe(t,e=>{const a=e.exists()?e.val():{};ue(a)},e=>{console.error("Realtime Database status:",e),ue({})}),ie||(ie=setInterval(()=>{xe.online!==!0&&ue(xe)},3e4))}function yt(t,e){e.receiverId===b.uid&&(!e.delivered||!e.read)&&C(t.ref,{delivered:!0,read:!0}).catch(()=>{})}function wt(t,e,a){const n=O.get(t);if(n&&n.isConnected&&n.querySelector(".vs-audio-player.playing")){const s=Fe(t,e).querySelector(".message-footer"),i=n.querySelector(".message-footer");i&&s&&i.replaceWith(s);return}const o=Fe(t,e);n&&n.remove(),O.set(t,o);const r=f.children[a]||null;f.insertBefore(o,r)}function Ct(){if(!f)return;U&&(U(),U=null);const t=J(u,"chats",T,"messages"),e=Ae(t,We("timestamp","asc"));j=!0,U=W(e,{includeMetadataChanges:!0},a=>{if(a.metadata.fromCache&&a.empty)return;j&&(f.innerHTML="",O.clear());const n=Z;let o=!1,incomingSeen=!1;a.docChanges().forEach(r=>{if(r.type==="removed"){O.get(r.doc.id)?.remove(),O.delete(r.doc.id);return}const s=r.doc.data({serverTimestamps:"estimate"});yt(r.doc,s),s.receiverId===b.uid&&(incomingSeen=!0),wt(r.doc.id,s,r.newIndex),r.type==="added"&&s.senderId===b.uid&&(o=!0)}),incomingSeen&&markChatAsRead(),(j||n||o)&&(Z=!0,requestAnimationFrame(de)),j&&setTimeout(de,350),j=!1,saveChat()},a=>{console.error("Messages error:",a),f.innerHTML=`
                <div style="
                    text-align:center;
                    padding:20px;
                    color:#aaa;
                ">
                    Unable to load messages.
                </div>
            `,O.clear(),j=!0})}function kt(t){const e=document.createElement("div");e.className="vs-audio-player";const a=document.createElement("audio");a.src=t,a.preload="metadata",a.className="vs-hidden-audio";const n=document.createElement("button");n.type="button",n.className="vs-audio-play",n.textContent="\u25B6",n.setAttribute("aria-label","Play voice note");const o=document.createElement("div");o.className="vs-audio-main";const r=document.createElement("div");r.className="vs-audio-track";const s=document.createElement("div");s.className="vs-audio-progress",r.appendChild(s);const i=document.createElement("div");i.className="vs-audio-bottom";const d=document.createElement("span");d.className="vs-audio-time",d.textContent="0:00";const x=document.createElement("div");x.className="vs-audio-bars";for(let l=0;l<12;l++)x.appendChild(document.createElement("span"));i.appendChild(d),i.appendChild(x),o.appendChild(r),o.appendChild(i),e.appendChild(n),e.appendChild(o),e.appendChild(a);function c(){if(!a.duration||!Number.isFinite(a.duration))return;const l=Math.min(100,Math.max(0,a.currentTime/a.duration*100));s.style.width=`${l}%`,d.textContent=`${se(a.currentTime)} / ${se(a.duration)}`}return a.addEventListener("loadedmetadata",()=>{d.textContent=`0:00 / ${se(a.duration)}`}),a.addEventListener("timeupdate",c),a.addEventListener("play",()=>{document.querySelectorAll(".vs-hidden-audio").forEach(l=>{l!==a&&!l.paused&&l.pause()}),document.querySelectorAll(".vs-audio-player").forEach(l=>{if(l!==e){l.classList.remove("playing");const w=l.querySelector(".vs-audio-play");w&&(w.textContent="\u25B6")}}),e.classList.add("playing"),n.textContent="\u275A\u275A",n.setAttribute("aria-label","Pause voice note")}),a.addEventListener("pause",()=>{e.classList.remove("playing"),n.textContent="\u25B6",n.setAttribute("aria-label","Play voice note")}),a.addEventListener("ended",()=>{e.classList.remove("playing"),n.textContent="\u25B6",s.style.width="0%",d.textContent=`0:00 / ${se(a.duration)}`}),a.addEventListener("error",()=>{n.textContent="!",n.title="Unable to play this voice note"}),n.addEventListener("click",async l=>{l.stopPropagation();try{a.paused?await a.play():a.pause()}catch(w){console.error("Audio playback:",w)}}),r.addEventListener("click",l=>{if(!a.duration||!Number.isFinite(a.duration))return;const w=r.getBoundingClientRect(),Y=Math.min(1,Math.max(0,(l.clientX-w.left)/w.width));a.currentTime=Y*a.duration,c()}),e}function Fe(t,e){const a=e.senderId===b.uid,n=document.createElement("div");n.className=a?"message sent":"message received",n.dataset.messageId=t;const o=document.createElement("div");if(e.text){const i=document.createElement("p");i.textContent=e.text,o.appendChild(i)}if(e.image){const i=document.createElement("img");i.src=e.image,i.alt="Image",i.loading="lazy",i.style.maxWidth="220px",i.style.maxHeight="260px",i.style.objectFit="contain",i.style.borderRadius="12px",i.style.display="block",i.style.cursor="pointer",i.addEventListener("load",()=>{Z&&de()}),i.addEventListener("click",()=>{window.open(e.image,"_blank")}),o.appendChild(i)}if(e.video){const i=document.createElement("video");i.src=e.video,i.controls=!0,i.preload="metadata",i.style.width="240px",i.style.maxWidth="100%",i.style.borderRadius="12px",i.style.display="block",o.appendChild(i)}e.audio&&o.appendChild(kt(e.audio));const r=document.createElement("div");r.className="message-footer";const s=document.createElement("span");if(s.textContent=tt(e.timestamp),r.appendChild(s),a){const i=document.createElement("span");i.textContent=e.read?"\u2713\u2713 Read":e.delivered?"\u2713\u2713 Delivered":e.sent?"\u2713 Sent":"",e.read&&(i.className="vs-read"),r.appendChild(i)}return o.appendChild(r),n.appendChild(o),n}g?.addEventListener("submit",async t=>{if(t.preventDefault(),!b||!T)return;const e=g.querySelector('button[type="submit"]');if(e?.disabled)return;const a=ge?.value.trim()||"";if(!(!a&&!F&&!H&&!Q)){e&&(e.disabled=!0,e.dataset.originalText=e.innerHTML,e.textContent="...");try{let n="",o="",r=Q||"";F&&(n=await Se(F)),H&&(o=await Se(H)),await Ie(J(u,"chats",T,"messages"),{senderId:b.uid,receiverId:m,text:a,image:n,video:o,audio:r,timestamp:oe(),sent:!0,delivered:!1,read:!1});const s=a||(n?"Photo":o?"Video":r?"Voice message":"New message");await re(h(u,"chats",T),{participants:[b.uid,m],lastMessage:s,lastImage:n,lastVideo:o,lastAudio:r,lastTimestamp:oe(),lastSenderId:b.uid,lastReceiverId:m,lastDelivered:!1,lastRead:!1},{merge:!0}),ge&&(ge.value=""),L&&(L.value=""),B&&(B.value=""),F=null,H=null,Q="",me(),ve(),Z=!0,requestAnimationFrame(de)}catch(n){console.error("Send message error:",n),alert(n.message||"Failed to send message.")}finally{e&&(e.disabled=!1,e.innerHTML=e.dataset.originalText)}}});function St(){const t=Ce();if(!t||document.getElementById("vsCallControls"))return;const e=document.createElement("div");e.id="vsCallControls",e.className="vs-call-controls",e.innerHTML=`
        <button
            class="vs-call-btn"
            id="vsVoiceCallBtn"
            type="button"
            title="Voice call"
        >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>
        </button>
    `,t.appendChild(e),document.getElementById("vsVoiceCallBtn")?.addEventListener("click",()=>Ye("voice"))}function He(t){document.getElementById("vsCallOverlay")?.remove();const e=k.fullName||k.username||"VitalStar User",a=document.createElement("div");a.id="vsCallOverlay",a.className="vs-call-overlay",a.innerHTML=`

        <div class="vs-call-top">

            <div>

                <div style="
                    font-size:17px;
                    font-weight:800;
                ">
                    ${t==="video"?"Video call":"Voice call"}
                </div>

                <div style="
                    font-size:12px;
                    opacity:.65;
                ">
                    ${we(e)}
                </div>

            </div>

            <div
                id="vsCallStatus"
                style="
                    font-size:12px;
                    opacity:.7;
                "
            >
                Calling...
            </div>

        </div>

        <div class="vs-call-media">

            <div
                id="vsCallAvatar"
                class="vs-call-avatar"
            >
                ${we(e.charAt(0))}
            </div>

            <video
                id="vsRemoteVideo"
                class="vs-remote-video"
                autoplay
                playsinline
                style="display:${t==="video"?"block":"none"};"
            ></video>

            <video
                id="vsLocalVideo"
                class="vs-local-video"
                autoplay
                muted
                playsinline
                style="display:${t==="video"?"block":"none"};"
            ></video>

            <audio
                id="vsRemoteAudio"
                autoplay
            ></audio>

        </div>

        <div class="vs-call-bottom">

            <button
                id="vsEndCall"
                class="vs-end-call"
                type="button"
            >
                End
            </button>

        </div>
    `,document.body.appendChild(a),a.style.display="flex",document.getElementById("vsEndCall")?.addEventListener("click",Rt)}function ae(t){const e=document.getElementById("vsCallStatus");e&&(e.textContent=t)}const Lt={iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"}]};async function je(t){const e=t.type,a=new RTCPeerConnection(Lt),n=await navigator.mediaDevices.getUserMedia({audio:!0,video:e==="video"});t.localStream=n;const o=document.getElementById("vsLocalVideo");return o&&e==="video"&&(o.srcObject=n),n.getTracks().forEach(r=>{a.addTrack(r,n)}),a.ontrack=r=>{let s=r.streams&&r.streams[0];s||(t.remoteStream||(t.remoteStream=new MediaStream),t.remoteStream.addTrack(r.track),s=t.remoteStream);const i=document.getElementById("vsRemoteVideo"),d=document.getElementById("vsRemoteAudio");i&&e==="video"&&(i.srcObject=s,i.muted=!0),d&&(d.srcObject=s,d.play().catch(()=>{})),document.getElementById("vsCallAvatar")?.remove()},a.onicecandidate=async r=>{if(r.candidate)try{await Ie(J(u,"calls",t.callId,"candidates"),{senderId:b.uid,candidate:r.candidate.toJSON()})}catch(s){console.error("ICE error:",s)}},a.onconnectionstatechange=()=>{a.connectionState==="connected"&&ae("Connected"),(a.connectionState==="failed"||a.connectionState==="disconnected")&&ae("Connection lost")},a}async function Bt(t,e){const a=t.pendingCandidates.splice(0,t.pendingCandidates.length);for(const n of a)try{await e.addIceCandidate(n)}catch(o){console.error("Queued ICE:",o)}}async function Oe(t,e,a){await e.setRemoteDescription(new RTCSessionDescription(a)),await Bt(t,e)}function _e(t,e){P&&(P(),P=null),P=W(J(u,"calls",t.callId,"candidates"),async a=>{for(const n of a.docChanges()){if(n.type!=="added")continue;const o=n.doc.data();if(o.senderId!==b.uid&&o.candidate)try{const r=new RTCIceCandidate(o.candidate);e.remoteDescription?await e.addIceCandidate(r):t.pendingCandidates.push(r)}catch(r){console.error("Remote ICE:",r)}}})}async function Ye(t){if(p){alert("You are already in a call.");return}if(!window.RTCPeerConnection||!navigator.mediaDevices){alert("Calling is not supported on this browser.");return}const e=et(),a={callId:e,type:t,pendingCandidates:[],pc:null,localStream:null,remoteStream:null,answered:!1,remoteDescriptionApplied:!1,ringTimeout:null};p=a,He(t);const n=h(u,"calls",e);try{await re(n,{callerId:b.uid,receiverId:m,type:t,status:"ringing",createdAt:oe()});const o=await je(a);a.pc=o,_e(a,o);const r=await o.createOffer();await o.setLocalDescription(r),await C(n,{offer:o.localDescription.toJSON()}),K=W(n,async s=>{if(!s.exists()||p!==a)return;const i=s.data();if(i.answer&&!a.remoteDescriptionApplied){a.remoteDescriptionApplied=!0;try{await Oe(a,o,i.answer),a.answered=!0,ae("Connecting...")}catch(d){console.error("Apply answer:",d)}}i.status==="declined"&&(ae("Call declined"),setTimeout(()=>{p===a&&z()},1e3)),i.status==="ended"&&z()}),a.ringTimeout=setTimeout(async()=>{if(p===a&&!a.answered){try{await C(n,{status:"ended"})}catch{}z()}},6e4)}catch(o){console.error("Start call:",o),alert("Unable to start the call. Check microphone/camera permission and Firebase permissions."),C(n,{status:"ended"}).catch(()=>{}),z()}}function It(t){document.querySelectorAll(".vs-incoming-call").forEach(e=>{e.dataset.callId===t&&e.remove()})}function At(t){const e=typeof t.createdAt?.toMillis=="function"?t.createdAt.toMillis():null;return!!(e&&Date.now()-e>12e4)}function Tt(){q&&(q(),q=null);const t=Ae(J(u,"calls"),Ge("receiverId","==",b.uid));q=W(t,e=>{e.docChanges().forEach(a=>{if(a.type==="removed")return;const n=a.doc.data();if(n.callerId!==b.uid){if(n.status!=="ringing"){It(a.doc.id);return}n.offer&&(p||At(n)||Mt(a.doc.id,n))}})},e=>{console.error("Incoming calls:",e)})}async function Mt(t,e){if(document.querySelector(".vs-incoming-call"))return;let a="VitalStar User";try{const o=await ne(h(u,"users",e.callerId));if(o.exists()){const r=o.data();a=r.fullName||r.username||"VitalStar User"}}catch{}if(document.querySelector(".vs-incoming-call"))return;const n=document.createElement("div");n.className="vs-incoming-call",n.dataset.callId=t,n.innerHTML=`

        <div style="
            font-size:42px;
            margin-bottom:10px;
        ">
            
        </div>

        <div style="
            font-size:19px;
            font-weight:900;
        ">
            Incoming ${e.type==="video"?"video":"voice"} call
        </div>

        <div style="
            margin-top:6px;
            opacity:.7;
            font-size:13px;
        ">
            ${we(a)}
        </div>

        <div class="vs-incoming-actions">

            <button
                class="vs-decline"
                type="button"
                id="vsDeclineCall"
            >
                Decline
            </button>

            <button
                class="vs-accept"
                type="button"
                id="vsAcceptCall"
            >
                Accept
            </button>

        </div>
    `,document.body.appendChild(n),n.querySelector("#vsDeclineCall")?.addEventListener("click",async()=>{try{await C(h(u,"calls",t),{status:"declined"})}catch{}n.remove()}),n.querySelector("#vsAcceptCall")?.addEventListener("click",()=>{n.remove(),Pt(t,e)})}async function Pt(t,e){if(p)return;const a={callId:t,type:e.type,pendingCandidates:[],pc:null,localStream:null,remoteStream:null,answered:!0,remoteDescriptionApplied:!1,ringTimeout:null};p=a,He(e.type),ae("Connecting...");try{const n=h(u,"calls",t),o=await je(a);a.pc=o,_e(a,o),await Oe(a,o,e.offer),a.remoteDescriptionApplied=!0;const r=await o.createAnswer();await o.setLocalDescription(r),await C(n,{answer:o.localDescription.toJSON(),status:"accepted"}),K=W(n,s=>{!s.exists()||p!==a||s.data().status==="ended"&&z()})}catch(n){console.error("Accept call:",n);try{await C(h(u,"calls",t),{status:"ended"})}catch{}z(),alert("Unable to answer the call.")}}async function Rt(){if(p){try{await C(h(u,"calls",p.callId),{status:"ended"})}catch{}z()}}function z(){if(p?.ringTimeout&&clearTimeout(p.ringTimeout),p?.pc)try{p.pc.close()}catch{}p?.localStream&&p.localStream.getTracks().forEach(t=>{try{t.stop()}catch{}}),K&&(K(),K=null),P&&(P(),P=null),document.getElementById("vsCallOverlay")?.remove(),p=null}function Nt(){if(!g||Pe)return;Pe=!0;const t="footer, #footer, .footer, .bottom-nav, #bottomNav, [data-footer], nav";function e(){const a=document.querySelector(t);let n=0,o=!1;if(a){const s=a.getBoundingClientRect(),i=getComputedStyle(a);n=Math.max(0,s.height),o=i.position==="fixed"||i.position==="sticky"}g.style.setProperty("position","fixed","important"),g.style.setProperty("left","0px","important"),g.style.setProperty("right","0px","important"),g.style.setProperty("width","100%","important"),g.style.setProperty("z-index","2147483000","important"),g.style.setProperty("visibility","visible","important"),g.style.setProperty("opacity","1","important"),g.style.setProperty("display","flex","important"),g.style.setProperty("bottom",o?`${n+4}px`:"0px","important");const r=g.getBoundingClientRect().height;if(f){const s=r+(o?n:0)+45;f.style.setProperty("padding-bottom",`${s}px`,"important"),f.style.setProperty("scroll-padding-bottom",`${s}px`,"important")}y.style.bottom=`${r+5}px`}if(requestAnimationFrame(e),setTimeout(e,300),setTimeout(e,1e3),window.addEventListener("resize",e),window.addEventListener("orientationchange",()=>{setTimeout(e,200)}),window.visualViewport&&(window.visualViewport.addEventListener("resize",e),window.visualViewport.addEventListener("scroll",e)),window.ResizeObserver){const a=new ResizeObserver(e);a.observe(g);const n=document.querySelector(t);n&&a.observe(n)}}Ke?.addEventListener("click",()=>{history.length>1?history.back():window.location.href="home.html"}),window.addEventListener("beforeunload",()=>{p&&C(h(u,"calls",p.callId),{status:"ended"}).catch(()=>{}),U&&U(),V&&V(),q&&q(),chatDocUnsub&&chatDocUnsub(),ie&&clearInterval(ie)});

/* ==========================================================
   VIP TICK (same rule as the profile page)
========================================================== */
const VITALSTAR_OWNER_UID="FvbfTXi65VgpuPtBxr8kGzBRLRr1";
const VIP_BADGE=`<span class="vip" role="img" aria-label="VIP" title="VIP">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path class="seal" d="M12.00 0.35L12.38 0.38L12.76 0.47L13.12 0.62L13.47 0.83L13.80 1.10L14.09 1.51L14.35 1.92L14.62 2.21L14.89 2.46L15.17 2.68L15.44 2.85L15.73 2.99L16.03 3.10L16.36 3.17L16.70 3.21L17.07 3.22L17.47 3.21L17.94 3.10L18.43 3.02L18.86 3.06L19.25 3.16L19.62 3.31L19.95 3.51L20.24 3.76L20.49 4.05L20.69 4.38L20.84 4.75L20.94 5.14L20.98 5.57L20.90 6.06L20.79 6.53L20.78 6.93L20.79 7.30L20.83 7.64L20.90 7.97L21.01 8.27L21.15 8.56L21.32 8.83L21.54 9.11L21.79 9.38L22.08 9.65L22.49 9.91L22.90 10.20L23.17 10.53L23.38 10.88L23.53 11.24L23.62 11.62L23.65 12.00L23.62 12.38L23.53 12.76L23.38 13.12L23.17 13.47L22.90 13.80L22.49 14.09L22.08 14.35L21.79 14.62L21.54 14.89L21.32 15.17L21.15 15.44L21.01 15.73L20.90 16.03L20.83 16.36L20.79 16.70L20.78 17.07L20.79 17.47L20.90 17.94L20.98 18.43L20.94 18.86L20.84 19.25L20.69 19.62L20.49 19.95L20.24 20.24L19.95 20.49L19.62 20.69L19.25 20.84L18.86 20.94L18.43 20.98L17.94 20.90L17.47 20.79L17.07 20.78L16.70 20.79L16.36 20.83L16.03 20.90L15.73 21.01L15.44 21.15L15.17 21.32L14.89 21.54L14.62 21.79L14.35 22.08L14.09 22.49L13.80 22.90L13.47 23.17L13.12 23.38L12.76 23.53L12.38 23.62L12.00 23.65L11.62 23.62L11.24 23.53L10.88 23.38L10.53 23.17L10.20 22.90L9.91 22.49L9.65 22.08L9.38 21.79L9.11 21.54L8.83 21.32L8.56 21.15L8.27 21.01L7.97 20.90L7.64 20.83L7.30 20.79L6.93 20.78L6.53 20.79L6.06 20.90L5.57 20.98L5.14 20.94L4.75 20.84L4.38 20.69L4.05 20.49L3.76 20.24L3.51 19.95L3.31 19.62L3.16 19.25L3.06 18.86L3.02 18.43L3.10 17.94L3.21 17.47L3.22 17.07L3.21 16.70L3.17 16.36L3.10 16.03L2.99 15.73L2.85 15.44L2.68 15.17L2.46 14.89L2.21 14.62L1.92 14.35L1.51 14.09L1.10 13.80L0.83 13.47L0.62 13.12L0.47 12.76L0.38 12.38L0.35 12.00L0.38 11.62L0.47 11.24L0.62 10.88L0.83 10.53L1.10 10.20L1.51 9.91L1.92 9.65L2.21 9.38L2.46 9.11L2.68 8.83L2.85 8.56L2.99 8.27L3.10 7.97L3.17 7.64L3.21 7.30L3.22 6.93L3.21 6.53L3.10 6.06L3.02 5.57L3.06 5.14L3.16 4.75L3.31 4.38L3.51 4.05L3.76 3.76L4.05 3.51L4.38 3.31L4.75 3.16L5.14 3.06L5.57 3.02L6.06 3.10L6.53 3.21L6.93 3.22L7.30 3.21L7.64 3.17L7.97 3.10L8.27 2.99L8.56 2.85L8.83 2.68L9.11 2.46L9.38 2.21L9.65 1.92L9.91 1.51L10.20 1.10L10.53 0.83L10.88 0.62L11.24 0.47L11.62 0.38Z"/><path class="tick" d="M7.4 12.3l3.1 3.1 6.1-6.3"/></svg></span>`;

document.body.insertAdjacentHTML("afterbegin",`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="vipBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb0ff"/><stop offset="1" stop-color="#0866ff"/></linearGradient></svg>`);

document.head.insertAdjacentHTML("beforeend",`<style>
#chatName{display:flex;align-items:center;min-width:0}
#chatName .name-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#chatName .vip{flex-shrink:0;margin-left:5px;line-height:0}
#chatName .vip svg{width:18px;height:18px;filter:drop-shadow(0 0 4px rgba(8,102,255,.65))}
.vip .seal{fill:url(#vipBlue) #1683ff}
.vip .tick{fill:none;stroke:#fff;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round}
</style>`);

function paintName(name,vip){
    if(I) I.innerHTML=`<span class="name-text">${we(name)}</span>${vip?VIP_BADGE:""}`;
}

async function isVip(){
    if(m===VITALSTAR_OWNER_UID) return true;
    try{ return (await ne(h(u,"vips",m))).exists(); }
    catch(error){ console.warn("VIP check failed:",error); return false; }
}

/* ==========================================================
   SAVED CHAT (shows at once, like WhatsApp)
========================================================== */
const CHAT_CACHE="vs_chatcache_";

function readChat(){
    try{ return JSON.parse(localStorage.getItem(CHAT_CACHE+m)); }
    catch{ return null; }
}

function saveChat(){
    if(!b||!m||!f) return;
    try{
        const last=Array.from(f.querySelectorAll(".message")).slice(-30);
        localStorage.setItem(CHAT_CACHE+m,JSON.stringify({
            owner:b.uid,
            name:I?.querySelector(".name-text")?.textContent||"",
            vip:!!I?.querySelector(".vip"),
            avatar:D?.getAttribute("src")||"",
            html:last.map(item=>item.outerHTML).join("")
        }));
    }catch{ /* storage full: the chat still works */ }
}

function clearChats(){
    try{
        Object.keys(localStorage)
            .filter(key=>key.startsWith(CHAT_CACHE))
            .forEach(key=>localStorage.removeItem(key));
    }catch{}
}

// Never show one account's saved chat to another account
function checkOwner(){
    const saved=readChat();
    if(saved&&saved.owner!==b.uid){
        clearChats();
        if(f) f.innerHTML="";
        if(I) I.textContent="";
        D?.removeAttribute("src");
    }
}

// Paint the saved chat straight away
const savedChat=m&&!b?readChat():null;
if(savedChat){
    if(savedChat.name) paintName(savedChat.name,savedChat.vip);
    if(savedChat.avatar&&D) D.src=savedChat.avatar;
    if(f){
        f.innerHTML=savedChat.html;
        requestAnimationFrame(de);
    }
}

/* ==========================================================
   LAYOUT
========================================================== */
document.head.insertAdjacentHTML("beforeend",`<style>
.chat-header.vs-chat-header{gap:10px;padding:10px 86px 10px 8px !important;min-height:68px}
#backBtn{width:34px;height:40px;flex:0 0 34px}
#chatAvatar{width:44px;height:44px;flex:0 0 44px}
.chat-user{min-width:0}
#chatName{font-size:17px}
#chatStatus{margin-top:3px;white-space:nowrap}
#chatStatus.is-online{text-shadow:none}
.vs-online-dot{animation:none}
#vsHeaderActions{right:10px !important;gap:8px !important}
.vs-header-btn,.vs-call-btn{width:34px !important;height:34px !important;flex-basis:34px !important}
#messages{gap:4px !important;padding-left:12px !important;padding-right:12px !important}
#messages .message{max-width:80% !important;padding:9px 13px 6px !important}
#messages .message.sent + .message.received,#messages .message.received + .message.sent{margin-top:12px !important}
#messageForm{gap:8px !important;padding:9px 10px !important;border-top:1px solid rgba(255,212,0,.3) !important;border-radius:0 !important}
#messageForm #messageInput{height:46px;border-radius:23px !important}
.vs-media-toggle{width:46px !important;height:46px !important;margin:0 !important;padding:0 !important;flex:0 0 46px}
#messageForm button[type="submit"]{width:46px;height:46px;min-height:46px;flex:0 0 46px;margin:0 !important;padding:0 !important;border-radius:50% !important;font-size:19px}
</style>`);
const sendBtn=g?.querySelector('button[type="submit"]');
if(sendBtn){sendBtn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-3-6z"/></svg>';sendBtn.setAttribute("aria-label","Send");}

if(Ke) Ke.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';

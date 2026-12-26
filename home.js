// ============================================================
// VITALSTAR HOME - home.js
// Feed, coin balance, Discover Groups, friend-request badge,
// recently-active friend cards, create-post button.
// Firebase v10.12.2
// ============================================================

import { auth, db, rtdb } from "./firebase.js";

import {
    collection, query, orderBy, limit, onSnapshot,
    getDoc, getDocs, doc, deleteDoc, updateDoc, increment,
    setDoc, addDoc, serverTimestamp, where, runTransaction, getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { ref, onValue, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


// ############################################################
// VIP BADGE (the owner, plus anyone with a document in "vips")
// ############################################################

const OWNER_UID = "FvbfTXi65VgpuPtBxr8kGzBRLRr1";
const vipCache = new Map();

function isVip(uid){

    if(!uid){
        return Promise.resolve(false);
    }

    if(uid === OWNER_UID){
        return Promise.resolve(true);
    }

    if(!vipCache.has(uid)){
        vipCache.set(uid, getDoc(doc(db, "vips", uid))
            .then(snap => snap.exists())
            .catch(error => {
                console.warn("VIP check failed:", error);
                vipCache.delete(uid);
                return false;
            }));
    }

    return vipCache.get(uid);
}

const VIP_BADGE = `<span class="vip" role="img" aria-label="VIP" title="VIP">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path class="seal" d="M12.00 0.35L12.38 0.38L12.76 0.47L13.12 0.62L13.47 0.83L13.80 1.10L14.09 1.51L14.35 1.92L14.62 2.21L14.89 2.46L15.17 2.68L15.44 2.85L15.73 2.99L16.03 3.10L16.36 3.17L16.70 3.21L17.07 3.22L17.47 3.21L17.94 3.10L18.43 3.02L18.86 3.06L19.25 3.16L19.62 3.31L19.95 3.51L20.24 3.76L20.49 4.05L20.69 4.38L20.84 4.75L20.94 5.14L20.98 5.57L20.90 6.06L20.79 6.53L20.78 6.93L20.79 7.30L20.83 7.64L20.90 7.97L21.01 8.27L21.15 8.56L21.32 8.83L21.54 9.11L21.79 9.38L22.08 9.65L22.49 9.91L22.90 10.20L23.17 10.53L23.38 10.88L23.53 11.24L23.62 11.62L23.65 12.00L23.62 12.38L23.53 12.76L23.38 13.12L23.17 13.47L22.90 13.80L22.49 14.09L22.08 14.35L21.79 14.62L21.54 14.89L21.32 15.17L21.15 15.44L21.01 15.73L20.90 16.03L20.83 16.36L20.79 16.70L20.78 17.07L20.79 17.47L20.90 17.94L20.98 18.43L20.94 18.86L20.84 19.25L20.69 19.62L20.49 19.95L20.24 20.24L19.95 20.49L19.62 20.69L19.25 20.84L18.86 20.94L18.43 20.98L17.94 20.90L17.47 20.79L17.07 20.78L16.70 20.79L16.36 20.83L16.03 20.90L15.73 21.01L15.44 21.15L15.17 21.32L14.89 21.54L14.62 21.79L14.35 22.08L14.09 22.49L13.80 22.90L13.47 23.17L13.12 23.38L12.76 23.53L12.38 23.62L12.00 23.65L11.62 23.62L11.24 23.53L10.88 23.38L10.53 23.17L10.20 22.90L9.91 22.49L9.65 22.08L9.38 21.79L9.11 21.54L8.83 21.32L8.56 21.15L8.27 21.01L7.97 20.90L7.64 20.83L7.30 20.79L6.93 20.78L6.53 20.79L6.06 20.90L5.57 20.98L5.14 20.94L4.75 20.84L4.38 20.69L4.05 20.49L3.76 20.24L3.51 19.95L3.31 19.62L3.16 19.25L3.06 18.86L3.02 18.43L3.10 17.94L3.21 17.47L3.22 17.07L3.21 16.70L3.17 16.36L3.10 16.03L2.99 15.73L2.85 15.44L2.68 15.17L2.46 14.89L2.21 14.62L1.92 14.35L1.51 14.09L1.10 13.80L0.83 13.47L0.62 13.12L0.47 12.76L0.38 12.38L0.35 12.00L0.38 11.62L0.47 11.24L0.62 10.88L0.83 10.53L1.10 10.20L1.51 9.91L1.92 9.65L2.21 9.38L2.46 9.11L2.68 8.83L2.85 8.56L2.99 8.27L3.10 7.97L3.17 7.64L3.21 7.30L3.22 6.93L3.21 6.53L3.10 6.06L3.02 5.57L3.06 5.14L3.16 4.75L3.31 4.38L3.51 4.05L3.76 3.76L4.05 3.51L4.38 3.31L4.75 3.16L5.14 3.06L5.57 3.02L6.06 3.10L6.53 3.21L6.93 3.22L7.30 3.21L7.64 3.17L7.97 3.10L8.27 2.99L8.56 2.85L8.83 2.68L9.11 2.46L9.38 2.21L9.65 1.92L9.91 1.51L10.20 1.10L10.53 0.83L10.88 0.62L11.24 0.47L11.62 0.38Z"/><path class="tick" d="M7.4 12.3l3.1 3.1 6.1-6.3"/></svg></span>`;

// Badge colours and look, added once
document.body.insertAdjacentHTML("afterbegin", `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <linearGradient id="vipBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#3fb0ff"/>
            <stop offset="1" stop-color="#0866ff"/>
        </linearGradient>
    </svg>`);

document.head.insertAdjacentHTML("beforeend", `<style>
    .vip{flex:0 0 auto;display:inline-flex}
    .vip svg{width:18px;height:18px;filter:drop-shadow(0 0 4px rgba(8,102,255,.65))}
    .vip .seal{fill:url(#vipBlue)}
    .vip .tick{fill:none;stroke:#fff;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round}
    #feed .user-details h3{display:flex;align-items:center;gap:5px}
    #feed .user-details h3 a{min-width:0;overflow:hidden;text-overflow:ellipsis}
    #stories .fcard-name.has-vip{display:flex;align-items:center;justify-content:center;gap:3px;max-width:100%}
    #stories .fcard-name.has-vip > span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #stories .fcard-name .vip svg{width:14px;height:14px}
</style>`);


// ############################################################
// COIN BALANCE (header pill, live from users/{uid})
// ############################################################

{

const coinBalance = document.getElementById("walletBalance");

let stopWallet = null;

function showCoins(text){
    if(coinBalance){
        coinBalance.textContent = text;
    }
}

// Same fields the Wallet page reads (kobo first, naira as a fallback)
function formatCoins(data){

    const kobo = Number(
        data.walletBalanceKobo ??
        (Number(data.walletBalance || 0) * 100)
    );

    const naira = (Number.isFinite(kobo) ? kobo : 0) / 100;

    if(naira >= 1000000){
        return "\u20A6" + new Intl.NumberFormat("en-NG", {
            notation: "compact",
            maximumFractionDigits: 1
        }).format(naira);
    }

    return "\u20A6" + naira.toLocaleString("en-NG", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}

onAuthStateChanged(auth, user => {

    stopWallet?.();
    stopWallet = null;

    if(!user){
        showCoins("\u2014");
        return;
    }

    showCoins("\u2026");

    try{

        stopWallet = onSnapshot(
            doc(db, "users", user.uid),
            snap => showCoins(snap.exists() ? formatCoins(snap.data()) : "\u2014"),
            error => {
                console.error("Coin balance error:", error);
                showCoins("\u2014");
            }
        );

    }catch(error){
        console.error("Coin balance setup:", error);
        showCoins("\u2014");
    }
});

}

// ############################################################
// SOCIAL FEED + NOTIFICATION BADGE
// ############################################################

{


// ============================================================
// ELEMENTS
// ============================================================

const feed = document.getElementById("feed");
const notificationBadge = document.getElementById("notificationBadge");


// ============================================================
// SAFE HTML
// ============================================================

function escapeHTML(value = "") {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// ============================================================
// ICONS (inline SVG, no emojis)
// ============================================================

const svg = body =>
    `<svg class="vs-ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

const ICON = {
    heart:   svg('<path d="M12 20.5s-8-4.6-8-10.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 6-8 10.6-8 10.6z"/>'),
    comment: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
    share:   svg('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/>'),
    dots:    svg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
    globe:   svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    friends: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.8"/><path d="M17 14.3a5.5 5.5 0 0 1 4.5 5.7"/>'),
    lock:    svg('<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    check:   svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.5"/>'),
    star:    svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/>')
};


// ============================================================
// FEED STYLES (follow the page theme variables)
// ============================================================

const style = document.createElement("style");

style.textContent = `

.vs-ic{
    width:1em;height:1em;
    fill:none;stroke:currentColor;
    stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;
    flex:0 0 auto;
}

#feed{
    width:100%;max-width:900px;
    margin:0 auto;padding:0 0 110px;
}

/* ---------- POST CARD ---------- */

.post-card{
    position:relative;
    width:100%;
    margin:0 0 8px;
    padding:0;
    background:var(--vs-card,#fff);
    border-bottom:1px solid var(--vs-line,rgba(90,130,255,.2));
    color:var(--vs-text,#141a33);
    overflow:hidden;
    animation:vsPostIn .35s ease both;
}

@keyframes vsPostIn{
    from{opacity:0;transform:translateY(10px)}
    to{opacity:1;transform:translateY(0)}
}

/* ---------- AUTHOR ROW ---------- */

.user-info{
    display:flex;align-items:center;gap:10px;
    padding:12px 8px 8px 12px;
}

.avatar{
    width:44px;height:44px;min-width:44px;
    margin:0;padding:0;
    border-radius:50%;overflow:hidden;
    background:var(--vs-chip,#0e1e4e);
    border:2px solid var(--vs-purple,#4d8dff);
}

.avatar img{
    width:100%;height:100%;
    object-fit:cover;display:block;border-radius:50%;
}

.avatar-fallback{
    width:100%;height:100%;border-radius:50%;
    display:flex;align-items:center;justify-content:center;
    background:var(--vs-brand-grad,linear-gradient(135deg,#6a3cff,#19c8ff));
    color:#fff;font-size:18px;font-weight:900;
}

.user-details{min-width:0;flex:1}

.user-details h3{
    margin:0;font-size:15px;font-weight:850;line-height:1.25;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}

.user-details h3 a{color:var(--vs-text,#fff);text-decoration:none}
.user-details h3 a:hover{color:var(--vs-cyan,#19c8ff)}

.verified-ic{
    display:inline-block;vertical-align:-2px;
    margin-left:3px;font-size:14px;
    color:var(--vs-cyan,#19c8ff);
}

.post-meta{
    display:flex;align-items:center;gap:5px;
    margin-top:3px;font-size:11px;
    color:var(--vs-dim,#8396c4);
}

.post-privacy{display:inline-flex;align-items:center;gap:3px}
.post-privacy .vs-ic{font-size:12px}

.post-menu{
    width:36px;height:36px;border:0;border-radius:50%;
    display:flex;align-items:center;justify-content:center;
    background:transparent;color:var(--vs-muted,#a9bbe6);
    font-size:20px;cursor:pointer;
}
.post-menu:hover{background:var(--vs-hover,rgba(60,110,255,.12));color:var(--vs-text,#fff)}

.post-options{
    position:absolute;top:52px;right:10px;z-index:5;
    min-width:170px;padding:6px;border-radius:14px;
    background:var(--vs-card,#fff);
    border:1px solid var(--vs-line,rgba(90,130,255,.2));
    box-shadow:0 10px 28px rgba(0,0,0,.2);
}

.post-options button{
    display:block;width:100%;padding:11px 12px;
    border:0;border-radius:10px;background:transparent;
    color:var(--vs-text,#141a33);
    font-size:14px;font-weight:700;text-align:left;cursor:pointer;
}

.post-options button:active{background:var(--vs-hover,rgba(60,110,255,.12))}
.post-options button.danger{color:#e0294a}

/* ---------- TEXT ---------- */

.post-text{
    margin:0;padding:2px 14px 12px;
    font-size:15px;line-height:1.55;
    white-space:pre-wrap;overflow-wrap:anywhere;
    color:var(--vs-text,#fff);
}

.post-text .hashtag{color:var(--vs-purple,#4d8dff);font-weight:700}

/* ---------- MEDIA ---------- */

.post-media{
    margin:0;
    overflow:hidden;
    background:var(--vs-input,#eef1fa);
}

.post-photo,
.post-video{
    width:100%!important;max-width:100%!important;
    max-height:620px;display:block;
    object-fit:cover;border-radius:0!important;
}

.post-video{background:#000}

/* ---------- ACTION ROW ---------- */

.post-buttons{
    display:flex!important;
    gap:28px!important;
    width:100%;margin:0!important;
    padding:6px 14px;
    border-top:0!important;
}

.post-buttons button{
    height:36px;
    display:flex;align-items:center;gap:7px;
    padding:0;border:0;background:transparent;
    color:var(--vs-dim,#65708f);
    font-size:13px;font-weight:700;
    cursor:pointer;
}

.post-buttons button .vs-ic{font-size:21px}
.post-buttons button:active{transform:scale(.94)}
.post-buttons button[aria-pressed="true"]{color:var(--vs-pink,#ff3b6b)}

@keyframes vsHeart{
    0%{transform:scale(1)}
    35%{transform:scale(1.22)}
    70%{transform:scale(.94)}
    100%{transform:scale(1)}
}

/* ---------- EMPTY / ERROR ---------- */

.vs-empty{
    padding:50px 20px;text-align:center;
    border:1px solid var(--vs-card-border,rgba(70,120,255,.42));
    border-radius:22px;background:var(--vs-card,#0a1634);
}

.vs-empty-icon{font-size:44px;margin-bottom:12px;color:var(--vs-cyan,#19c8ff)}

.vs-empty-title{font-size:18px;font-weight:850;margin-bottom:6px;color:var(--vs-text,#fff)}
.vs-empty-text{font-size:13px;color:var(--vs-dim,#8396c4)}

.vs-error{
    padding:20px;text-align:center;border-radius:18px;
    color:#ff9292;background:rgba(255,50,80,.08);
    border:1px solid rgba(255,50,80,.16);
}

@media(max-width:600px){
    #feed{padding:0 0 95px}
    .post-text{font-size:14px}
}

/* Flat, full-width posts, even if the page styles say otherwise */
#feed .post-card{
    border-radius:0!important;
    border-width:0 0 1px!important;
    box-shadow:none!important;
}

@media(max-width:600px){
    #feed .post-card{
        width:100vw!important;
        max-width:100vw!important;
        margin-left:calc(50% - 50vw)!important;
        margin-right:0!important;
    }
}

@media(prefers-reduced-motion:reduce){
    .post-card{animation:none}
}

`;

document.head.appendChild(style);


// ============================================================
// SMALL POST-LOADING INDICATOR (shown inside the feed)
// ============================================================

const indicatorStyle = document.createElement("style");

indicatorStyle.id = "vitalStarIndicatorStyles";

indicatorStyle.textContent = `

    @keyframes vsLoaderSpin { to { transform: rotate(360deg); } }

    @keyframes vsLoaderPulse {
        0%, 100% { opacity:.55; transform:scale(.94); }
        50%      { opacity:1;   transform:scale(1.06); }
    }

    @keyframes vsLoaderDots {
        0%, 20%   { opacity:.2; }
        50%       { opacity:1; }
        80%, 100% { opacity:.2; }
    }

    @keyframes vsLoaderShimmer {
        from { background-position:200% 0; }
        to   { background-position:-200% 0; }
    }

    .vs-feed-loader{
        display:flex;flex-direction:column;align-items:center;
        gap:14px;width:100%;padding:6px 0 0;
    }

    .vs-feed-loader-pill{
        display:inline-flex;align-items:center;gap:10px;
        padding:8px 16px 8px 9px;border-radius:999px;
        background:linear-gradient(145deg, rgba(14,30,78,.9), rgba(6,14,42,.95));
        border:1px solid rgba(70,130,255,.45);
        box-shadow:0 0 16px rgba(30,110,255,.28), inset 0 0 10px rgba(0,190,255,.08);
    }

    .vs-feed-loader-ring{
        position:relative;width:30px;height:30px;flex:0 0 30px;
        display:flex;align-items:center;justify-content:center;
    }

    .vs-feed-loader-ring::before{
        content:"";position:absolute;inset:0;border-radius:50%;
        border:2.5px solid rgba(120,160,255,.18);
        border-top-color:#19c8ff;border-right-color:#4d8dff;
        animation:vsLoaderSpin .8s linear infinite;
        filter:drop-shadow(0 0 4px rgba(25,200,255,.7));
    }

    .vs-feed-loader-vs{
        font-size:9.5px;font-weight:900;letter-spacing:.3px;color:#fff;
        animation:vsLoaderPulse 1.3s ease-in-out infinite;
    }

    .vs-feed-loader-text{
        color:#dbe6ff;font-size:12.5px;font-weight:800;
        letter-spacing:.2px;white-space:nowrap;
    }

    .vs-feed-loader-text i{font-style:normal;animation:vsLoaderDots 1.2s ease-in-out infinite}
    .vs-feed-loader-text i:nth-child(2){animation-delay:.2s}
    .vs-feed-loader-text i:nth-child(3){animation-delay:.4s}

    .vs-feed-skeleton{
        width:100%;padding:14px;border-radius:20px;
        background:var(--vs-card,#fff);
        border:1px solid var(--vs-line,rgba(90,130,255,.2));
    }

    .vs-sk-row{display:flex;align-items:center;gap:10px;margin-bottom:14px}

    .vs-sk-circle,
    .vs-sk-bar,
    .vs-sk-block{
        background:linear-gradient(90deg,
            rgba(110,150,255,.10),
            rgba(110,150,255,.24),
            rgba(110,150,255,.10));
        background-size:200% 100%;
        animation:vsLoaderShimmer 1.5s linear infinite;
    }

    .vs-sk-circle{width:46px;height:46px;border-radius:50%;flex:0 0 46px}
    .vs-sk-lines{flex:1;display:flex;flex-direction:column;gap:8px}
    .vs-sk-bar{height:10px;border-radius:6px;width:55%}
    .vs-sk-bar.short{width:30%;height:8px}
    .vs-sk-block{height:130px;border-radius:16px}

    @media (prefers-reduced-motion: reduce){
        .vs-feed-loader-ring::before,
        .vs-feed-loader-vs,
        .vs-feed-loader-text i,
        .vs-sk-circle,
        .vs-sk-bar,
        .vs-sk-block{animation:none}
    }

`;

document.head.appendChild(indicatorStyle);


const loader = document.createElement("div");

loader.id = "vitalstarFeedLoader";
loader.className = "vs-feed-loader";
loader.setAttribute("role", "status");
loader.setAttribute("aria-live", "polite");

loader.innerHTML = `

    <div class="vs-feed-loader-pill">

        <div class="vs-feed-loader-ring">
            <span class="vs-feed-loader-vs">VS</span>
        </div>

        <span class="vs-feed-loader-text">
            Loading posts<i>.</i><i>.</i><i>.</i>
        </span>

    </div>

    <div class="vs-feed-skeleton" aria-hidden="true">

        <div class="vs-sk-row">
            <div class="vs-sk-circle"></div>
            <div class="vs-sk-lines">
                <div class="vs-sk-bar"></div>
                <div class="vs-sk-bar short"></div>
            </div>
        </div>

        <div class="vs-sk-block"></div>

    </div>

`;

if(feed && !feed.children.length){
    feed.appendChild(loader);
}

let loaderHidden = false;

function hideVitalStarLoader(){

    if(loaderHidden){
        return;
    }

    loaderHidden = true;

    if(loader.parentNode){
        loader.parentNode.removeChild(loader);
    }
}


// ============================================================
// DATE
// ============================================================

function formatPostDate(timestamp){

    if(!timestamp){
        return "Just now";
    }

    try{

        const date = timestamp.toDate();
        const seconds = Math.floor((new Date() - date) / 1000);

        if(seconds < 60){
            return "Just now";
        }

        const minutes = Math.floor(seconds / 60);

        if(minutes < 60){
            return `${minutes}m ago`;
        }

        const hours = Math.floor(minutes / 60);

        if(hours < 24){
            return `${hours}h ago`;
        }

        const days = Math.floor(hours / 24);

        if(days < 7){
            return `${days}d ago`;
        }

        return date.toLocaleDateString(undefined, { day:"numeric", month:"short" });

    }catch{
        return "Just now";
    }
}


// ============================================================
// TEXT WITH HASHTAGS
// ============================================================

function formatPostText(text){

    return escapeHTML(text).replace(
        /(^|\s)(#[a-zA-Z0-9_]+)/g,
        '$1<span class="hashtag">$2</span>'
    );
}


// ============================================================
// AVATAR
// ============================================================

function createAvatar(profilePicture, fullName){

    const safeName = escapeHTML(fullName);

    const firstLetter = escapeHTML((fullName || "V").charAt(0).toUpperCase());

    if(profilePicture){

        return `

            <img
                src="${escapeHTML(profilePicture)}"
                alt="${safeName}"
                loading="lazy"
                onerror="
                    this.style.display='none';
                    this.nextElementSibling.style.display='flex';
                "
            >

            <div class="avatar-fallback" style="display:none;">${firstLetter}</div>

        `;
    }

    return `<div class="avatar-fallback">${firstLetter}</div>`;
}


// ============================================================
// POST VISIBILITY (drawn icon + label)
// ============================================================

function getPrivacy(post){

    const value = String(post.privacy || post.visibility || "Public").toLowerCase();

    if(value === "friends"){
        return { icon: ICON.friends, label: "Friends" };
    }

    if(value === "private"){
        return { icon: ICON.lock, label: "Only me" };
    }

    return { icon: ICON.globe, label: "Public" };
}


// ============================================================
// MEDIA
// ============================================================

function createMedia(post){

    let html = "";

    if(post.image){

        html += `

            <div class="post-media">

                <img
                    class="post-photo"
                    src="${escapeHTML(post.image)}"
                    alt="Post image"
                    loading="lazy"
                >

            </div>

        `;
    }

    if(post.video){

        html += `

            <div class="post-media">

                <video class="post-video" controls preload="metadata" playsinline>

                    <source src="${escapeHTML(post.video)}" type="video/mp4">

                    Your browser does not support video.

                </video>

            </div>

        `;
    }

    return html;
}


// ============================================================
// FEED QUERY
// ============================================================

const postsQuery = query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(10)
);


// ============================================================
// LOAD FEED
// ============================================================

// Changes only what is different, so videos and scrolling are not reset
function updateFeed(cards){

    const current = new Map(
        [...feed.querySelectorAll(".post-card")].map(card => [card.dataset.postId, card])
    );

    const wanted = cards.map(({ postId, signature, markup, date, counts }) => {

        let card = current.get(postId);

        if(!card || card.signature !== signature){

            const holder = document.createElement("template");
            holder.innerHTML = markup.trim();
            card = holder.content.firstElementChild;
            card.signature = signature;

            return card;
        }

        // Same post: just refresh the time and the numbers
        card.querySelector(".post-meta > span").textContent = date;

        card.querySelectorAll(".post-buttons button span").forEach((span, index) => {

            // Leave a like that is still being saved
            if(index === 0 && likesInFlight.has(postId)){
                return;
            }

            span.textContent = counts[index];
        });

        return card;
    });

    // Remove old posts and messages, then add only what is missing
    [...feed.children].forEach(child => {
        if(!wanted.includes(child)){
            child.remove();
        }
    });

    wanted.forEach((card, index) => {
        if(feed.children[index] !== card){
            feed.insertBefore(card, feed.children[index] || null);
        }
    });
}

// Remember each author, so a like does not download every profile again
const authorCache = new Map();

function getAuthor(uid){

    if(!authorCache.has(uid)){

        const request = getDoc(doc(db, "users", uid));

        request.catch(() => authorCache.delete(uid));
        authorCache.set(uid, request);
    }

    return authorCache.get(uid);
}

let renderNumber = 0;

// Posts only load while the Posts button is highlighted
let stopPosts = null;

function startPosts(){

    if(stopPosts){
        return;
    }

    stopPosts = onSnapshot(

    postsQuery,

    async snapshot => {

        const thisRender = ++renderNumber;

        if(!feed){
            hideVitalStarLoader();
            return;
        }

        if(snapshot.empty){

            feed.innerHTML = `

                <div class="vs-empty">

                    <div class="vs-empty-icon">${ICON.star}</div>

                    <div class="vs-empty-title">Your feed is waiting</div>

                    <div class="vs-empty-text">
                        Be the first to share something with VitalStar.
                    </div>

                </div>

            `;

            hideVitalStarLoader();

            return;
        }

        try{

            const profileResults = await Promise.all(

                snapshot.docs.map(async postDoc => {

                    const post = postDoc.data();

                    let fullName = post.fullName || post.username || "VitalStar User";
                    let username = post.username || "";
                    let profilePicture = post.profilePicture || "";
                    let verified = false;

                    try{

                        if(post.uid){

                            const userSnap = await getAuthor(post.uid);

                            if(userSnap.exists()){

                                const userData = userSnap.data();

                                fullName = userData.fullName || userData.username || fullName;
                                username = userData.username || username;
                                profilePicture = userData.profilePicture || profilePicture;
                                verified = userData.verified === true || userData.isVerified === true;
                            }
                        }

                    }catch(error){
                        console.error("Profile loading error:", error);
                    }

                    const vip = await isVip(post.uid);

                    return {
                        vip,
                        post,
                        postId: postDoc.id,
                        fullName,
                        username,
                        profilePicture,
                        verified
                    };
                })
            );

            // Another button was tapped while profiles were loading
            if(!stopPosts || thisRender !== renderNumber){
                return;
            }

            const cards = [];

            for(const item of profileResults){

                const { post, postId, fullName, profilePicture, verified, vip } = item;

                const safeName = escapeHTML(fullName);
                const safeUid = escapeHTML(post.uid || "");
                const safeId = escapeHTML(postId);

                const text = post.text ? formatPostText(post.text) : "";
                const date = formatPostDate(post.createdAt);
                const privacy = getPrivacy(post);
                const avatar = createAvatar(profilePicture, fullName);
                const media = createMedia(post);

                const likes = Number(post.likes) || 0;
                const comments = Number(post.comments) || 0;

                const markup = `

<article class="post-card" data-post-id="${safeId}" data-uid="${safeUid}">

    <div class="user-info">

        <div class="avatar">${avatar}</div>

        <div class="user-details">

            <h3>
                <a href="profile.html?uid=${encodeURIComponent(safeUid)}">${safeName}</a>
                ${vip ? VIP_BADGE : verified ? `<span class="verified-ic" title="Verified">${ICON.check}</span>` : ""}
            </h3>

            <div class="post-meta">
                <span>${escapeHTML(date)}</span>
                <span class="post-privacy" title="${escapeHTML(privacy.label)}">
                    ${privacy.icon}${escapeHTML(privacy.label)}
                </span>
            </div>

        </div>

        <button
            class="post-menu"
            type="button"
            aria-label="Post options"
            onclick="postOptions('${safeId}', this)"
        >${ICON.dots}</button>

    </div>

    ${text ? `<div class="post-text">${text}</div>` : ""}

    ${media}

    <div class="post-buttons">

        <button type="button" aria-label="Like" onclick="likePost('${safeId}')">
            ${ICON.heart}<span>${likes}</span>
        </button>

        <button type="button" aria-label="Comments" onclick="openComments('${safeId}')">
            ${ICON.comment}<span>${comments}</span>
        </button>

        <button type="button" aria-label="Share" onclick="sharePost('${safeId}')">
            ${ICON.share}<span>${Number(post.shares) || 0}</span>
        </button>

    </div>

</article>

`;

                cards.push({
                    postId,
                    markup,
                    date,
                    counts: [likes, comments, Number(post.shares) || 0],
                    signature: JSON.stringify([
                        fullName, profilePicture, verified, vip, post.uid,
                        post.text, post.image, post.video, privacy.label
                    ])
                });
            }

            updateFeed(cards);

            showMyLikes();

            hideVitalStarLoader();

        }catch(error){

            console.error("Feed rendering error:", error);

            feed.innerHTML = `<div class="vs-error">Unable to load your feed right now.</div>`;

            hideVitalStarLoader();
        }
    },

    error => {

        console.error("Post loading error:", error);

        if(feed){
            feed.innerHTML = `<div class="vs-error">Unable to load posts right now.</div>`;
        }

        hideVitalStarLoader();
    }
    );
}

function hidePosts(){

    stopPosts?.();
    stopPosts = null;

    hideVitalStarLoader();

    // Remove only post items, so other tabs' content is left alone
    feed?.querySelectorAll(".post-card, .vs-empty, .vs-error")
        .forEach(element => element.remove());
}

window.addEventListener("vs:tab", event => {

    if(event.detail === "Posts"){
        startPosts();
    }else{
        hidePosts();
    }
});

startPosts();


// ============================================================
// POST OPTIONS (three dots menu)
// ============================================================

// Admins have a document in "admins", the owner has one in "Owner"
// (the same check the Admin Panel uses)
async function isStaff(uid){

    const exists = async name => {
        try{
            return (await getDoc(doc(db, name, uid))).exists();
        }catch(error){
            return false;
        }
    };

    const results = await Promise.all([exists("admins"), exists("Owner")]);

    return results.includes(true);
}

function closePostMenu(){
    document.querySelector(".post-options")?.remove();
}

function menuItem(label, action, danger = false){

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = label;
    button.className = danger ? "danger" : "";

    button.addEventListener("click", () => {
        closePostMenu();
        action();
    });

    return button;
}

window.postOptions = async function(postId, dotsButton){

    const card = dotsButton.closest(".post-card");

    // Tapping the dots again closes the menu
    const wasOpen = card.querySelector(".post-options");

    closePostMenu();

    if(wasOpen){
        return;
    }

    const menu = document.createElement("div");
    menu.className = "post-options";
    menu.appendChild(menuItem("Report post", () => reportPost(postId)));
    card.appendChild(menu);

    const user = auth.currentUser;

    if(!user){
        return;
    }

    // Delete shows only for the creator, an admin or the owner
    if(card.dataset.uid === user.uid || await isStaff(user.uid)){
        menu.appendChild(menuItem("Delete post", () => deletePost(postId), true));
    }
};

// Tapping anywhere else closes the menu
document.addEventListener("click", event => {

    if(!event.target.closest(".post-menu, .post-options")){
        closePostMenu();
    }
});


// ============================================================
// REPORT POST (shows in the Admin Panel under Reports)
// ============================================================

async function reportPost(postId){

    const user = auth.currentUser;

    if(!user){
        alert("Please login first.");
        return;
    }

    const reason = prompt("Why are you reporting this post?")?.trim();

    if(!reason){
        return;
    }

    try{

        const details = `${reason}\n\nPost ID: ${postId}\n` +
            `${window.location.origin}/comments.html?postId=${encodeURIComponent(postId)}`;

        // Same fields the Admin Panel reads and writes
        await addDoc(collection(db, "reports"), {
            uid: user.uid,
            email: user.email || "",
            category: "Abuse or inappropriate content",
            details: details.slice(0, 4000),
            status: "open",
            createdAt: serverTimestamp()
        });

        alert("Report sent. Thank you.");

    }catch(error){

        console.error("Report post error:", error);

        alert("Unable to send report.");
    }
}


// ============================================================
// DELETE POST
// ============================================================

async function deletePost(postId){

    const user = auth.currentUser;

    if(!user){
        alert("Please login first.");
        return;
    }

    try{

        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);

        if(!postSnap.exists()){
            alert("Post not found.");
            return;
        }

        if(postSnap.data().uid !== user.uid && !(await isStaff(user.uid))){
            alert("You are not allowed to delete this post.");
            return;
        }

        if(!confirm("Delete this post?")){
            return;
        }

        await deleteDoc(postRef);

    }catch(error){

        console.error("Delete post error:", error);

        alert("Unable to delete post.");
    }
}


// ============================================================
// LIKE
// ============================================================

// One record per user, shared with Reels and Comments: postLikes/{postId}_{uid}.
// "likes" holds older likes made on this page, so it is still checked.
const likedPosts = new Map();
const likesInFlight = new Set();

const likeButtonFor = postId => feed?.querySelector(
    `[data-post-id="${CSS.escape(postId)}"] .post-buttons button:first-child`
);

function paintLike(postId){

    const button = likeButtonFor(postId);

    if(!button){
        return;
    }

    const liked = likedPosts.get(postId) === true;
    const icon = button.querySelector(".vs-ic");

    button.setAttribute("aria-pressed", String(liked));

    if(icon){
        icon.style.fill = liked ? "currentColor" : "none";
    }
}

async function showMyLikes(){

    await auth.authStateReady();

    const user = auth.currentUser;

    if(!user || !feed){
        return;
    }

    feed.querySelectorAll(".post-card").forEach(async card => {

        const postId = card.dataset.postId;
        const id = `${postId}_${user.uid}`;

        paintLike(postId);

        try{

            const [current, old] = await Promise.all([
                getDoc(doc(db, "postLikes", id)),
                getDoc(doc(db, "likes", id))
            ]);

            // Don't overwrite a tap that is still being saved
            if(likesInFlight.has(postId)){
                return;
            }

            likedPosts.set(postId, current.exists() || old.exists());
            paintLike(postId);

        }catch(error){
            console.warn("Like state error:", error);
        }
    });
}

// Refresh the hearts when the user comes back with the Back button
window.addEventListener("pageshow", event => {
    if(event.persisted){
        showMyLikes();
    }
});

window.likePost = async function(postId){

    const user = auth.currentUser;

    if(!user){
        alert("Please login first.");
        return;
    }

    if(likesInFlight.has(postId)){
        return;
    }

    likesInFlight.add(postId);

    const button = likeButtonFor(postId);

    if(button){

        button.style.animation = "vsHeart .35s ease";

        setTimeout(() => {
            button.style.animation = "";
        }, 400);
    }

    // Show the change at once, then save it in the background
    const wasLiked = likedPosts.get(postId) === true;
    const before = Number(button?.querySelector("span")?.textContent) || 0;

    const showLike = (liked, count) => {

        likedPosts.set(postId, liked);
        paintLike(postId);

        // Find the button again, in case the feed was redrawn
        const counter = likeButtonFor(postId)?.querySelector("span");

        if(counter){
            counter.textContent = String(Math.max(0, count));
        }
    };

    showLike(!wasLiked, before + (wasLiked ? -1 : 1));

    let saved = false;

    try{

        const id = `${postId}_${user.uid}`;
        const postRef = doc(db, "posts", postId);
        const likeRef = doc(db, "postLikes", id);
        const oldRef = doc(db, "likes", id);

        const result = await runTransaction(db, async transaction => {

            const post = await transaction.get(postRef);

            if(!post.exists()){
                return null;
            }

            const current = await transaction.get(likeRef);
            const old = await transaction.get(oldRef);
            const records = [current, old].filter(item => item.exists());

            if(records.length){

                records.forEach(item => transaction.delete(item.ref));

                // Two records means this user was counted twice
                transaction.update(postRef, { likes: increment(-records.length) });

                return { liked: false, data: post.data() };
            }

            transaction.set(likeRef, {
                uid: user.uid,
                postId,
                createdAt: serverTimestamp()
            });

            transaction.update(postRef, { likes: increment(1) });

            return { liked: true, data: post.data() };
        });

        if(!result){
            showLike(wasLiked, before);
            return;
        }

        saved = true;

        // Correct the screen if the first guess was wrong
        if(result.liked === wasLiked){
            showLike(result.liked, before + (result.liked ? 1 : -1));
        }else{
            likedPosts.set(postId, result.liked);
            paintLike(postId);
        }

        const postData = result.data;

        if(!result.liked || postData.uid === user.uid){
            return;
        }

        const userSnap = await getDoc(doc(db, "users", user.uid));

        if(!userSnap.exists()){
            return;
        }

        const currentUser = userSnap.data();

        await addDoc(collection(db, "notifications"), {
            receiverId: postData.uid,
            senderId: user.uid,
            senderName: currentUser.fullName || currentUser.username || "VitalStar User",
            senderPhoto: currentUser.profilePicture || "",
            senderPhotoURL: currentUser.profilePicture || "",
            text: "liked your post ❤️",
            message: `${currentUser.fullName || currentUser.username || "VitalStar User"} liked your post ❤️`,
            type: "like",
            postId,
            read: false,
            createdAt: serverTimestamp()
        });

    }catch(error){
        console.error("Like error:", error);

        // Undo the change if it could not be saved
        if(!saved){
            showLike(wasLiked, before);
        }
    }finally{
        likesInFlight.delete(postId);
    }
};


// ============================================================
// COMMENTS
// ============================================================

window.openComments = function(postId){

    window.location.href = `comments.html?postId=${encodeURIComponent(postId)}`;
};


// ============================================================
// SHARE
// ============================================================

window.sharePost = async function(postId){

    try{

        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);

        if(!postSnap.exists()){
            alert("Post not found.");
            return;
        }

        const post = postSnap.data();

        const shareUrl =
            `${window.location.origin}/comments.html?postId=${encodeURIComponent(postId)}`;

        if(navigator.share){

            await navigator.share({
                title: "VitalStar Post",
                text: post.text || "Check out this post on VitalStar!",
                url: shareUrl
            });

        }else if(navigator.clipboard){

            await navigator.clipboard.writeText(shareUrl);

            alert("Post link copied");
        }

        await updateDoc(postRef, { shares: increment(1) });

    }catch(error){

        if(error.name !== "AbortError"){
            console.error("Share error:", error);
        }
    }
};


// ============================================================
// AUTH / WELCOME / ONLINE COUNT
// ============================================================

onAuthStateChanged(auth, async user => {

    if(!user){
        return;
    }

    const onlineUsersCount = document.getElementById("onlineUsersCount");

    /* ONLINE USERS */

    if(rtdb){

        onValue(ref(rtdb, "status"), snapshot => {

            let count = 0;

            snapshot.forEach(child => {

                const status = child.val();

                if(status && status.online === true){
                    count++;
                }
            });

            if(onlineUsersCount){
                onlineUsersCount.textContent = `${count} online`;
            }
        });
    }

    /* USER PROFILE */

    try{

        const userSnap = await getDoc(doc(db, "users", user.uid));

        if(!userSnap.exists()){
            return;
        }

        const userData = userSnap.data();

        const fullName = userData.fullName || userData.username || "User";

        const composerAvatar = document.getElementById("composerAvatar");

        if(composerAvatar && userData.profilePicture){

            composerAvatar.innerHTML = `

                <img
                    src="${escapeHTML(userData.profilePicture)}"
                    alt="Your profile"
                    style="width:100%;height:100%;object-fit:cover;border-radius:50%;"
                >

            `;
        }

        const hour = new Date().getHours();

        let greeting = "Good Evening";

        if(hour < 12){
            greeting = "Good Morning";
        }else if(hour < 17){
            greeting = "Good Afternoon";
        }

        const welcome = document.getElementById("welcomeText");

        if(welcome){
            welcome.textContent = `${greeting}, ${fullName}`;
        }

    }catch(error){
        console.error("Welcome error:", error);
    }
});


// ============================================================
// NOTIFICATION BADGE
// ============================================================

if(notificationBadge){

    notificationBadge.textContent = "0";
    notificationBadge.style.display = "inline-flex";
}

onAuthStateChanged(auth, user => {

    if(!user){

        if(notificationBadge){
            notificationBadge.textContent = "0";
        }

        return;
    }

    const notificationQuery = query(
        collection(db, "notifications"),
        where("receiverId", "==", user.uid)
    );

    onSnapshot(

        notificationQuery,

        snapshot => {

            let unread = 0;

            snapshot.forEach(notificationDoc => {

                if(notificationDoc.data().read === false){
                    unread++;
                }
            });

            if(notificationBadge){

                notificationBadge.textContent = unread > 99 ? "99+" : String(unread);
                notificationBadge.style.display = "inline-flex";
            }
        },

        error => {
            console.error("Notification error:", error);
        }
    );
});

}

// ############################################################
// FRIEND REQUEST COUNT (Friends tab badge)
// ############################################################

{

const friendRequestBadge = document.getElementById("friendRequestBadge");

function updateFriendRequestBadge(count){

    if(!friendRequestBadge){
        return;
    }

    if(count > 0){
        friendRequestBadge.textContent = count > 99 ? "99+" : count;
        friendRequestBadge.classList.add("show");
    }else{
        friendRequestBadge.textContent = "0";
        friendRequestBadge.classList.remove("show");
    }
}

auth.onAuthStateChanged(user => {

    if(!user){
        updateFriendRequestBadge(0);
        return;
    }

    const requestsQuery = query(
        collection(db, "friendRequests"),
        where("to", "==", user.uid)
    );

    onSnapshot(
        requestsQuery,
        snapshot => {

            let count = 0;

            snapshot.forEach(requestDoc => {
                if(requestDoc.data().status === "pending"){
                    count++;
                }
            });

            updateFriendRequestBadge(count);
        },
        error => {
            console.error("Friend request badge error:", error);
            updateFriendRequestBadge(0);
        }
    );
});

}

// ############################################################
// RECENTLY ACTIVE FRIEND CARDS
// ############################################################

{

const cardsContainer = document.getElementById("stories");

/* A friend counts as online if their status says so, or they were seen in the last 2 minutes */
const ONLINE_WINDOW_MS = 2 * 60 * 1000;

/* How many friend cards to show before the "More" card */
const MAX_FRIEND_CARDS = 5;

/* Default profile picture */
const DEFAULT_AVATAR =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
            <rect width="200" height="200" rx="100" fill="#151a2d"/>
            <circle cx="100" cy="78" r="38" fill="#7c35ff"/>
            <path d="M35 180 C42 130 70 112 100 112 C130 112 158 130 165 180Z" fill="#00cfff"/>
        </svg>
    `);

/* Load a profile (full name + picture) */
async function loadProfile(uid){

    try{

        const snapshot = await getDoc(doc(db, "users", uid));

        if(!snapshot.exists()){
            return { uid, name:"", profilePicture:"", verified:false };
        }

        const data = snapshot.data();

        return {
            uid,
            name: data.fullName || "",
            profilePicture: data.profilePicture || data.photoURL || "",
            verified: data.verified === true || data.isVerified === true
        };

    }catch(error){

        console.error("Could not load profile:", uid, error);

        return { uid, name:"", profilePicture:"", verified:false };
    }
}

/* Presence: last active time (for ordering + "x min ago") and online flag (for the dot) */
async function getPresence(uid){

    const result = { lastActive: 0, online: false };

    try{

        const snapshot = await get(ref(rtdb, `status/${uid}`));

        if(snapshot.exists()){

            const status = snapshot.val();

            if(status){

                if(status.lastSeen !== undefined && status.lastSeen !== null){
                    result.lastActive = Number(status.lastSeen);
                }else if(status.lastActive !== undefined && status.lastActive !== null){
                    result.lastActive = Number(status.lastActive);
                }

                const state = String(status.state || status.status || "").toLowerCase();

                result.online =
                    status.online === true ||
                    state === "online" ||
                    (result.lastActive > 0 && (Date.now() - result.lastActive) < ONLINE_WINDOW_MS);
            }
        }

    }catch(error){
        console.warn("Presence unavailable:", uid);
    }

    return result;
}

/* Accepted friends (both directions) */
async function getAcceptedFriends(uid){

    const friendIds = new Set();

    try{

        const sentSnapshot = await getDocs(query(
            collection(db, "friendRequests"),
            where("from", "==", uid),
            where("status", "==", "accepted")
        ));

        sentSnapshot.forEach(requestDoc => {
            const data = requestDoc.data();
            if(data.to){
                friendIds.add(data.to);
            }
        });

    }catch(error){
        console.warn("Sent friends query failed:", error);
    }

    try{

        const receivedSnapshot = await getDocs(query(
            collection(db, "friendRequests"),
            where("to", "==", uid),
            where("status", "==", "accepted")
        ));

        receivedSnapshot.forEach(requestDoc => {
            const data = requestDoc.data();
            if(data.from){
                friendIds.add(data.from);
            }
        });

    }catch(error){
        console.warn("Received friends query failed:", error);
    }

    return [...friendIds];
}

/* "Online now" / "12 min ago" / "3 h ago" / "2 d ago" */
function statusText(profile){

    if(profile.online){
        return "Online now";
    }

    if(!profile.lastActive){
        return "Offline";
    }

    const minutes = Math.max(1, Math.round((Date.now() - profile.lastActive) / 60000));

    if(minutes < 60){
        return minutes + " min ago";
    }

    const hours = Math.round(minutes / 60);

    if(hours < 24){
        return hours + " h ago";
    }

    return Math.round(hours / 24) + " d ago";
}

/* Avatar with a safe fallback */
function createAvatarImage(profile){

    const image = document.createElement("img");
    image.src = profile.profilePicture || DEFAULT_AVATAR;
    image.alt = profile.name || "Profile";

    image.onerror = function(){
        this.onerror = null;
        this.src = DEFAULT_AVATAR;
    };

    return image;
}

/* The current user's card: "Your story" + button */
function createOwnCard(profile){

    const card = document.createElement("div");
    card.className = "fcard fcard-me";

    const link = document.createElement("a");
    link.className = "fcard-link";
    link.href = "profile.html";

    const avatar = document.createElement("div");
    avatar.className = "fcard-avatar";
    avatar.appendChild(createAvatarImage(profile));

    const plus = document.createElement("span");
    plus.className = "fcard-plus";
    plus.textContent = "+";
    avatar.appendChild(plus);

    const name = document.createElement("span");
    name.className = "fcard-name";
    name.textContent = "Your story";

    const status = document.createElement("span");
    status.className = "fcard-status";
    status.textContent = "Add new";

    link.appendChild(avatar);
    link.appendChild(name);
    link.appendChild(status);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "fcard-add";
    button.textContent = "Add";

    button.addEventListener("click", function(){

        if(window.VitalStarStory && typeof window.VitalStarStory.open === "function"){
            window.VitalStarStory.open();
            return;
        }

        if(window.VitalStarPost && typeof window.VitalStarPost.open === "function"){
            window.VitalStarPost.open();
        }
    });

    card.appendChild(link);
    card.appendChild(button);

    return card;
}

/* One friend card */
function createFriendCard(profile){

    const card = document.createElement("div");
    card.className = "fcard" + (profile.online ? " is-online" : "");

    const link = document.createElement("a");
    link.className = "fcard-link";
    link.href = `profile.html?uid=${encodeURIComponent(profile.uid)}`;
    link.title = profile.name ? `View ${profile.name}'s profile` : "View profile";

    const avatar = document.createElement("div");
    avatar.className = "fcard-avatar";
    avatar.appendChild(createAvatarImage(profile));

    if(profile.online){
        const dot = document.createElement("span");
        dot.className = "fcard-dot";
        dot.title = "Online";
        avatar.appendChild(dot);
    }

    const name = document.createElement("span");
    name.className = "fcard-name";
    name.textContent = profile.name || "Friend";

    if(profile.vip){

        const label = document.createElement("span");
        label.textContent = name.textContent;
        name.textContent = "";
        name.classList.add("has-vip");
        name.appendChild(label);
        name.insertAdjacentHTML("beforeend", VIP_BADGE);

    }else if(profile.verified){
        const badge = document.createElement("span");
        badge.className = "verified";
        badge.textContent = " ✔";
        name.appendChild(badge);
    }

    const status = document.createElement("span");
    status.className = "fcard-status";
    status.textContent = statusText(profile);

    link.appendChild(avatar);
    link.appendChild(name);
    link.appendChild(status);

    /* Chat opens chat.html for this friend */
    const chat = document.createElement("a");
    chat.className = "fcard-chat";
    chat.href = `chat.html?uid=${encodeURIComponent(profile.uid)}`;
    chat.innerHTML = '<svg class="ic" style="width:15px;height:15px" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Chat';

    card.appendChild(link);
    card.appendChild(chat);

    return card;
}

/* "More" card → opens the full friends list */
function createMoreCard(){

    const card = document.createElement("div");
    card.className = "fcard fcard-more";

    const link = document.createElement("a");
    link.className = "fcard-link";
    link.href = "myfriends.html";
    link.setAttribute("aria-label", "More friends");

    const avatar = document.createElement("div");
    avatar.className = "fcard-avatar";
    avatar.textContent = "›";

    const name = document.createElement("span");
    name.className = "fcard-name";
    name.textContent = "More";

    const status = document.createElement("span");
    status.className = "fcard-status";
    status.textContent = "All friends";

    link.appendChild(avatar);
    link.appendChild(name);
    link.appendChild(status);

    card.appendChild(link);

    return card;
}

/* Render the cards */
async function loadFriendCards(user){

    if(!cardsContainer){
        return;
    }

    cardsContainer.innerHTML = "";

    /* Current user first */
    const currentProfile = await loadProfile(user.uid);

    cardsContainer.appendChild(createOwnCard(currentProfile));

    const friendIds = await getAcceptedFriends(user.uid);

    if(!friendIds.length){
        return;
    }

    const friends = await Promise.all(
        friendIds.map(async friendUid => {

            const profile = await loadProfile(friendUid);
            const presence = await getPresence(friendUid);
            const vip = await isVip(friendUid);

            return { ...profile, vip, lastActive: presence.lastActive, online: presence.online };
        })
    );

    /* Online friends first, then most recently active */
    friends.sort((a, b) => {

        if(a.online !== b.online){
            return a.online ? -1 : 1;
        }

        return b.lastActive - a.lastActive;
    });

    friends.slice(0, MAX_FRIEND_CARDS).forEach(friend => {
        cardsContainer.appendChild(createFriendCard(friend));
    });

    cardsContainer.appendChild(createMoreCard());
}

auth.onAuthStateChanged(async user => {

    if(!user){

        if(cardsContainer){
            cardsContainer.innerHTML = "";
        }

        return;
    }

    try{
        await loadFriendCards(user);
    }catch(error){
        console.error("Friend cards error:", error);
    }
});

}

// ############################################################
// BOTTOM CREATE (+) BUTTON
// ############################################################

{

// The plus button opens the create post page.
// Handled first, so no other script opens the old post popup.
window.addEventListener("click", event => {

    if(!event.target.closest?.("#bottomCreatePost")){
        return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();

    window.location.href = "create-post.html";

}, true);


// Remove the "What's on your mind?" box: climb from its avatar
// until we reach the card that also holds the Feeling button
const feedArea = document.getElementById("feed");
let box = document.getElementById("composerAvatar");

while(box && !box.textContent.includes("Feeling")){
    box = box.parentElement;
}

if(box && box !== document.body && !box.contains(feedArea)
    && !box.querySelector("#stories")){
    box.remove();
}

}

// ############################################################
// FOOTER YEAR + SERVICE WORKER
// ############################################################

{

const year = document.getElementById("vsYear");

if(year){
    year.textContent = String(new Date().getFullYear());
}

if("serviceWorker" in navigator){

    navigator.serviceWorker.register("./firebase-messaging-sw.js")
        .then(registration => console.log("Service Worker registered:", registration))
        .catch(error => console.error("Service Worker Error:", error));
}

}

// ############################################################
// FEED BUTTONS (Posts, Videos, Groups)
// ############################################################

{

const row = document.querySelector(".quick-row");
const postsButton = row?.querySelector('a[href="#feed"]');
const groupsButton = row?.querySelector('a[href="groups.html"]');

if(postsButton && groupsButton){

    const css = document.createElement("style");
    css.textContent = `.quick-row a[aria-current="true"]{outline:2px solid var(--vs-cyan,#19c8ff);outline-offset:1px}`;
    document.head.appendChild(css);

    // Highlight the button and tell the feed and community lists
    const select = (button, name) => {
        postsButton.removeAttribute("aria-current");
        groupsButton.removeAttribute("aria-current");
        button.setAttribute("aria-current", "true");
        window.dispatchEvent(new CustomEvent("vs:tab", { detail: name }));
    };

    postsButton.addEventListener("click", event => {
        event.preventDefault();
        select(postsButton, "Posts");
    });

    // Stay on the home page instead of opening groups.html.
    // The community lists below know this tab as "Communities".
    groupsButton.addEventListener("click", event => {
        event.preventDefault();
        select(groupsButton, "Communities");
    });

    postsButton.setAttribute("aria-current", "true");

    // Videos opens its own screen (the code for it is in home.html)
}

}

// ############################################################
// DISCOVER GROUPS
// ############################################################

{

// The lists live in their own panel, shown when "Communities" is tapped
const feed = document.getElementById("feed");
const oldSection = document.getElementById("vsGroupsSection");
if (oldSection) oldSection.style.display = "none"; // avoids showing communities twice

const panel = document.createElement("section");
panel.id = "vsCommunityPanel";
panel.hidden = true;

const stateBox = document.createElement("div");
const grid = document.createElement("div");
panel.append(stateBox, grid);

if (feed) feed.before(panel);
else document.body.appendChild(panel);

function safeText(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function showState(message, kind = "empty", retry = false) {
  if (!stateBox) return;
  stateBox.hidden = false;
  stateBox.className = `vs-state ${kind === "error" ? "vs-state-error" : "vs-state-empty"}`;
  stateBox.innerHTML = `<p>${escapeHTML(message)}</p>${retry ? '<button class="vs-state-btn" type="button" id="vsGroupsRetry">Try again</button>' : ""}`;
  if (retry) stateBox.querySelector("#vsGroupsRetry")?.addEventListener("click", loadGroups);
}
function renderSkeletons() {
  if (!grid) return;
  grid.setAttribute("aria-busy", "true");
  grid.innerHTML = Array.from({length: 4}, () =>
    '<div class="vs-g-card vs-g-skeleton"><div class="vs-sk-avatar"></div><div class="vs-sk-line"></div><div class="vs-sk-line short"></div><div class="vs-sk-btn"></div></div>'
  ).join("");
}
const LIST_SIZE = 10;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
let loadNumber = 0;

const listStyle = document.createElement("style");
listStyle.textContent = `
  #vsCommunityPanel{width:100%;max-width:900px;margin:0 auto;padding:0 12px 110px;box-sizing:border-box}
  #vsCommunityPanel[hidden]{display:none}
  #vsCommunityPanel .vs-g-card{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:8px;
    padding:14px 10px;border-radius:18px;text-align:center;
    background:var(--vs-card,#0a1634);border:1px solid var(--vs-card-border,rgba(70,120,255,.42))}
  #vsCommunityPanel .vs-g-cover{display:block;align-self:stretch;height:78px;margin:-14px -10px 0;
    background:linear-gradient(140deg,#1d3fa8,#5b34c4 55%,#9b3c9e)}
  #vsCommunityPanel .vs-g-cover img{width:100%;height:100%;object-fit:cover;display:block}
  #vsCommunityPanel .vs-g-link{display:flex;flex-direction:column;align-items:center;gap:8px;
    max-width:100%;color:var(--vs-text,#fff);text-decoration:none;font-weight:800;font-size:13px}
  #vsCommunityPanel .vs-g-avatar{width:58px;height:58px;border-radius:18px;overflow:hidden;
    display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;
    background:linear-gradient(135deg,#6a3cff,#19c8ff)}
  #vsCommunityPanel .vs-g-avatar{position:relative;margin-top:-38px;border:3px solid var(--vs-card,#0a1634)}
  #vsCommunityPanel .vs-g-avatar img{width:100%;height:100%;object-fit:cover}
  #vsCommunityPanel .vs-g-meta{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--vs-dim,#8396c4)}
  #vsCommunityPanel .vs-g-btn{width:100%;min-height:34px;border-radius:17px;background:#2563eb;color:#fff;
    font-size:12px;font-weight:800;margin-top:auto}
  .vs-g-heading{margin:14px 0 8px;font-size:15px;font-weight:850;color:var(--vs-text,#fff)}
  .vs-g-row{display:flex!important;flex-wrap:nowrap!important;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
  .vs-g-row > .vs-g-card{flex:0 0 172px!important;overflow:hidden;position:relative;scroll-snap-align:start}
  .vs-g-rank{position:absolute;top:8px;left:8px;min-width:24px;height:24px;border-radius:12px;
    display:flex;align-items:center;justify-content:center;background:#2563eb;color:#fff;
    font-size:12px;font-weight:900}
  .vs-g-note{margin:0;font-size:12px;color:var(--vs-dim,#8396c4)}
`;
document.head.appendChild(listStyle);

function createdTime(data) {
  return data.createdAt?.toMillis?.() ?? (Number(data.createdAt) || 0);
}

function buildCard({id, data}, user, rank, weekText) {
  const name = safeText(data.name, "VitalStar Group");
  const image = safeText(data.avatarURL) || safeText(data.avatarUrl);
  const count = Number(data.memberCount ?? data.membersCount ?? 0);
  const privacy = safeText(data.privacy, safeText(data.type, "public"));
  const verified = data.verified === true;
  const card = document.createElement("article");
  card.className = "vs-g-card";
  const href = `group.html?id=${encodeURIComponent(id)}`;
  const initial = escapeHTML(name.slice(0, 1).toUpperCase());
  const cover = safeText(data.coverURL) || safeText(data.coverUrl);
  card.innerHTML = `
    <span class="vs-g-cover">${cover ? `<img src="${escapeHTML(cover)}" alt="" loading="lazy">` : ""}</span>
    <span class="vs-g-rank">${rank}</span>
    <a class="vs-g-link" href="${href}">
      <span class="vs-g-avatar">${image ? `<img src="${escapeHTML(image)}" alt="" loading="lazy">` : initial}</span>
      <span class="vs-g-name">${escapeHTML(name)}${verified ? '<span class="vs-g-verified" aria-label="Verified">✓</span>' : ""}</span>
    </a>
    <div class="vs-g-meta">
      <span>👥 ${Number.isFinite(count) ? count.toLocaleString() : "0"} members</span>
      <span class="vs-g-tag">${escapeHTML(privacy.toLowerCase() === "private" ? "Private" : "Public")}</span>
    </div>
    ${weekText ? `<p class="vs-g-note">${escapeHTML(weekText)}</p>` : ""}
    <a class="vs-g-btn ${user ? "is-primary" : ""}" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${href}">${user ? "View group" : "Explore group"}</a>`;
  // A broken cover falls back to the plain gradient
  const coverImg = card.querySelector(".vs-g-cover img");
  coverImg?.addEventListener("error", () => coverImg.remove(), {once:true});
  const img = card.querySelector(".vs-g-avatar img");
  img?.addEventListener("error", () => {
    img.remove();
    const avatar = card.querySelector(".vs-g-avatar");
    if (avatar) avatar.textContent = name.slice(0, 1).toUpperCase();
  }, {once:true});
  return card;
}

function addList(title, cards, emptyText) {
  const heading = document.createElement("h3");
  heading.className = "vs-g-heading";
  heading.textContent = title;
  const row = document.createElement(cards.length ? "div" : "p");
  row.className = cards.length ? "vs-g-row" : "vs-g-note";
  if (cards.length) row.append(...cards);
  else row.textContent = emptyText;
  grid.append(heading, row);
}

// How many posts and new members a group got in the last 7 days
async function weeklyActivity(group) {
  const since = new Date(Date.now() - WEEK_MS);
  const countSince = async (name, field) => {
    try {
      const snap = await getCountFromServer(query(
        collection(db, "groups", group.id, name), where(field, ">=", since)
      ));
      return snap.data().count;
    } catch (error) {
      return 0; // for example, a private group this user cannot read
    }
  };
  const [posts, joins] = await Promise.all([
    countSince("posts", "createdAt"),
    countSince("members", "joinedAt")
  ]);
  return {...group, posts, joins, score: posts + joins};
}

async function loadGroups() {
  if (!grid) return;
  const number = ++loadNumber;
  renderSkeletons();
  stateBox && (stateBox.hidden = true);
  try {
    await auth.authStateReady();
    const user = auth.currentUser;
    const snap = await getDocs(collection(db, "groups"));
    const groups = snap.docs.map(d => ({id:d.id, data:d.data()}))
      .filter(g => g.data && g.data.isDeleted !== true && g.data.deleted !== true)
      .sort((a, b) => createdTime(b.data) - createdTime(a.data));

    const trending = (await Promise.all(groups.map(weeklyActivity)))
      .filter(g => g.score > 0)
      .sort((a, b) => b.score - a.score || createdTime(b.data) - createdTime(a.data))
      .slice(0, LIST_SIZE);

    if (number !== loadNumber) return; // a newer load has started

    grid.setAttribute("aria-busy", "false");
    grid.innerHTML = "";

    if (!groups.length) {
      showState("No groups are available yet. Create a group or browse all groups.", "empty");
      return;
    }

    addList("🆕 New communities",
      groups.slice(0, LIST_SIZE).map((g, i) => buildCard(g, user, i + 1)), "");

    addList("🔥 Trending this week",
      trending.map((g, i) => buildCard(g, user, i + 1,
        `${g.posts} new posts · ${g.joins} joined`)),
      "No community activity in the last 7 days.");
  } catch (error) {
    if (number !== loadNumber) return;
    console.error("VitalStar Discover Groups error:", error);
    grid.innerHTML = "";
    grid.setAttribute("aria-busy", "false");
    showState("Groups could not load. Check your connection or Firebase access, then try again.", "error", true);
  }
}
// Show the lists when the Groups button is tapped, hide them for Posts
function showCommunities(show) {
  panel.hidden = !show;
  if (feed) feed.style.display = show ? "none" : "";
  if (show) loadGroups();
}

window.addEventListener("vs:tab", event => showCommunities(event.detail === "Communities"));

}

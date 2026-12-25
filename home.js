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
    repost:  svg('<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13"/><path d="M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>'),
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
    margin:0 0 14px;
    padding:0;
    border-radius:20px;
    background:var(--vs-card,#0a1634);
    border:1px solid var(--vs-card-border,rgba(70,120,255,.42));
    color:var(--vs-text,#fff);
    box-shadow:var(--vs-card-glow,0 10px 30px rgba(0,0,0,.3));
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
    margin:0 10px 10px;
    overflow:hidden;border-radius:15px;
    background:var(--vs-input,#080b16);
}

.post-photo,
.post-video{
    width:100%!important;max-width:100%!important;
    max-height:620px;display:block;
    object-fit:cover;border-radius:15px!important;
}

.post-video{background:#000}

/* ---------- COUNTS ---------- */

.post-stats{
    display:flex;align-items:center;justify-content:space-between;
    padding:2px 14px 8px;
    font-size:12px;color:var(--vs-dim,#8396c4);
}

.stat-left{display:flex;align-items:center;gap:5px}
.stat-left .vs-ic{font-size:14px;color:var(--vs-pink,#ff3b6b);fill:currentColor}
.stat-right{display:flex;gap:10px}

/* ---------- ACTION PILLS ---------- */

.post-buttons{
    display:grid!important;
    grid-template-columns:repeat(4,minmax(0,1fr));
    gap:6px!important;
    width:100%;margin:0!important;
    padding:4px 10px 12px;
    border-top:0!important;
}

.post-buttons button{
    min-width:0;height:38px;
    display:flex;align-items:center;justify-content:center;gap:6px;
    padding:0 4px;
    border:1px solid var(--vs-line,rgba(90,130,255,.2));
    border-radius:19px;
    background:var(--vs-chip,#0e1e4e);
    color:var(--vs-text-soft,#dbe6ff);
    font-size:12.5px;font-weight:800;
    cursor:pointer;
    transition:background .18s,color .18s,transform .18s;
}

.post-buttons button .vs-ic{font-size:18px}

.post-buttons button:hover{background:var(--vs-chip-hover,rgba(40,80,200,.45));transform:translateY(-1px)}
.post-buttons button:active{transform:scale(.94)}

.post-buttons button:nth-child(1){color:var(--vs-pink,#ff3b6b)}
.post-buttons button:nth-child(2){color:var(--vs-cyan,#19c8ff)}
.post-buttons button:nth-child(3){color:var(--vs-green,#32df72)}
.post-buttons button:nth-child(4){color:var(--vs-purple,#4d8dff)}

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
    .post-card{border-radius:18px}
    .post-text{font-size:14px}
    .post-buttons button{font-size:12px;gap:4px}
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
        background:linear-gradient(145deg,#11172a,#0d1221);
        border:1px solid rgba(255,255,255,.07);
    }

    .vs-sk-row{display:flex;align-items:center;gap:10px;margin-bottom:14px}

    .vs-sk-circle,
    .vs-sk-bar,
    .vs-sk-block{
        background:linear-gradient(90deg,
            rgba(255,255,255,.04),
            rgba(110,150,255,.14),
            rgba(255,255,255,.04));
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

onSnapshot(

    postsQuery,

    async snapshot => {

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

                            const userSnap = await getDoc(doc(db, "users", post.uid));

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

                    return {
                        post,
                        postId: postDoc.id,
                        fullName,
                        username,
                        profilePicture,
                        verified
                    };
                })
            );

            let html = "";

            for(const item of profileResults){

                const { post, postId, fullName, profilePicture, verified } = item;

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
                const reposts = Number(post.reposts) || 0;

                html += `

<article class="post-card" data-post-id="${safeId}">

    <div class="user-info">

        <div class="avatar">${avatar}</div>

        <div class="user-details">

            <h3>
                <a href="profile.html?uid=${encodeURIComponent(safeUid)}">${safeName}</a>
                ${verified ? `<span class="verified-ic" title="Verified">${ICON.check}</span>` : ""}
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
            onclick="postOptions('${safeId}')"
        >${ICON.dots}</button>

    </div>

    ${text ? `<div class="post-text">${text}</div>` : ""}

    ${media}

    <div class="post-stats">

        <div class="stat-left">
            ${likes > 0 ? `${ICON.heart}<span>${likes}</span>` : ""}
        </div>

        <div class="stat-right">
            ${comments > 0 ? `<span>${comments} comments</span>` : ""}
            ${reposts > 0 ? `<span>${reposts} reposts</span>` : ""}
        </div>

    </div>

    <div class="post-buttons">

        <button type="button" aria-label="Like" onclick="likePost('${safeId}')">
            ${ICON.heart}<span>${likes}</span>
        </button>

        <button type="button" aria-label="Comments" onclick="openComments('${safeId}')">
            ${ICON.comment}<span>${comments}</span>
        </button>

        <button type="button" aria-label="Repost" onclick="repostPost('${safeId}')">
            ${ICON.repost}<span>${reposts}</span>
        </button>

        <button type="button" aria-label="Share" onclick="sharePost('${safeId}')">
            ${ICON.share}<span>Share</span>
        </button>

    </div>

</article>

`;
            }

            feed.innerHTML = html;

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


// ============================================================
// POST OPTIONS
// ============================================================

window.postOptions = function(postId){

    const choice = confirm(
        "Post options\n\nOK = Delete (only if it is your post)\nCancel = Close"
    );

    if(!choice){
        return;
    }

    deletePost(postId);
};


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

        if(postSnap.data().uid !== user.uid){
            alert("You can only delete your own posts.");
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
            return;
        }

        likedPosts.set(postId, result.liked);
        paintLike(postId);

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
// REPOST
// ============================================================

window.repostPost = async function(postId){

    const user = auth.currentUser;

    if(!user){
        alert("Please login first.");
        return;
    }

    try{

        const postRef = doc(db, "posts", postId);
        const repostRef = doc(db, "postReposts", `${postId}_${user.uid}`);

        const reposted = await runTransaction(db, async transaction => {

            const post = await transaction.get(postRef);

            if(!post.exists()){
                return null;
            }

            const mine = await transaction.get(repostRef);

            if(mine.exists()){
                transaction.delete(repostRef);
                transaction.update(postRef, { reposts: increment(-1) });
                return false;
            }

            transaction.set(repostRef, {
                postId,
                uid: user.uid,
                createdAt: serverTimestamp()
            });
            transaction.update(postRef, { reposts: increment(1) });
            return true;
        });

        if(reposted === null){
            alert("Post not found.");
            return;
        }

        alert(reposted ? "Post reposted" : "Repost removed");

    }catch(error){
        console.error("Repost error:", error);
    }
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
// DISCOVER GROUPS
// ############################################################

{

const grid = document.getElementById("vsGroupsGrid");
const stateBox = document.getElementById("vsGroupsState");
const section = document.getElementById("vsGroupsSection");
const DEFAULT_GROUPS_URL = "groups.html";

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
  if (retry) document.getElementById("vsGroupsRetry")?.addEventListener("click", loadGroups);
}
function groupImage(data) {
  return safeText(data.avatarURL) || safeText(data.avatarUrl) ||
    safeText(data.coverURL) || safeText(data.coverUrl) || "";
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
  #vsGroupsGrid{display:block!important}
  .vs-g-heading{margin:14px 0 8px;font-size:15px;font-weight:850;color:var(--vs-text,#fff)}
  .vs-g-row{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity}
  .vs-g-row > .vs-g-card{flex:0 0 160px;position:relative;scroll-snap-align:start}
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
  const image = groupImage(data);
  const count = Number(data.memberCount ?? data.membersCount ?? 0);
  const privacy = safeText(data.privacy, safeText(data.type, "public"));
  const verified = data.verified === true;
  const card = document.createElement("article");
  card.className = "vs-g-card";
  const href = `group.html?id=${encodeURIComponent(id)}`;
  const initial = escapeHTML(name.slice(0, 1).toUpperCase());
  card.innerHTML = `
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
  const img = card.querySelector("img");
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
if (section) {
  loadGroups();
  // Keep cards in sync with auth changes without interfering with the auth guard.
  auth.onAuthStateChanged(() => loadGroups());
}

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

    if(profile.verified){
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

            return { ...profile, lastActive: presence.lastActive, online: presence.online };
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
// FEED BUTTONS (Posts, Videos, Communities, VitalAds)
// ############################################################

{

const icons = {
    Posts: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    Videos: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>',
    Communities: '<circle cx="12" cy="8" r="3"/><path d="M6.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="4.8" cy="10.5" r="2"/><circle cx="19.2" cy="10.5" r="2"/>',
    VitalAds: '<path d="M4 10v4h3l9 5V5l-9 5z"/><path d="M19 9a4 4 0 0 1 0 6M7 14l1.5 6H11l-1-5"/>'
};

const colors = {
    Posts: "#4d8dff",
    Videos: "#ff4d7d",
    Communities: "#32df72",
    VitalAds: "#ffc24b"
};

// Find the row by its labels, so the buttons keep their current actions
const labelled = (root, label) =>
    [...root.querySelectorAll("button, a, [role='tab'], [onclick]")]
        .find(element => element.textContent.trim() === label);

const last = labelled(document, "VitalAds");

let row = last?.parentElement;

while(row && row !== document.body && !labelled(row, "Posts")){
    row = row.parentElement;
}

if(row && row !== document.body){

    const css = document.createElement("style");

    css.textContent = `
        .vs-tabs{
            display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;
            gap:8px!important;overflow:visible!important;
        }
        .vs-tab{
            position:relative!important;box-sizing:border-box!important;
            display:flex!important;flex-direction:column!important;
            align-items:center!important;justify-content:center!important;gap:6px!important;
            width:100%!important;min-width:0!important;height:72px!important;
            margin:0!important;padding:8px 2px!important;
            border:1px solid rgba(90,130,255,.3)!important;border-radius:18px!important;
            background:linear-gradient(160deg,#112259,#091334)!important;
            color:#dbe6ff!important;font-size:11.5px!important;font-weight:800!important;
            text-decoration:none!important;cursor:pointer;
            transition:transform .15s,box-shadow .2s,border-color .2s;
        }
        .vs-tab svg{
            width:30px;height:30px;padding:5px;box-sizing:border-box;border-radius:10px;
            fill:none;stroke:var(--tab);stroke-width:2;
            stroke-linecap:round;stroke-linejoin:round;
            background:color-mix(in srgb,var(--tab) 18%,transparent);
        }
        .vs-tab:active{transform:scale(.94)}
        .vs-tab.is-active{
            border-color:var(--tab)!important;color:#fff!important;
            box-shadow:0 0 16px color-mix(in srgb,var(--tab) 45%,transparent)!important;
            background:linear-gradient(160deg,color-mix(in srgb,var(--tab) 32%,#0b1640),#0a1438)!important;
        }
        .vs-tab.is-active svg{background:var(--tab);stroke:#fff}
        .vs-tab.is-active::after{
            content:"";position:absolute;bottom:4px;width:20px;height:3px;
            border-radius:3px;background:var(--tab);
        }
    `;

    document.head.appendChild(css);

    row.classList.add("vs-tabs");

    const tabs = Object.keys(icons)
        .map(label => ({ label, element: labelled(row, label) }))
        .filter(tab => tab.element);

    const select = chosen => tabs.forEach(tab => {
        tab.element.classList.toggle("is-active", tab.element === chosen);
    });

    tabs.forEach(({ label, element }) => {
        element.classList.add("vs-tab");
        element.style.setProperty("--tab", colors[label]);
        element.insertAdjacentHTML(
            "afterbegin",
            `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[label]}</svg>`
        );
        element.addEventListener("click", () => select(element));
    });

    select(tabs[0]?.element);
}

}

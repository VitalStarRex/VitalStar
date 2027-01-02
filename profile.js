// ============================================================
// VITALSTAR — PROFILE PAGE
// Theme-aware + Friends + Privacy + About tab
// VITALSTAR Loading Indicator + View More Posts
// Footer + Button Control
// Firebase v10.12.2
// ============================================================

import { auth, db, rtdb } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs,
    addDoc, updateDoc, runTransaction, increment, serverTimestamp, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
    ref, onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


let profileAuthor = {};

const VITALSTAR_OWNER_UID = "FvbfTXi65VgpuPtBxr8kGzBRLRr1";

const $ = id => document.getElementById(id);


// ============================================================
// ELEMENTS
// ============================================================

const loader = $("loader");
const profileName = $("fullName");
const username = $("username");
const profileImage = $("profilePicture");
const coverImage = $("coverPhoto");
const bio = $("bio");
const country = $("country");
const dob = $("dob");
const gender = $("gender");
const rank = $("rank");
const lastSeen = $("lastSeen");
const followersCount = $("followers");
const followingCount = $("following");
const postsCount = $("posts");
const gallery = $("gallery");
const editButton = $("editProfileBtn");
const followButton = $("followBtn");
const messageButton = $("messageBtn");

// Fallback pictures: the built-in ones already written in profile.html
const DEFAULT_AVATAR = profileImage?.getAttribute("src") || "";
const DEFAULT_COVER = coverImage?.getAttribute("src") || "";


// ============================================================
// POST CARD (same look and actions as the home feed)
// ============================================================

const feed = document.getElementById("gallery");

function escapePost(value = "") {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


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


const style = document.createElement("style");

style.textContent = `

.vs-ic{
    width:1em;height:1em;
    fill:none;stroke:currentColor;
    stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;
    flex:0 0 auto;
}

#gallery{
    width:100%;max-width:900px;
    margin:0 auto;padding:0 0 12px;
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
    #gallery{padding:0 0 12px}
    .post-text{font-size:14px}
}

/* Flat, full-width posts, even if the page styles say otherwise */
#gallery .post-card{
    border-radius:0!important;
    border-width:0 0 1px!important;
    box-shadow:none!important;
}

@media(max-width:600px){
    #gallery .post-card{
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

    return escapePost(text).replace(
        /(^|\s)(#[a-zA-Z0-9_]+)/g,
        '$1<span class="hashtag">$2</span>'
    );
}


// ============================================================
// AVATAR
// ============================================================

function createAvatar(profilePicture, fullName){

    const safeName = escapePost(fullName);

    const firstLetter = escapePost((fullName || "V").charAt(0).toUpperCase());

    if(profilePicture){

        return `

            <img
                src="${escapePost(profilePicture)}"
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
                    src="${escapePost(post.image)}"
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

                    <source src="${escapePost(post.video)}" type="video/mp4">

                    Your browser does not support video.

                </video>

            </div>

        `;
    }

    return html;
}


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
        feed?.querySelector(`[data-post-id="${CSS.escape(postId)}"]`)?.remove();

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
            uid: postData.uid,
            fromUid: user.uid,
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

function createPostCard(postId, post, author) {
    const fullName = author.fullName || author.username || post.fullName || "VitalStar User";
    const verified = author.verified === true || author.isVerified === true;
    const safeName = escapePost(fullName), safeUid = escapePost(post.uid || ""), safeId = escapePost(postId);
    const text = post.text || post.content ? formatPostText(post.text || post.content) : "";
    const date = formatPostDate(post.createdAt);
    const privacy = getPrivacy(post);
    const avatar = createAvatar(author.hidePhoto ? "" : author.profilePicture || post.profilePicture || "", fullName);
    const media = createMedia(post);
    const likes = Number(post.likes) || 0, comments = Number(post.comments) || 0;
    const holder = document.createElement("template");
    holder.innerHTML = `

<article class="post-card" data-post-id="${safeId}" data-uid="${safeUid}">

    <div class="user-info">

        <div class="avatar">${avatar}</div>

        <div class="user-details">

            <h3>
                <a href="profile.html?uid=${encodeURIComponent(safeUid)}">${safeName}</a>
                ${verified ? `<span class="verified-ic" title="Verified">${ICON.check}</span>` : ""}
            </h3>

            <div class="post-meta">
                <span>${escapePost(date)}</span>
                <span class="post-privacy" title="${escapePost(privacy.label)}">
                    ${privacy.icon}${escapePost(privacy.label)}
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

`.trim();
    return holder.content.firstElementChild;
}


// ============================================================
// PROFILE UID + STATE
// ============================================================

const params = new URLSearchParams(window.location.search);

let profileUid = params.get("uid") || params.get("id");

let currentUser = null;
let isFriend = false;
let requestSent = false;
let requestReceived = false;
let allProfilePosts = [];
let postsLoading = false;


// ============================================================
// FOOTER + BUTTON  (styles live in profile.html)
// ============================================================

function getFooterCreatePostButton() {

    return document.querySelector(".bottom-nav .create-btn");
}

function lockFooterPlus() {

    const plus = getFooterCreatePostButton();

    if (!plus)
        return;

    plus.classList.add("vitalstar-plus-locked");
    plus.classList.remove("vitalstar-plus-unlocked");
    plus.setAttribute("aria-disabled", "true");
}

function unlockFooterPlus() {

    const plus = getFooterCreatePostButton();

    if (!plus)
        return;

    plus.classList.remove("vitalstar-plus-locked");
    plus.classList.add("vitalstar-plus-unlocked");
    plus.removeAttribute("aria-disabled");
}

function setupFooterPlus() {

    lockFooterPlus();

    const plus = getFooterCreatePostButton();

    if (!plus || plus.dataset.vitalstarCreatePostBound === "true")
        return;

    plus.dataset.vitalstarCreatePostBound = "true";

    // Opens the post creator; blocked while the profile loads
    plus.setAttribute("href", "create-post.html");

    plus.addEventListener("click", event => {

        if (plus.classList.contains("vitalstar-plus-locked"))
            event.preventDefault();
    });
}

setupFooterPlus();


// ============================================================
// LOADING INDICATOR
// ============================================================

function createVitalStarIndicator(text = "Loading...") {

    const wrapper = document.createElement("div");

    wrapper.className = "vs-mini-loader";
    wrapper.setAttribute("role", "status");

    wrapper.innerHTML = `
        <div class="vs-mini-pill">
            <div class="vs-mini-ring"><span>VS</span></div>
            <span class="vs-mini-text">${escapeHTML(text)}<i>.</i><i>.</i><i>.</i></span>
        </div>
    `;

    return wrapper;
}

function showLoadingIndicator(text = "Loading profile...") {

    const slot = $("profileLoading");

    if (!slot)
        return;

    slot.innerHTML = "";
    slot.appendChild(createVitalStarIndicator(text));
}

function removeLoadingIndicator() {

    const slot = $("profileLoading");

    if (slot)
        slot.innerHTML = "";
}

function showPostsLoadingIndicator() {

    if (!gallery)
        return;

    $("postsLoadingIndicator")?.remove();

    const indicator = document.createElement("div");

    indicator.id = "postsLoadingIndicator";
    indicator.style.cssText = "width:100%;padding:25px 20px 35px;text-align:center;";

    indicator.appendChild(createVitalStarIndicator("Loading posts..."));

    gallery.appendChild(indicator);
}

function hideLoader() {

    removeLoadingIndicator();

    if (!loader)
        return;

    loader.style.opacity = "0";
    loader.style.pointerEvents = "none";

    setTimeout(() => {
        loader.style.display = "none";
    }, 180);
}


// ============================================================
// FRIEND BUTTON  (look is controlled by classes in profile.html)
// ============================================================

const FRIEND_STATES = ["add", "remove", "pending", "accept"];

function setFriendState(button, state, label) {

    FRIEND_STATES.forEach(name =>
        button.classList.toggle("friend-" + name, name === state)
    );

    button.innerHTML = label;
}

function createFriendButton() {

    let button = $("friendBtn");

    if (!button) {

        button = document.createElement("button");

        button.id = "friendBtn";
        button.type = "button";
        button.className = "friend-add";
        button.innerHTML = "Add Friend";

        // Sits beside Follow and Message, also on private profiles
        button.style.display = "none";
        document.querySelector(".buttons")?.insertBefore(button, messageButton);
    }

    return button;
}


// ============================================================
// SHOW / HIDE PROFILE PARTS
// ============================================================

const PROFILE_PARTS = [
    profileName, username, bio, country, dob,
    gender, rank, lastSeen, profileImage, coverImage
];

function showProfileElements() {

    PROFILE_PARTS.forEach(el => {
        if (el)
            el.style.display = "";
    });

    const tabs = document.querySelector(".tabs");

    if (tabs)
        tabs.style.display = "";

    // Undo the hiding done for a private profile
    const open = tabs?.querySelector('[aria-selected="true"]')?.dataset.tab;
    const about = $("tab-about");

    if (about)
        about.style.display = open === "about" ? "flex" : "none";
}

function showPrivateProfileMessage() {

    PROFILE_PARTS.forEach(el => {
        if (el)
            el.style.display = "none";
    });

    [editButton, followButton, messageButton].forEach(el => {
        if (el)
            el.style.display = "none";
    });

    // Hide tabs + About so nothing leaks on a private profile
    const tabs = document.querySelector(".tabs");

    if (tabs)
        tabs.style.display = "none";

    ["tab-about", "tab-other"].forEach(id => {
        const el = $(id);
        if (el)
            el.style.display = "none";
    });

    const posts = $("tab-posts");

    if (posts)
        posts.style.display = "";

    if (gallery) {

        gallery.innerHTML = `
            <div class="vs-private">
                <div class="lock"><svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
                <h2>Private Profile</h2>
                <p>This profile is visible only to friends.</p>
                <p class="small">Send a friend request to connect.</p>
            </div>
        `;
    }
}


// ============================================================
// ADMIN CHECK
// ============================================================

// PRIVILEGE LOGIC: admins can open any profile, even private or
// friends-only ones (see canViewProfile).
// Uses the same "admins" and "Owner" collections as the Admin Panel.
// Never trust role/isAdmin on the user's own record: users can edit it.
const adminCache = {};

async function isUserAdmin(uid) {

    if (!uid)
        return false;

    if (uid === VITALSTAR_OWNER_UID)
        return true;

    if (uid in adminCache)
        return adminCache[uid];

    // allSettled: one blocked read does not cancel the other
    const checks = await Promise.allSettled([
        getDoc(doc(db, "admins", uid)),
        getDoc(doc(db, "Owner", uid))
    ]);

    checks
        .filter(check => check.status === "rejected")
        .forEach(check => console.warn("Admin check blocked:", check.reason));

    adminCache[uid] = checks.some(
        check => check.status === "fulfilled" && check.value.exists()
    );

    return adminCache[uid];
}

async function checkViewerIsAdmin(viewerUid) {

    return isUserAdmin(viewerUid);
}


// ============================================================
// RANKS + VIP
// ============================================================

// Icon and name for each rank badge (colors are in profile.html)
const RANK_BADGES = {
    owner:   ["Owner",        "M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-2 11H5z"],
    legend:  ["VS Legend",    "M12 3c1 4 6 5.5 6 11a6 6 0 0 1-12 0c0-3 1.5-4.500 3-6 0 2 1 3 2 3 0-3 0-5.500 1-8z"],
    diamond: ["Diamond Star", "M6 4h12l3 5-9 11L3 9zM3 9h18"],
    gold:    ["Golden Star",  "M12 3l2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.900z"],
    silver:  ["Silver Star",  "M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"],
    bronze:  ["Bronze Star",  "M12 3l2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.900z"],
    newbie:  ["Newbie Star",  "M12 21v-9M12 12C12 8 9 6 4 6c0 4 3 6 8 6zM12 12c0-5 3-8 8-8 0 5-3 8-8 8z"]
};

function showRankBadge(element, key) {

    const [name, path] = RANK_BADGES[key];

    element.dataset.rank = key;
    element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`;
}

// Active days needed for each star, highest first (see activity.js)
const STAR_RANKS = [
    [365, "legend"],
    [180, "diamond"],
    [90, "gold"],
    [30, "silver"],
    [7, "bronze"]
];

// Bronze badge colour
document.head.insertAdjacentHTML("beforeend",
    `<style>.details p[data-rank="bronze"]{--c:#b45309;border-radius:999px}</style>`);

// Points left after missed days. Same sum as in activity.js, so keep both matching.
function activeDays(data) {
    const days = Number(data?.days) || 0;
    const last = data?.claimedAt?.toMillis?.();
    if (!last) return days;
    const dayNumber = ms => Math.floor(ms / 86400000);
    const missed = Math.max(0, dayNumber(Date.now()) - dayNumber(last) - 1);
    return Math.max(0, days - Math.floor(missed / 2));
}

async function starRank(uid) {

    let days = 0;

    try {
        days = activeDays((await getDoc(doc(db, "activity", uid))).data());
    } catch (error) {
        console.warn("Activity check failed:", error);
    }

    const found = STAR_RANKS.find(([needed]) => days >= needed);

    return found ? found[1] : "newbie";
}

// Shown below the rank once all three verification steps are done.
// The word is drawn by CSS, so the Nick Name row doesn't pick it up.
const VERIFIED_BADGE = `<span class="vs-verified" role="img" aria-label="Verified User" title="Verified User"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5.500-3.500 9.200-8 11-4.500-1.800-8-5.500-8-11V5z" fill="#16a34a"/><path d="M8 12l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.6"/></svg></span>`;

document.head.insertAdjacentHTML("beforeend", `<style>.vs-verified{display:inline-flex;align-items:center;gap:5px;padding-right:8px;font-size:13px;font-weight:300;color:var(--vs-green)}.vs-verified svg{width:16px;height:16px}.vs-verified::after{content:"Verified User"}</style>`);

// Blue VIP badge, the same as on Home and Comments
const VIP_BADGE = `<span class="vip" role="img" aria-label="VIP" title="VIP">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path class="seal" d="M12.00 0.35L12.38 0.38L12.76 0.47L13.12 0.62L13.47 0.83L13.80 1.10L14.09 1.51L14.35 1.92L14.62 2.21L14.89 2.46L15.17 2.68L15.44 2.85L15.73 2.99L16.03 3.10L16.36 3.17L16.70 3.21L17.07 3.22L17.47 3.21L17.94 3.10L18.43 3.02L18.86 3.06L19.25 3.16L19.62 3.31L19.95 3.51L20.24 3.76L20.49 4.05L20.69 4.38L20.84 4.75L20.94 5.14L20.98 5.57L20.90 6.06L20.79 6.53L20.78 6.93L20.79 7.30L20.83 7.64L20.90 7.97L21.01 8.27L21.15 8.56L21.32 8.83L21.54 9.11L21.79 9.38L22.08 9.65L22.49 9.91L22.90 10.20L23.17 10.53L23.38 10.88L23.53 11.24L23.62 11.62L23.65 12.00L23.62 12.38L23.53 12.76L23.38 13.12L23.17 13.47L22.90 13.80L22.49 14.09L22.08 14.35L21.79 14.62L21.54 14.89L21.32 15.17L21.15 15.44L21.01 15.73L20.90 16.03L20.83 16.36L20.79 16.70L20.78 17.07L20.79 17.47L20.90 17.94L20.98 18.43L20.94 18.86L20.84 19.25L20.69 19.62L20.49 19.95L20.24 20.24L19.95 20.49L19.62 20.69L19.25 20.84L18.86 20.94L18.43 20.98L17.94 20.90L17.47 20.79L17.07 20.78L16.70 20.79L16.36 20.83L16.03 20.90L15.73 21.01L15.44 21.15L15.17 21.32L14.89 21.54L14.62 21.79L14.35 22.08L14.09 22.49L13.80 22.90L13.47 23.17L13.12 23.38L12.76 23.53L12.38 23.62L12.00 23.65L11.62 23.62L11.24 23.53L10.88 23.38L10.53 23.17L10.20 22.90L9.91 22.49L9.65 22.08L9.38 21.79L9.11 21.54L8.83 21.32L8.56 21.15L8.27 21.01L7.97 20.90L7.64 20.83L7.30 20.79L6.93 20.78L6.53 20.79L6.06 20.90L5.57 20.98L5.14 20.94L4.75 20.84L4.38 20.69L4.05 20.49L3.76 20.24L3.51 19.95L3.31 19.62L3.16 19.25L3.06 18.86L3.02 18.43L3.10 17.94L3.21 17.47L3.22 17.07L3.21 16.70L3.17 16.36L3.10 16.03L2.99 15.73L2.85 15.44L2.68 15.17L2.46 14.89L2.21 14.62L1.92 14.35L1.51 14.09L1.10 13.80L0.83 13.47L0.62 13.12L0.47 12.76L0.38 12.38L0.35 12.00L0.38 11.62L0.47 11.24L0.62 10.88L0.83 10.53L1.10 10.20L1.51 9.91L1.92 9.65L2.21 9.38L2.46 9.11L2.68 8.83L2.85 8.56L2.99 8.27L3.10 7.97L3.17 7.64L3.21 7.30L3.22 6.93L3.21 6.53L3.10 6.06L3.02 5.57L3.06 5.14L3.16 4.75L3.31 4.38L3.51 4.05L3.76 3.76L4.05 3.51L4.38 3.31L4.75 3.16L5.14 3.06L5.57 3.02L6.06 3.10L6.53 3.21L6.93 3.22L7.30 3.21L7.64 3.17L7.97 3.10L8.27 2.99L8.56 2.85L8.83 2.68L9.11 2.46L9.38 2.21L9.65 1.92L9.91 1.51L10.20 1.10L10.53 0.83L10.88 0.62L11.24 0.47L11.62 0.38Z"/><path class="tick" d="M7.4 12.3l3.1 3.1 6.1-6.3"/></svg></span>`;

document.body.insertAdjacentHTML("afterbegin", `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <linearGradient id="vipBlue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#3fb0ff"/>
            <stop offset="1" stop-color="#0866ff"/>
        </linearGradient>
    </svg>`);

document.head.insertAdjacentHTML("beforeend", `<style>
    .vip{display:inline-block;vertical-align:-3px;margin-left:6px;line-height:0}
    .vip svg{width:22px;height:22px;filter:drop-shadow(0 0 4px rgba(8,102,255,.65))}
    .vip .seal{fill:url(#vipBlue)}
    .vip .tick{fill:none;stroke:#fff;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round}
</style>`);

// The owner is VIP by default. Others need a document in "vips",
// which only the owner is allowed to create (see Firestore rules).
async function showVipBadge(uid) {

    // The old badge in profile.html stays hidden
    const oldBadge = $("vipBadge");

    if (oldBadge)
        oldBadge.hidden = true;

    let vip = uid === VITALSTAR_OWNER_UID;

    if (!vip) {

        try {
            vip = (await getDoc(doc(db, "vips", uid))).exists();
        } catch (error) {
            console.warn("VIP check failed:", error);
        }
    }

    // Sits right after the name
    profileName?.querySelector(".vip")?.remove();

    if (vip)
        profileName?.insertAdjacentHTML("beforeend", VIP_BADGE);
}


// ============================================================
// FRIENDS
// ============================================================

function friendKey(uid1, uid2) {

    return [uid1, uid2].sort().join("_");
}

function hasBoth(data, a, b) {

    return (
        Array.isArray(data.users) &&
        data.users.includes(a) &&
        data.users.includes(b)
    );
}

async function checkIfFriends(viewerUid, targetUid) {

    if (!viewerUid || !targetUid)
        return false;

    if (viewerUid === targetUid)
        return true;

    try {

        const snap = await getDoc(
            doc(db, "friends", friendKey(viewerUid, targetUid))
        );

        if (snap.exists() && hasBoth(snap.data(), viewerUid, targetUid))
            return true;

        const result = await getDocs(
            query(
                collection(db, "friends"),
                where("users", "array-contains", viewerUid)
            )
        );

        return result.docs.some(d =>
            hasBoth(d.data(), viewerUid, targetUid)
        );

    } catch (error) {

        console.error("Friend check failed:", error);

        return false;
    }
}

async function findPendingRequest(fromUid, toUid) {

    const snapshot = await getDocs(
        query(
            collection(db, "friendRequests"),
            where("from", "==", fromUid)
        )
    );

    return (
        snapshot.docs.find(d => {
            const data = d.data();
            return data.to === toUid && data.status === "pending";
        }) || null
    );
}

async function checkFriendRequestStatus(viewerUid, targetUid) {

    requestSent = false;
    requestReceived = false;

    try {

        requestSent =
            !!(await findPendingRequest(viewerUid, targetUid));

        requestReceived =
            !!(await findPendingRequest(targetUid, viewerUid));

    } catch (error) {

        console.error("Friend request check failed:", error);
    }
}

async function createFriendNotification(targetUid, type, extra = {}) {

    if (!currentUser)
        return;

    try {

        const id = `${type}_${currentUser.uid}_${targetUid}_${Date.now()}`;

        const me = (await getDoc(doc(db, "users", currentUser.uid))).data() || {};
        const name = me.fullName || me.username || "VitalStar User";
        const text = type === "friend_accepted"
            ? "accepted your friend request"
            : "sent you a friend request";

        await setDoc(doc(db, "notifications", id), {
            uid: targetUid,
            fromUid: currentUser.uid,
            receiverId: targetUid,
            senderId: currentUser.uid,
            senderName: name,
            senderPhoto: me.profilePicture || "",
            senderPhotoURL: me.profilePicture || "",
            text,
            message: `${name} ${text}`,
            type,
            read: false,
            createdAt: serverTimestamp(),
            ...extra
        });

    } catch (error) {

        console.error("Notification error:", error);
    }
}

async function updateFriendButton() {

    const button = createFriendButton();

    if (
        !currentUser ||
        !profileUid ||
        currentUser.uid === profileUid
    ) {
        button.style.display = "none";
        return;
    }

    isFriend = await checkIfFriends(currentUser.uid, profileUid);

    if (!isFriend)
        await checkFriendRequestStatus(currentUser.uid, profileUid);

    if (isFriend)
        setFriendState(button, "remove", "Remove Friend");
    else if (requestSent)
        setFriendState(button, "pending", "Cancel Request");
    else if (requestReceived)
        setFriendState(button, "accept", "Accept Friend");
    else
        setFriendState(button, "add", "Add Friend");

    // Show the button only now that we know. Friends never see it.
    button.disabled = false;
    button.style.display = isFriend ? "none" : "";
}

// True while a request is being sent, so extra taps are ignored
let sendingRequest = false;

async function sendFriendRequest() {

    if (sendingRequest || !currentUser || !profileUid || currentUser.uid === profileUid)
        return;

    sendingRequest = true;

    const button = createFriendButton();

    button.disabled = true;
    button.innerHTML = "Sending...";

    try {

        // Already friends, or a request is waiting in either direction
        if (
            await checkIfFriends(currentUser.uid, profileUid) ||
            await findPendingRequest(currentUser.uid, profileUid) ||
            await findPendingRequest(profileUid, currentUser.uid)
        ) {

            await updateFriendButton();

            return;
        }

        // One fixed ID per sender and receiver, so there can't be two copies
        const requestRef =
            doc(db, "friendRequests", `${currentUser.uid}_${profileUid}`);

        await setDoc(requestRef, {
            from: currentUser.uid,
            to: profileUid,
            status: "pending",
            createdAt: Date.now()
        });

        await createFriendNotification(profileUid, "friend_request", {
            requestId: requestRef.id
        });

        requestSent = true;

        await updateFriendButton();

    } catch (error) {

        console.error("Send friend request error:", error);

        alert("Unable to send friend request.");

        await updateFriendButton();

    } finally {

        sendingRequest = false;
    }
}

async function cancelFriendRequest() {

    if (!currentUser || !profileUid)
        return;

    const button = createFriendButton();

    button.disabled = true;
    button.innerHTML = "Cancelling...";

    try {

        const requestDoc =
            await findPendingRequest(currentUser.uid, profileUid);

        if (requestDoc)
            await deleteDoc(requestDoc.ref);

        requestSent = false;

        await updateFriendButton();

    } catch (error) {

        console.error("Cancel friend request error:", error);

        alert("Unable to cancel friend request.");

        await updateFriendButton();
    }
}

async function acceptFriendRequest() {

    if (!currentUser || !profileUid)
        return;

    try {

        const requestDoc =
            await findPendingRequest(profileUid, currentUser.uid);

        if (!requestDoc) {

            await updateFriendButton();

            return;
        }

        const friendshipId = friendKey(currentUser.uid, profileUid);

        await setDoc(doc(db, "friends", friendshipId), {
            users: [currentUser.uid, profileUid],
            key: friendshipId,
            createdAt: Date.now()
        });

        await setDoc(
            requestDoc.ref,
            { status: "accepted", acceptedAt: Date.now() },
            { merge: true }
        );

        await createFriendNotification(profileUid, "friend_accepted", {
            friendId: currentUser.uid
        });

        isFriend = true;
        requestReceived = false;

        await updateFriendButton();

        await loadProfile();

    } catch (error) {

        console.error("Accept friend request error:", error);

        alert("Unable to accept friend request.");
    }
}

async function removeFriend() {

    if (!currentUser || !profileUid || currentUser.uid === profileUid)
        return;

    if (!confirm("Remove this person from your friends?"))
        return;

    const button = createFriendButton();

    button.disabled = true;
    button.innerHTML = "Removing...";

    try {

        let removed = false;

        const friendshipRef =
            doc(db, "friends", friendKey(currentUser.uid, profileUid));

        const friendshipSnap = await getDoc(friendshipRef);

        if (
            friendshipSnap.exists() &&
            hasBoth(friendshipSnap.data(), currentUser.uid, profileUid)
        ) {

            await deleteDoc(friendshipRef);

            removed = true;
        }

        if (!removed) {

            const result = await getDocs(
                query(
                    collection(db, "friends"),
                    where("users", "array-contains", currentUser.uid)
                )
            );

            for (const friendDoc of result.docs) {

                if (hasBoth(friendDoc.data(), currentUser.uid, profileUid)) {

                    await deleteDoc(friendDoc.ref);

                    removed = true;

                    break;
                }
            }
        }

        isFriend = false;
        requestSent = false;
        requestReceived = false;

        await updateFriendButton();

        if (!removed)
            alert("The friendship could not be found.");
        else
            await loadProfile();

    } catch (error) {

        console.error("Remove friend error:", error);

        alert("Unable to remove friend. Check your Firestore permissions.");

        await updateFriendButton();
    }
}

document.addEventListener("click", async event => {

    const button = event.target.closest("#friendBtn");

    if (!button || button.disabled)
        return;

    if (!currentUser || currentUser.uid === profileUid)
        return;

    if (isFriend)
        return removeFriend();

    if (requestReceived)
        return acceptFriendRequest();

    if (requestSent)
        return cancelFriendRequest();

    await sendFriendRequest();
});


// ============================================================
// PRIVACY
// ============================================================

async function canViewProfile(viewerUid, targetUid, profileData) {

    if (viewerUid === targetUid)
        return true;

    if (await checkViewerIsAdmin(viewerUid))
        return true;

    let privacy = profileData?.profilePrivacy;

    if (
        privacy === undefined ||
        privacy === null ||
        String(privacy).trim() === ""
    ) {
        privacy = "public";
    }

    privacy = String(privacy).trim().toLowerCase();

    if (privacy === "friends")
        return await checkIfFriends(viewerUid, targetUid);

    if (privacy === "private")
        return false;

    return true;
}


// ============================================================
// COUNTS
// ============================================================

function getStoredCount(data, names) {

    for (const name of names) {

        const value = data[name];

        if (typeof value === "number")
            return value;

        if (typeof value === "string" && value.trim() !== "") {

            const number = Number(value);

            if (Number.isFinite(number))
                return number;
        }

        if (Array.isArray(value))
            return value.length;
    }

    return null;
}

async function loadCount(element, uid, subCollection, data, names) {

    if (!element)
        return;

    const stored = getStoredCount(data, names);

    if (stored !== null && stored >= 0) {

        element.textContent = stored;

        return;
    }

    try {

        const snapshot = await getDocs(
            collection(db, "users", uid, subCollection)
        );

        element.textContent = snapshot.size;

    } catch (error) {

        console.error(`${subCollection} count error:`, error);

        element.textContent = "0";
    }
}


// ============================================================
// ABOUT TAB
// ============================================================

function pick(data, names) {

    for (const name of names) {

        const value = data[name];

        if (Array.isArray(value) && value.length)
            return value.join(", ");

        if (typeof value === "number")
            return String(value);

        if (typeof value === "string" && value.trim() !== "")
            return value.trim();
    }

    return "";
}

function toMillis(value) {

    if (!value)
        return 0;

    if (typeof value === "object" && typeof value.toMillis === "function")
        return value.toMillis();

    if (typeof value === "number")
        return value;

    const parsed = Date.parse(value);

    return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(value) {

    const time = toMillis(value);

    return time
        ? new Date(time).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric"
        })
        : "";
}

function countOf(data, listName, countName) {

    if (Array.isArray(data[listName]))
        return String(data[listName].length);

    if (typeof data[countName] === "number")
        return String(data[countName]);

    return "";
}

function zodiac(birthday) {

    const time = Date.parse(birthday);

    if (Number.isNaN(time))
        return "";

    const date = new Date(time);
    const m = date.getMonth() + 1;
    const d = date.getDate();

    const signs = [
        [1, 20, "Capricorn"], [2, 19, "Aquarius"], [3, 21, "Pisces"],
        [4, 20, "Aries"], [5, 21, "Taurus"], [6, 21, "Gemini"],
        [7, 23, "Cancer"], [8, 23, "Leo"], [9, 23, "Virgo"],
        [10, 23, "Libra"], [11, 22, "Scorpio"], [12, 22, "Sagittarius"]
    ];

    for (const [month, day, name] of signs)
        if (m < month || (m === month && d < day))
            return name;

    return "Capricorn";
}

function interestList(data) {

    const value = data.interests || data.hobbies;

    if (Array.isArray(value))
        return value.filter(Boolean);

    if (typeof value === "string")
        return value.split(",").map(x => x.trim()).filter(Boolean);

    return [];
}

function fillAbout(data, viewingOwn) {

    if (typeof window.vsFillAbout !== "function")
        return;

    const birthday = pick(data, ["dob", "dateOfBirth"]);

    const coinsRaw = data.coins ?? data.coinBalance ?? data.balance;

    window.vsFillAbout({

        city: pick(data, ["city", "currentCity", "location"]),
        hometown: pick(data, ["hometown", "homeTown", "from"]),
        languages: pick(data, ["languages", "language"]),
        relationship: pick(data, ["relationship", "relationshipStatus"]),
        zodiac: pick(data, ["zodiac", "zodiacSign"]) || zodiac(birthday),

        interests: interestList(data),
        favMusic: pick(data, ["favoriteMusic", "favMusic", "music"]),
        favMovies: pick(data, ["favoriteMovies", "favMovies", "movies"]),
        favSports: pick(data, ["favoriteSports", "favSports", "sports"]),
        favGames: pick(data, ["favoriteGames", "favGames", "games"]),

        website: pick(data, ["website", "site"]),
        facebook: pick(data, ["facebook"]),
        instagram: pick(data, ["instagram"]),
        youtube: pick(data, ["youtube"]),
        tiktok: pick(data, ["tiktok"]),
        twitter: pick(data, ["twitter", "x"]),

        // Email only on your own profile, or if the user chose to show it
        email: (viewingOwn || data.showEmail === true)
            ? pick(data, ["email"])
            : "",
        coins: typeof coinsRaw === "number"
            ? coinsRaw.toLocaleString()
            : pick(data, ["coins"]),
        level: pick(data, ["level"]),
        verified:
            data.adminVerified === true
                ? "Verified"
                : "Not verified yet",
        plus:
            data.vitalstarPlus === true || data.isPlus === true || data.plus === true
                ? "Active"
                : "Not a Plus member yet",
        communities: countOf(data, "communities", "communitiesCount"),
        badges: pick(data, ["badges"]) || countOf(data, "", "badgesCount")
    });
}


// ============================================================
// LOCKS: shown where a friends-only detail is hidden
// ============================================================

const LOCK_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;vertical-align:-2px;margin-right:5px"><path d="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4"/></svg>`;

const LOCKED_ROWS = {
    aboutPrivacy: ["city", "hometown", "languages", "relationship",
        "favMusic", "favMovies", "favSports", "favGames",
        "website", "facebook", "instagram", "youtube", "tiktok", "twitter"]
};

const ANGRY_PADLOCK = `<svg viewBox="0 0 220 250" width="200" height="228" aria-hidden="true">
    <defs>
        <linearGradient id="PL-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#8e3247"/><stop offset=".45" stop-color="#5c1a2b"/><stop offset="1" stop-color="#2a0a14"/>
        </linearGradient>
        <linearGradient id="PL-steel" gradientUnits="userSpaceOnUse" x1="45" y1="0" x2="165" y2="0">
            <stop offset="0" stop-color="#2b2f3a"/><stop offset=".25" stop-color="#aab0bd"/><stop offset=".6" stop-color="#5a606e"/><stop offset="1" stop-color="#1d2029"/>
        </linearGradient>
        <radialGradient id="PL-eye" cx=".35" cy=".3" r=".8">
            <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b9bdd0"/>
        </radialGradient>
    </defs>
    <ellipse cx="110" cy="238" rx="88" ry="10" fill="#000" opacity=".4"/>
    <path d="M60 112V68a48 48 0 0 1 96 0v44" fill="none" stroke="#14161d" stroke-width="28"/>
    <path d="M55 110V66a48 48 0 0 1 96 0v44" fill="none" stroke="url(#PL-steel)" stroke-width="24"/>
    <rect x="30" y="106" width="170" height="126" rx="30" fill="#1c060d"/>
    <rect x="18" y="96" width="170" height="126" rx="30" fill="url(#PL-gold)"/>
    <rect x="27" y="104" width="152" height="108" rx="23" fill="none" stroke="#c9a36a" stroke-width="3" opacity=".55"/>
    <g fill="url(#PL-eye)" stroke="#1c060d" stroke-width="4">
        <circle cx="70" cy="152" r="17"/><circle cx="136" cy="152" r="17"/>
    </g>
    <g fill="#2a0e00"><circle cx="74" cy="155" r="8"/><circle cx="132" cy="155" r="8"/></g>
    <g fill="#fff"><circle cx="77" cy="152" r="2.5"/><circle cx="135" cy="152" r="2.5"/></g>
    <g stroke-linecap="round">
        <path d="M45 121l48 22M167 121l-48 22" stroke="#000000" stroke-width="13"/>
        <path d="M43 117l48 22M165 117l-48 22" stroke="#c9a36a" stroke-width="12"/>
    </g>
    <path d="M70 206q33-38 66 0z" fill="#2a0e00" stroke="#c9a36a" stroke-width="5" stroke-linejoin="round"/>
</svg>`;

const lockedNote = what =>
    `<div class="vs-note">${ANGRY_PADLOCK.replaceAll("PL-", "padlock-" + what + "-")}<h3>Locked!</h3><p>Only friends can see ${what}.</p></div>`;

document.head.insertAdjacentHTML("beforeend",
    "<style>#tab-about.is-locked > .a-card{display:none}</style>");

// Stops the previous online-status listener
let stopPresence = null;

// null until the profile has loaded
let groupsHidden = null;

function lockBadge(box, position){

    if(!box){
        return;
    }

    const badge = document.createElement("span");
    badge.className = "vs-lock-badge";
    badge.title = "Friends only";
    badge.innerHTML = LOCK_SVG;
    badge.style.cssText = "position:absolute;z-index:3;display:grid;place-items:center;" +
        "width:28px;height:28px;padding-left:5px;border-radius:50%;" +
        "background:rgba(8,10,30,.82);color:#fff;" + position;
    box.appendChild(badge);
}

function clearLocks(){

    $("tab-about")?.classList.remove("is-locked");
    document.querySelector("#tab-about > .vs-note")?.remove();

    document.querySelectorAll(".vs-lock-badge").forEach(badge => badge.remove());

    document.querySelectorAll("[data-locked]").forEach(el => {
        el.innerHTML = el.dataset.about === "interests"
            ? `<span class="na">No interests added yet.</span>` : "Not added";
        delete el.dataset.locked;
    });
}

function showLocks(data){

    const lock = el => {
        if(el){
            el.innerHTML = `<span class="na">${LOCK_SVG}Friends only</span>`;
            el.dataset.locked = "true";
        }
    };

    Object.entries(LOCKED_ROWS).forEach(([setting, keys]) => {
        if(data[setting] === "friends"){
            keys.forEach(key => {
                const el = document.querySelector(`[data-about="${key}"]`);
                el?.removeAttribute("href");
                lock(el);
            });
        }
    });

    if(data.aboutPrivacy === "friends"){
        const box = $("aboutInterests");
        lock(box);
        if(box) box.dataset.about = "interests";
        if(country) country.innerHTML = `Country ${LOCK_SVG}`;
        if(dob) dob.innerHTML = `Birthday ${LOCK_SVG}`;

        // Big padlock in place of the About cards
        const about = $("tab-about");
        if(about){
            about.classList.add("is-locked");
            about.insertAdjacentHTML("beforeend", lockedNote("details"));
        }
        if(gender) gender.innerHTML = `Gender ${LOCK_SVG}`;
    }
}


// ============================================================
// LOAD PROFILE
// ============================================================

async function loadProfile() {

    if (!currentUser || !profileUid) {

        hideLoader();

        unlockFooterPlus();

        return;
    }

    lockFooterPlus();

    showLoadingIndicator("Loading profile...");

    stopPresence?.();
    stopPresence = null;

    $("verifiedRow")?.remove();

    try {

        const profileSnap = await getDoc(doc(db, "users", profileUid));

        if (!profileSnap.exists()) {

            if (gallery)
                gallery.innerHTML = `<div class="vs-note"><h2>Profile Not Found</h2></div>`;

            unlockFooterPlus();

            hideLoader();

            return;
        }

        const data = profileSnap.data();
        profileAuthor = data;

        const viewingOwnProfile = currentUser.uid === profileUid;

        // Everyone sees the Status tab unless its owner turned it off
        const statusTab = document.querySelector('.tabs [data-tab="status"]');

        if (statusTab)
            statusTab.hidden = !viewingOwnProfile && data.showStatus === false;

        if (editButton)
            editButton.style.display = viewingOwnProfile ? "" : "none";

        const allowed =
            await canViewProfile(currentUser.uid, profileUid, data);

        if (!allowed) {

            showPrivateProfileMessage();

            await updateFriendButton();

            unlockFooterPlus();

            hideLoader();

            return;
        }

        // Privacy switches: hide details from people who aren't friends
        const seesAll =
            viewingOwnProfile ||
            await checkViewerIsAdmin(currentUser.uid) ||
            await checkIfFriends(currentUser.uid, profileUid);

        clearLocks();

        groupsHidden = !seesAll && data.groupsPrivacy === "friends";

        // About: hides the details from non-friends (not name or email)
        if (!seesAll && data.aboutPrivacy === "friends") {
            ["city", "currentCity", "location", "hometown", "homeTown", "from",
             "languages", "language", "relationship", "relationshipStatus",
             "country", "gender", "dob", "dateOfBirth", "zodiac", "zodiacSign",
             "interests", "hobbies", "favMusic", "favoriteMusic", "music",
             "favMovies", "favoriteMovies", "movies", "favSports", "favoriteSports", "sports",
             "favGames", "favoriteGames", "games", "website", "site", "facebook",
             "instagram", "youtube", "tiktok", "twitter", "x"].forEach(f => delete data[f]);
        }

        showProfileElements();

        // Start the posts now instead of after everything else
        let postsReady = Promise.resolve();

        if (!seesAll && data.postsPrivacy === "friends") {
            allProfilePosts = [];
            if (postsCount) postsCount.textContent = "–";
            if (gallery) gallery.innerHTML = lockedNote("posts");
        } else {
            postsReady = loadProfilePosts(profileUid);
        }

        if (profileName)
            profileName.textContent =
                data.fullName || data.name || "VitalStar User";

        if (username)
            username.textContent = data.username
                ? (data.username.startsWith("@") ? data.username : "@" + data.username)
                : "@username";

        if (bio)
            bio.textContent = data.bio || "No bio yet.";

        if (country)
            country.textContent =
                data.country ? data.country : "Country";

        if (dob) {

            const birthday = data.dob || data.dateOfBirth || "";

            dob.textContent = birthday ? birthday : "Birthday";
        }

        if (gender)
            gender.textContent =
                data.gender ? data.gender : "Gender";

        if (profileImage) {

            const imageURL =
                data.profilePicture || data.photoURL || data.profileImage ||
                data.avatar || data.photo || "";

            profileImage.onerror = () => {

                profileImage.onerror = null;

                profileImage.src = DEFAULT_AVATAR;
            };

            profileImage.src =
                imageURL || DEFAULT_AVATAR;
        }

        if (coverImage) {

            const coverURL =
                data.coverPicture || data.coverPhoto ||
                data.coverImage || data.coverURL || "";

            coverImage.onerror = () => {

                coverImage.onerror = null;

                coverImage.src = DEFAULT_COVER;
            };

            coverImage.src =
                coverURL || DEFAULT_COVER;
        }

        // Rank and badge fill in when ready; nothing waits for them
        // Verified = email verification + admin approval
        if (viewingOwnProfile)
            saveEmailVerified(data);

        const verified = data.adminVerified === true &&
            isEmailVerified(data, viewingOwnProfile);

        showVipBadge(profileUid);

        // Verified pill sits below the rank, on the right
        $("verifiedRow")?.remove();
        if (verified)
            document.querySelector(".details")?.insertAdjacentHTML("afterend",
                `<div id="verifiedRow" style="display:flex;justify-content:flex-end">${VERIFIED_BADGE}</div>`);

        if (rank) {

            // Owner > Admin > normal rank (Newbie, Legend, ...)
            (async () => {
                if (profileUid === VITALSTAR_OWNER_UID)
                    showRankBadge(rank, "owner");
                else if (await isUserAdmin(profileUid))
                    {
                    rank.classList.add("rank-admin");
                    rank.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.7-3.200 8-7.500 9.500-4.300-1.500-7.500-4.800-7.500-9.500V6zM8.800 12l2.300 2.300 4.200-4.300"/></svg><span>Admin</span>`;
                }
                else
                    showRankBadge(rank, await starRank(profileUid));
            })().catch(error => console.warn("Rank error:", error));
        }

        if (viewingOwnProfile) {

            createFriendButton().style.display = "none";

            if (followButton)
                followButton.style.display = "none";

            if (messageButton)
                messageButton.style.display = "none";

        } else {

            if (followButton)
                followButton.style.display = "";

            if (messageButton)
                messageButton.style.display = "";

            updateFriendButton()
                .catch(error => console.warn("Friend button error:", error));

            // follow.js sets the Follow / Following text
        }

        fillAbout(data, viewingOwnProfile);

        if (!seesAll)
            showLocks(data);

        removeLoadingIndicator();

        const countsReady = Promise.allSettled([
            loadCount(followersCount, profileUid, "followers", data,
                ["followersCount", "followerCount", "followers"]),
            loadCount(followingCount, profileUid, "following", data,
                ["followingCount", "followingsCount", "following"])
        ]);

        if (lastSeen) {

            stopPresence?.();

            stopPresence = onValue(ref(rtdb, `status/${profileUid}`), snapshot => {

                const status = snapshot.val();

                if (status && status.online === true) {

                    lastSeen.textContent = "Online";
                    lastSeen.style.color = "var(--vs-green)";

                } else if (status && status.lastSeen) {

                    lastSeen.textContent = formatLastSeen(status.lastSeen);
                    lastSeen.style.color = "var(--vs-dim)";

                } else {

                    lastSeen.textContent = "Offline";
                    lastSeen.style.color = "var(--vs-dim)";
                }
            });
        }

        await Promise.all([postsReady, countsReady]);

        unlockFooterPlus();

    } catch (error) {

        console.error("Profile loading error:", error);

        if (gallery)
            gallery.innerHTML = `<div class="vs-note">Unable to load profile.</div>`;

        unlockFooterPlus();

    } finally {

        hideLoader();
    }
}


// ============================================================
// LAST SEEN
// ============================================================

function formatLastSeen(timestamp) {

    const time = toMillis(timestamp);

    if (!time)
        return "Offline";

    const seconds = Math.floor((Date.now() - time) / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);

    if (seconds < 60) return "Last seen just now";
    if (minutes < 60) return `Last seen ${minutes}m ago`;
    if (hours < 24) return `Last seen ${hours}h ago`;
    if (days < 7) return `Last seen ${days}d ago`;

    return `Last seen ${weeks}w ago`;
}


// ============================================================
// POSTS
// ============================================================

async function loadProfilePosts(uid) {

    if (!gallery || postsLoading)
        return;

    postsLoading = true;

    try {

        showPostsLoadingIndicator();

        const snapshot = await getDocs(
            query(collection(db, "posts"), where("uid", "==", uid))
        );

        if (postsCount)
            postsCount.textContent = snapshot.size;

        allProfilePosts = snapshot.docs.sort(
            (a, b) =>
                toMillis(b.data().createdAt) - toMillis(a.data().createdAt)
        );

        renderVisiblePosts();

    } catch (error) {

        console.error("Posts loading error:", error);

        if (postsCount)
            postsCount.textContent = "0";

        gallery.innerHTML = `<div class="vs-note">Unable to load posts.</div>`;

    } finally {

        postsLoading = false;
    }
}

function renderVisiblePosts() {

    if (!gallery)
        return;

    gallery.innerHTML = "";

    if (allProfilePosts.length === 0) {

        gallery.innerHTML = `<div class="vs-note">No posts yet.</div>`;

        return;
    }

    allProfilePosts.slice(0, 10).forEach(renderPostCard);
    showMyLikes();

    if (allProfilePosts.length > 10) {

        const seeMore = document.createElement("button");

        seeMore.type = "button";
        seeMore.id = "seeMorePostsBtn";
        seeMore.className = "view-more-btn";
        seeMore.innerHTML = "View All";

        // Shows the rest of the posts here, without leaving the profile
        seeMore.addEventListener("click", () => {
            seeMore.remove();
            allProfilePosts.slice(10).forEach(renderPostCard);
            showMyLikes();
        });

        gallery.appendChild(seeMore);
    }
}

function renderPostCard(postDoc) {

    gallery.appendChild(createPostCard(postDoc.id, postDoc.data(), profileAuthor));
}


// ============================================================
// ESCAPING
// ============================================================

function escapeHTML(value) {

    const div = document.createElement("div");

    div.textContent = value || "";

    return div.innerHTML;
}

function escapeAttribute(value) {

    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}


// ============================================================
// EDIT + MESSAGE
// ============================================================

if (editButton)
    editButton.addEventListener("click", () => {
        window.location.href = "edit-profile.html";
    });

if (messageButton)
    messageButton.addEventListener("click", () => {

        if (!profileUid)
            return;

        window.location.href =
            `chat.html?uid=${encodeURIComponent(profileUid)}`;
    });


// ============================================================
// AUTH
// ============================================================

onAuthStateChanged(auth, async user => {

    if (!user) {

        window.location.href = "login.html";

        return;
    }

    currentUser = user;

    if (!profileUid)
        profileUid = user.uid;

    setupFooterPlus();

    if (currentUser.uid === profileUid) {

        const friendBtn = $("friendBtn");

        if (friendBtn)
            friendBtn.style.display = "none";
    }

    await loadProfile();
});


// ============================================================
// STATUS TAB (verification progress; the owner can hide it)
// ============================================================

// Only your own sign-in can be checked directly, so the result is saved
// on your user record for visitors to see
function isEmailVerified(data, own) {

    if (own)
        return currentUser.emailVerified === true && data.emailVerified !== false;

    return data.emailVerified === true || data.fullyVerified === true;
}

async function saveEmailVerified(data) {

    // An existing false is left alone
    if (currentUser.emailVerified !== true || data.emailVerified !== undefined)
        return;

    try {
        await updateDoc(doc(db, "users", currentUser.uid), { emailVerified: true });
        data.emailVerified = true;
    } catch (error) {
        console.warn("Could not save email status:", error);
    }
}

async function rankProgress(uid) {

    // Owner and Admin titles are not earned with active days
    if (await isUserAdmin(uid))
        return "";

    let days;

    try {
        days = activeDays((await getDoc(doc(db, "activity", uid))).data());
    } catch (error) {
        console.warn("Rank progress failed:", error);
        return `<p style="margin-bottom:18px;color:var(--vs-dim)">Rank progress is unavailable.</p>`;
    }

    // STAR_RANKS is highest first
    const current = STAR_RANKS.find(([needed]) => days >= needed);
    const next = [...STAR_RANKS].reverse().find(([needed]) => days < needed);
    const name = RANK_BADGES[current ? current[1] : "newbie"][0];
    const percent = next ? Math.round(days / next[0] * 100) : 100;
    const left = next ? next[0] - days : 0;

    return `
        <div style="margin-bottom:18px">
            <div style="display:flex;justify-content:space-between;gap:10px;font-weight:800">
                <span>${name}</span>
                <span>${days} active ${days === 1 ? "day" : "days"}</span>
            </div>
            <div role="progressbar" aria-label="Rank progress"
                aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"
                style="height:12px;margin:10px 0;border-radius:99px;background:var(--vs-chip);overflow:hidden">
                <div style="width:${percent}%;height:100%;border-radius:99px;background:var(--vs-pri)"></div>
            </div>
            <small style="color:var(--vs-dim)">${next
                ? `${left} more ${left === 1 ? "day" : "days"} to ${RANK_BADGES[next[1]][0]}`
                : "Highest rank reached"}</small>
        </div>`;
}

function statusRow(label, done, waiting) {

    const mark = done ? "M5 12.5l4.5 4.5L19 7.5" : "M7 7l10 10M17 7L7 17";
    const colour = done ? "var(--vs-green)" : "var(--vs-dim)";

    return `
        <div class="a-row">
            <span class="a-ic" style="color:${colour}">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                    stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="${mark}"/></svg>
            </span>
            <div>
                <small>${label}</small>
                <strong style="color:${colour}">${done ? "Verified" : waiting}</strong>
            </div>
        </div>`;
}

document.querySelector('.tabs [data-tab="status"]')?.addEventListener("click", async event => {

    const tab = event.currentTarget;
    const box = $("tab-other");

    if (!box || !currentUser || !profileUid)
        return;

    const own = currentUser.uid === profileUid;

    const stillOpen = () => tab.getAttribute("aria-selected") === "true";

    box.textContent = "Loading status...";

    try {

        // reload() picks up an email verified a moment ago
        if (own)
            await currentUser.reload().catch(() => {});

        const snap = await getDoc(doc(db, "users", profileUid));

        if (!stillOpen())
            return;

        const data = snap.data() || {};

        if (!own && data.showStatus === false) {
            box.textContent = "This status is hidden.";
            return;
        }

        if (own)
            await saveEmailVerified(data);

        if (!stillOpen())
            return;

        const email = isEmailVerified(data, own);
        const admin = data.adminVerified === true;

        const done = [email, admin].filter(Boolean).length;
        const percent = done * 50;
        const progress = await rankProgress(profileUid);

        if (!stillOpen())
            return;

        box.innerHTML = `
            <div style="text-align:left;color:var(--vs-text)">
                ${progress}
                <div style="display:flex;justify-content:space-between;gap:10px;font-weight:800">
                    <span>${done === 2 ? "Fully verified" : `${done} of 2 steps done`}</span>
                    <span>${percent}%</span>
                </div>
                <div role="progressbar" aria-label="Verification progress"
                    aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"
                    style="height:12px;margin:10px 0;border-radius:99px;background:var(--vs-chip);overflow:hidden">
                    <div style="width:${percent}%;height:100%;border-radius:99px;
                        background:linear-gradient(90deg,#0866ff,#19c8ff)"></div>
                </div>
                ${statusRow("Email verification", email, "Not verified")}
                ${statusRow("Admin verification", admin, "Not yet approved")}
                ${own ? `<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;font-weight:700">
                    <span>Show my status to everyone</span>
                    <input id="showStatusToggle" type="checkbox" ${data.showStatus === false ? "" : "checked"}
                        style="width:22px;height:22px;accent-color:var(--vs-pri)">
                </label>` : ""}
            </div>`;

        $("showStatusToggle")?.addEventListener("change", async change => {

            const input = change.target;
            input.disabled = true;

            try {
                await updateDoc(doc(db, "users", currentUser.uid), { showStatus: input.checked });
            } catch (error) {
                console.error("Status setting error:", error);
                input.checked = !input.checked;
                alert("Unable to save this setting.");
            } finally {
                input.disabled = false;
            }
        });

    } catch (error) {

        console.error("Status tab error:", error);

        if (stillOpen())
            box.textContent = "Unable to load status.";
    }
});


// ============================================================
// COMMUNITY TAB: groups created by the person on this profile
// ============================================================

// A group counts as theirs if any of these fields holds their uid
const CREATOR_FIELDS = ["createdBy", "creatorId", "creatorUid", "ownerId", "ownerUid", "uid"];

const communityStyle = document.createElement("style");
communityStyle.textContent = `
    #tab-other:has(.vs-my-group){padding:0;background:none;border:0}
    .vs-my-group{display:block;margin-bottom:12px;overflow:hidden;text-align:left;color:var(--vs-text);text-decoration:none;background:var(--vs-card);border:1px solid var(--vs-card-border);border-radius:20px}
    .vs-my-group .cover{display:block;height:110px;background:var(--vs-cover)}
    .vs-my-group .cover img,.vs-my-group .pic img{display:block;width:100%;height:100%;object-fit:cover}
    .vs-my-group .pic{position:relative;width:68px;height:68px;margin:-34px 0 0 14px;border:4px solid var(--vs-card);border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--vs-pri);color:#fff;font-size:22px;font-weight:800}
    .vs-my-group .txt{display:block;padding:6px 16px 14px;overflow-wrap:anywhere}
    .vs-my-group b{display:block;font-size:16px}
    .vs-my-group small{color:var(--vs-dim);font-size:13px}
`;
document.head.appendChild(communityStyle);

document.querySelector('.tabs [data-tab="community"]')?.addEventListener("click", async event => {

    const tab = event.currentTarget;
    const box = $("tab-other");

    // Ignore the answer if another tab was tapped while loading
    const stillOpen = () => tab.getAttribute("aria-selected") === "true";

    if (groupsHidden !== false) {
        if (groupsHidden) box.innerHTML = lockedNote("groups");
        else box.textContent = "Still loading. Tap again shortly.";
        return;
    }

    box.textContent = "Loading groups...";

    try {

        const snapshot = await getDocs(collection(db, "groups"));

        if (!stillOpen())
            return;

        const groups = snapshot.docs
            .map(item => ({ id: item.id, data: item.data() }))
            .filter(({ data }) =>
                data.isDeleted !== true && data.deleted !== true &&
                CREATOR_FIELDS.some(field => data[field] === profileUid))
            .sort((a, b) => toMillis(b.data.createdAt) - toMillis(a.data.createdAt));

        if (!groups.length) {
            box.textContent = "No groups created yet.";
            return;
        }

        box.innerHTML = groups.map(({ id, data }) => {

            const name = String(data.name || "VitalStar Group");
            const image = data.avatarURL || data.avatarUrl;
            const cover = data.coverURL || data.coverUrl;
            const members = Number(data.memberCount ?? data.membersCount) || 0;
            const isPrivate = String(data.privacy || data.type || "").toLowerCase() === "private";

            return `<a class="vs-my-group" href="group.html?id=${encodeURIComponent(id)}">
                <span class="cover">${cover ? `<img src="${escapeAttribute(cover)}" alt="" onerror="this.remove()">` : ""}</span>
                <span class="pic">${image ? `<img src="${escapeAttribute(image)}" alt="">` : escapeHTML(name.charAt(0).toUpperCase())}</span>
                <span class="txt"><b>${escapeHTML(name)}</b><small>${members} ${members === 1 ? "member" : "members"}, ${isPrivate ? "private" : "public"}</small></span>
            </a>`;

        }).join("");

    } catch (error) {

        console.error("Communities error:", error);

        if (stillOpen())
            box.textContent = "Unable to load groups.";
    }
});


// ============================================================
// GIFT USER: sits right after Posts, on other people's profiles
// ============================================================

document.head.insertAdjacentHTML("beforeend", `<style>.tabs #giftUserBtn{--icon:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 6 7 4.5S10 2 12 7c2-5 5-4 5-2.500S15 7 12 7'/%3E%3C/svg%3E")}</style>`);

const giftButton = document.createElement("button");

giftButton.id = "giftUserBtn";
giftButton.type = "button";
giftButton.textContent = "Gift User";
giftButton.hidden = true;

document.querySelector('.tabs [data-tab="posts"]')?.after(giftButton);

// Gifting happens here on the profile. Items, prices and server are
// the same as in the Gift Shop, so keep the two lists matching.
const GIFT_URL = "https://dianyuelopltzxpqhofb.supabase.co/functions/v1/gifts";
const GIFT_KEY = "sb_publishable_zhN5XgU9fBK13yIsoEOXhQ_pPTHWyyl";

const GIFT_ITEMS = [
  ['rose','🌹','Rose',20],
  ['chocolate','🍫','Chocolate',140],
  ['lollipop','🍭','Lollipop',260],
  ['candy','🍬','Candy',380],
  ['cookie','🍪','Cookie',500],
  ['donut','🍩','Donut',620],
  ['cupcake','🧁','Cupcake',740],
  ['ice cream','🍦','Ice cream',860],
  ['strawberry','🍓','Strawberry',980],
  ['cherries','🍒','Cherries',1100],
  ['tulip','🌷','Tulip',1220],
  ['sunflower','🌻','Sunflower',1340],
  ['daisy','🌼','Daisy',1460],
  ['blossom','🌸','Blossom',1580],
  ['hibiscus','🌺','Hibiscus',1700],
  ['bouquet','💐','Bouquet',1820],
  ['lucky clover','🍀','Lucky clover',1940],
  ['cactus','🌵','Cactus',2060],
  ['plant','🪴','Plant',2180],
  ['apple','🍎','Apple',2300],
  ['watermelon','🍉','Watermelon',2420],
  ['pineapple','🍍','Pineapple',2540],
  ['mango','🥭','Mango',2660],
  ['grapes','🍇','Grapes',2780],
  ['banana','🍌','Banana',2900],
  ['coffee','☕','Coffee',3020],
  ['tea','🍵','Tea',3140],
  ['juice','🧃','Juice',3260],
  ['soda','🥤','Soda',3380],
  ['bubble tea','🧋','Bubble tea',3500],
  ['pizza','🍕','Pizza',3620],
  ['burger','🍔','Burger',3740],
  ['fries','🍟','Fries',3850],
  ['taco','🌮','Taco',3970],
  ['popcorn','🍿','Popcorn',4090],
  ['balloon','🎈','Balloon',4210],
  ['party popper','🎉','Party popper',4330],
  ['confetti','🎊','Confetti',4450],
  ['love letter','💌','Love letter',4570],
  ['heart box','💝','Heart box',4690],
  ['heart','❤️','Heart',4810],
  ['sparkle heart','💖','Sparkle heart',4930],
  ['star','⭐','Star',5050],
  ['glowing star','🌟','Glowing star',5170],
  ['rainbow','🌈','Rainbow',5290],
  ['moon','🌙','Moon',5410],
  ['sun','☀️','Sun',5530],
  ['fire','🔥','Fire',5650],
  ['snowflake','❄️','Snowflake',5770],
  ['puppy','🐶','Puppy',5890],
  ['kitten','🐱','Kitten',6010],
  ['bunny','🐰','Bunny',6130],
  ['panda','🐼','Panda',6250],
  ['koala','🐨','Koala',6370],
  ['fox','🦊','Fox',6490],
  ['lion','🦁','Lion',6610],
  ['tiger','🐯','Tiger',6730],
  ['frog','🐸','Frog',6850],
  ['penguin','🐧','Penguin',6970],
  ['butterfly','🦋','Butterfly',7090],
  ['dolphin','🐬','Dolphin',7210],
  ['unicorn','🦄','Unicorn',7330],
  ['dragon','🐉','Dragon',7450],
  ['peacock','🦚','Peacock',7570],
  ['football','⚽','Football',7690],
  ['basketball','🏀','Basketball',7810],
  ['tennis ball','🎾','Tennis ball',7930],
  ['table tennis','🏓','Table tennis',8050],
  ['boxing glove','🥊','Boxing glove',8170],
  ['game pad','🎮','Game pad',8290],
  ['dice','🎲','Dice',8410],
  ['puzzle','🧩','Puzzle',8530],
  ['dartboard','🎯','Dartboard',8650],
  ['kite','🪁','Kite',8770],
  ['guitar','🎸','Guitar',8890],
  ['piano','🎹','Piano',9010],
  ['drum','🥁','Drum',9130],
  ['microphone','🎤','Microphone',9250],
  ['headphones','🎧','Headphones',9370],
  ['books','📚','Books',9490],
  ['pen','🖊️','Pen',9610],
  ['paint set','🎨','Paint set',9730],
  ['camera','📷','Camera',9850],
  ['watch','⌚','Watch',9970],
  ['glasses','👓','Glasses',10090],
  ['sunglasses','🕶️','Sunglasses',10210],
  ['sneakers','👟','Sneakers',10330],
  ['heels','👠','Heels',10450],
  ['dress','👗','Dress',10570],
  ['t-shirt','👕','T-shirt',10690],
  ['cap','🧢','Cap',10810],
  ['top hat','🎩','Top hat',10930],
  ['handbag','👜','Handbag',11050],
  ['backpack','🎒','Backpack',11170],
  ['scarf','🧣','Scarf',11280],
  ['lipstick','💄','Lipstick',11400],
  ['umbrella','🌂','Umbrella',11520],
  ['phone','📱','Phone',11640],
  ['laptop','💻','Laptop',11760],
  ['computer','🖥️','Computer',11880],
  ['tv','📺','TV',12000],
  ['candle','🕯️','Candle',12120],
  ['cake','🎂','Cake',12240],
  ['teddy','🧸','Teddy bear',12360],
  ['trophy','🏆','Trophy',12480],
  ['ring','💍','Ring',12600],
  ['necklace','📿','Necklace',12720],
  ['house','🏠','House',12840],
  ['castle','🏰','Castle',12960],
  ['island','🏝️','Island',13080],
  ['crown','👑','Crown',13200],
  ['gold medal','🥇','Gold medal',13320],
  ['silver coin','🪙','Silver coin',13440],
  ['silver spoon','🥄','Silver spoon',13560],
  ['silver key','🔑','Silver key',13680],
  ['silver bell','🔔','Silver bell',13800],
  ['silver medal','🥈','Silver medal',13920],
  ['silver bar','⬜','Silver bar',14040],
  ['gold coins','💰','Gold coins',14160],
  ['gold star','🌟','Gold star',14280],
  ['gold key','🗝️','Gold key',14400],
  ['gold bell','🛎️','Gold bell',14520],
  ['gold ring','💍','Gold ring',14640],
  ['gold chain','📿','Gold chain',14760],
  ['gold bar','🟨','Gold bar',14880],
  ['diamond','💎','Diamond',15000]
];
const GIFT_MEANING = {"Candy": "Life is sweeter with a friend like you", "Cookie": "I saved the best one for you", "Coffee": "Let's sit and catch up soon", "Juice": "You refresh my days", "Soda": "Fun starts when you arrive", "Bubble tea": "Come and hang out with me", "Pizza": "I'd share my last slice with you", "Burger": "Lunch is on me, my friend", "Fries": "Everything is better with you beside me", "Taco": "Good food, better company", "Popcorn": "Save me a seat on movie night", "Football": "You're always on my team", "Table tennis": "I enjoy every round with you", "Game pad": "Player two will always be you", "Dice": "I'd take any chance with you", "Kitten": "Your friendship makes me smile", "Dolphin": "You make every day more joyful", "Watch": "My time with you is well spent", "T-shirt": "You belong with us", "TV": "Let's watch our favourite together", "Banana": "Nobody makes me laugh like you", "Rose": "My love for you keeps blooming", "Chocolate": "You make my life sweet", "Strawberry": "You are lovely inside and out", "Cherries": "We are better as a pair", "Love letter": "There are words my heart wants you to read", "Heart box": "My heart is yours to keep", "Heart": "I care about you deeply", "Sparkle heart": "You light up my heart", "Penguin": "I choose you for life", "Guitar": "You are my favourite song", "Piano": "Together we are in harmony", "Puzzle": "You are the piece I was missing", "Dress": "You take my breath away", "Lipstick": "Your smile is beautiful", "Gold ring": "My promise to you is forever", "Gold key": "You hold the key to my heart", "Gold chain": "Nothing can break our bond", "Ring": "Will you spend your life with me?", "Necklace": "Keep me close to your heart", "House": "Home is wherever you are", "Island": "I want time alone with you", "Crown": "You rule my heart", "Diamond": "My love for you cannot be broken", "Mango": "You are the sweetest part of my day", "Lucky clover": "I wish you the best of luck", "Apple": "I wish you good health", "Pineapple": "Welcome, and may you feel at home", "Grapes": "May you always have plenty", "Blossom": "Best wishes for your new beginning", "Rainbow": "May better days find you", "Moon": "Sleep well and sweet dreams", "Sun": "Good morning, have a bright day", "Kite": "May you fly higher than ever", "Backpack": "Travel safely and come back well", "Silver coin": "May good fortune follow you", "Silver spoon": "May you never lack", "Silver key": "May new doors open for you", "Silver bell": "May good news reach you soon", "Silver bar": "I wish you steady success", "Gold coins": "May you prosper in all you do", "Laptop": "I wish you success in your work", "Plant": "May you keep growing", "Castle": "May all your big dreams come true", "Cake": "Happy birthday, make a wish", "Cupcake": "A little joy for your big day", "Ice cream": "Enjoy your day, you deserve a treat", "Donut": "May your year be full and sweet", "Lollipop": "Stay young at heart", "Balloon": "Let your happiness rise today", "Candle": "Another year for your light to shine", "Bouquet": "I celebrate the day you were born", "Teddy bear": "A birthday hug to keep", "Handbag": "Treat yourself today", "Party popper": "Congratulations, you did it", "Confetti": "This calls for a celebration", "Star": "You did a great job", "Glowing star": "You shone brighter than everyone", "Peacock": "Be proud of what you achieved", "Trophy": "You are a true champion", "Silver medal": "So proud of how far you came", "Gold medal": "You are number one", "Gold star": "Your work is outstanding", "Gold bell": "Ring it out, your win is big", "Top hat": "Here's to your new level", "Gold bar": "Your effort is pure gold", "Sunflower": "Keep facing the light", "Cactus": "You can survive the hard seasons", "Fire": "Keep that fire burning", "Fox": "You are smart enough to figure it out", "Lion": "Be brave, you are strong", "Tiger": "Your strength is bigger than the challenge", "Frog": "Take the leap", "Butterfly": "Your change is beautiful", "Dragon": "Rise with great strength", "Basketball": "Aim high and take the shot", "Tennis ball": "It's your turn now", "Boxing glove": "Don't stop fighting", "Dartboard": "Stay focused and hit your goal", "Drum": "I'm cheering loudly for you", "Microphone": "Your voice matters", "Books": "Keep learning, it will pay off", "Pen": "You can write your own story", "Paint set": "Colour the world your way", "Sunglasses": "Your future is bright", "Sneakers": "Keep moving, one step at a time", "Heels": "Stand tall", "Computer": "Build the thing you dream of", "Tulip": "You are special to me", "Daisy": "My wishes for you are pure", "Hibiscus": "Your beauty never goes unnoticed", "Watermelon": "Rest and cool down", "Tea": "Take it easy, I'm thinking of you", "Snowflake": "There is nobody else like you", "Puppy": "I will always be loyal to you", "Bunny": "Sending you soft hugs", "Panda": "I wish you peace and calm", "Koala": "Hold on to me when you need to", "Unicorn": "You bring magic into my life", "Camera": "Thank you for the memories", "Glasses": "I see how hard you try", "Cap": "I've got you covered", "Scarf": "Stay warm, I care", "Umbrella": "I will shelter you in the storm", "Headphones": "I'm here to listen", "Phone": "Call me anytime"};

document.head.insertAdjacentHTML("beforeend", `<style>
    #giftBox{margin:auto;width:min(420px,94vw);max-height:88vh;padding:16px;border:1px solid var(--vs-card-border);border-radius:24px;background:var(--vs-card);color:var(--vs-text);overflow:auto}
    #giftBox::backdrop{background:rgba(0,0,0,.65)}
    #giftBox [hidden]{display:none}
    #giftBox h3{overflow-wrap:anywhere}
    #giftGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px;max-height:50vh;overflow:auto}
    #giftGrid button{padding:10px 4px;border:1px solid var(--vs-card-border);border-radius:14px;background:var(--vs-chip);color:var(--vs-text);font-size:12px;cursor:pointer}
    #giftGrid b{display:block;font-size:30px}
    #giftGrid span{display:block}
    #giftBox textarea{width:100%;margin-top:10px;padding:11px;border:1px solid var(--vs-card-border);border-radius:12px;background:var(--vs-input);color:var(--vs-text);font-size:16px;resize:none}
    #giftBox .go{width:100%;margin-top:10px;padding:12px;border:1px solid var(--vs-card-border);border-radius:99px;background:var(--vs-chip);color:var(--vs-text);font-weight:700;cursor:pointer}
    #giftSend.go{background:var(--vs-pri);color:#fff}
    #giftBox button:disabled{opacity:.55}
    #giftStatus{margin-top:10px;font-size:14px;line-height:1.5}
</style>`);

document.body.insertAdjacentHTML("beforeend", `
<dialog id="giftBox" aria-labelledby="giftTitle">
    <h3 id="giftTitle"></h3>
    <p>Wallet: <b id="giftBalance">…</b></p>
    <div id="giftGrid"></div>
    <div id="giftChosen" hidden>
        <p id="giftInfo" style="margin-top:12px;line-height:1.5"></p>
        <textarea id="giftNote" rows="2" maxlength="200" aria-label="Note"></textarea>
        <button type="button" class="go" id="giftSend"></button>
        <button type="button" class="go" id="giftBack">Choose another gift</button>
    </div>
    <p id="giftStatus" role="status"></p>
    <button type="button" class="go" id="giftClose">Close</button>
</dialog>`);

// Big pop-up shown after a gift goes through
document.head.insertAdjacentHTML("beforeend", `<style>
    #giftDone{margin:auto;width:min(320px,88vw);padding:28px 20px 20px;border:2px solid #ffc83a;border-radius:28px;background:var(--vs-card);color:var(--vs-text);text-align:center;box-shadow:0 0 60px rgba(255,200,58,.45)}
    #giftDone::backdrop{background:rgba(0,0,0,.75)}
    #giftDone[open]{animation:giftIn .45s cubic-bezier(.2,1.6,.4,1)}
    #giftDone .big{font-size:96px;line-height:1.2;animation:giftBeat 1s ease-in-out 3}
    #giftDone h3{margin:12px 0 6px;font-size:22px;color:var(--vs-green)}
    #giftDone p{line-height:1.5;overflow-wrap:anywhere}
    #giftDone button{width:100%;margin-top:18px;padding:13px;border:0;border-radius:99px;background:var(--vs-pri);color:#fff;font-size:15px;font-weight:800;cursor:pointer}
    @keyframes giftIn{from{transform:scale(.5);opacity:0}}
    @keyframes giftBeat{50%{transform:scale(1.18) rotate(-6deg)}}
    @media(prefers-reduced-motion:reduce){#giftDone,#giftDone .big{animation:none}}
</style>`);

document.body.insertAdjacentHTML("beforeend", `
<dialog id="giftDone" aria-labelledby="giftDoneTitle">
    <div class="big" id="giftDoneIcon"></div>
    <h3 id="giftDoneTitle">Sent successfully!</h3>
    <p id="giftDoneText"></p>
    <form method="dialog"><button>OK</button></form>
</dialog>`);

function showGiftSent(icon, name) {

    $("giftDoneIcon").textContent = icon;
    $("giftDoneText").textContent =
        `Your ${name} is on its way to ${profileAuthor.fullName || profileAuthor.username || "this user"}.`;

    $("giftBox").close();
    $("giftDone").showModal();
    navigator.vibrate?.(120);
}

let giftBalance = null, giftOwned = null, giftChosen = null, giftBusy = false;
let giftStops = [];

const naira = amount => "₦" + amount.toLocaleString("en-NG");

// Unconfirmed requests keep their ID, so a retry can't charge or send twice.
// The keys match the Gift Shop's.
const giftMemory = {};
const giftRequestId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);

async function giftOnce(key, make, body) {

    const stored = `gift-request:${currentUser.uid}:${key}`;
    let id = giftMemory[stored];

    try { id ||= localStorage.getItem(stored); } catch {}
    id ||= make();
    giftMemory[stored] = id;
    try { localStorage.setItem(stored, id); } catch {}

    const forget = () => {
        delete giftMemory[stored];
        try { localStorage.removeItem(stored); } catch {}
    };

    const response = await fetch(GIFT_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            apikey: GIFT_KEY,
            Authorization: `Bearer ${GIFT_KEY}`,
            "X-Firebase-ID-Token": await currentUser.getIdToken()
        },
        body: JSON.stringify({ ...body, requestId: id }),
        signal: AbortSignal.timeout(20000)
    }).catch(() => { throw new Error("No connection. Check your network and try again."); });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        // A clear "no" from the server; other failures stay uncertain
        if (response.status >= 400 && response.status < 500 && ![408, 409, 425, 429].includes(response.status))
            forget();
        throw new Error(data?.error || "The gift service is unavailable.");
    }

    if (!data)
        throw new Error("No reply from the gift service. Try again.");

    forget();
    return data;
}

function paintGifts() {

    $("giftBalance").textContent = giftBalance === null ? "…" : naira(giftBalance);
    $("giftGrid").hidden = !!giftChosen;
    $("giftChosen").hidden = !giftChosen;
    $("giftClose").disabled = giftBusy;

    if (!giftChosen) {

        // Gifts you already have come first
        const have = item => giftOwned?.[item[0]] || 0;

        $("giftGrid").innerHTML = [...GIFT_ITEMS]
            .sort((a, b) => (have(b) > 0) - (have(a) > 0))
            .map(item => `<button type="button" data-gift="${item[0]}"><b>${item[1]}</b>${item[2]}
                <span>${have(item) ? `You have ${have(item)}` : naira(item[3])}</span></button>`)
            .join("");
        return;
    }

    const [id, icon, name, price] = giftChosen;
    const owned = giftOwned?.[id] > 0;
    const short = !owned && giftBalance !== null && giftBalance < price;

    $("giftInfo").textContent = `${icon} ${name}` + (short ? ". Your wallet balance is too low." : "");

    $("giftSend").textContent = giftBusy ? "Sending…"
        : owned ? "Send gift" : `Buy for ${naira(price)} and send`;

    $("giftSend").disabled = giftBusy || giftBalance === null || giftOwned === null || short;
    $("giftBack").disabled = giftBusy;
    $("giftNote").disabled = giftBusy;
}

function stopGiftWatch() {

    giftStops.forEach(stop => stop());
    giftStops = [];
}

giftButton.addEventListener("click", async () => {

    if (!currentUser || !profileUid || currentUser.uid === profileUid)
        return;

    giftButton.disabled = true;
    const friends = await checkIfFriends(currentUser.uid, profileUid);
    giftButton.disabled = false;

    // Checked first, so nobody pays for a gift they can't send
    if (!friends) {
        alert("You can only send gifts to friends.");
        return;
    }

    giftBalance = giftOwned = giftChosen = null;
    $("giftTitle").textContent = `Gift ${profileAuthor.fullName || profileAuthor.username || "this user"}`;
    $("giftStatus").textContent = "";
    paintGifts();
    $("giftBox").showModal();

    const failed = error => {
        console.error("Gift wallet error:", error);
        $("giftStatus").textContent = "Could not load your wallet or gifts. Close and try again.";
    };

    stopGiftWatch();

    giftStops = [
        onSnapshot(doc(db, "users", currentUser.uid), snap => {
            const me = snap.data() || {};
            giftBalance = Number(me.walletBalanceKobo ?? Number(me.walletBalance || 0) * 100) / 100;
            paintGifts();
        }, failed),
        onSnapshot(collection(db, "users", currentUser.uid, "gifts"), snap => {
            giftOwned = Object.fromEntries(snap.docs.map(g => [g.id, Number(g.data().count) || 0]));
            paintGifts();
        }, failed)
    ];
});

$("giftGrid").addEventListener("click", event => {

    const picked = GIFT_ITEMS.find(item => item[0] === event.target.closest("button")?.dataset.gift);

    if (!picked)
        return;

    giftChosen = picked;
    $("giftNote").value = GIFT_MEANING[picked[2]] || "";
    $("giftStatus").textContent = "";
    paintGifts();
});

$("giftBack").addEventListener("click", () => {
    giftChosen = null;
    $("giftStatus").textContent = "";
    paintGifts();
});

$("giftSend").addEventListener("click", async () => {

    if (giftBusy || !giftChosen || !giftOwned)
        return;

    const [itemId, icon, name] = giftChosen;
    const to = profileUid;
    let bought = false;

    giftBusy = true;
    $("giftStatus").textContent = "";
    paintGifts();

    try {

        if (!(giftOwned[itemId] > 0)) {
            await giftOnce(`buy:${itemId}`, giftRequestId, { action: "buy", itemId });
            bought = true;
            giftOwned[itemId] = 1;
        }

        await giftOnce(`send:${itemId}:${to}`,
            () => `${giftRequestId()}-${to.replace(/[^A-Za-z0-9]/g, "").slice(0, 28)}`,
            { action: "send", itemId, to, note: $("giftNote").value.trim() || GIFT_MEANING[name] });

        giftChosen = null;
        showGiftSent(icon, name);

    } catch (error) {

        console.error("Gift error:", error);
        $("giftStatus").textContent = error.message +
            (bought ? ` You bought the ${name}; it is in your inventory. Tap Send gift to try again.` : "");

    } finally {

        giftBusy = false;
        paintGifts();
    }
});

$("giftClose").addEventListener("click", () => $("giftBox").close());

// Stay open while a gift is on its way
$("giftBox").addEventListener("cancel", event => { if (giftBusy) event.preventDefault(); });
$("giftBox").addEventListener("close", stopGiftWatch);

onAuthStateChanged(auth, user => {
    giftButton.hidden = !user || !profileUid || user.uid === profileUid;
});


// ============================================================
// SHARE + REPORT PROFILE
// ============================================================

const profileLink = () =>
    new URL(`profile.html?uid=${encodeURIComponent(profileUid)}`, window.location.href).href;

$("shareProfileBtn")?.addEventListener("click", async () => {

    if (!profileUid)
        return;

    const url = profileLink();

    try {

        if (navigator.share) {
            await navigator.share({ title: "VitalStar profile", url });
        } else {
            await navigator.clipboard.writeText(url);
            alert("Profile link copied.");
        }

    } catch (error) {

        // Closing the share sheet is not an error
        if (error.name !== "AbortError")
            prompt("Copy this profile link:", url);
    }
});

// Report shows only on someone else's profile
onAuthStateChanged(auth, user => {

    const button = $("reportProfileBtn");

    if (button)
        button.hidden = !user || user.uid === profileUid;
});

$("reportProfileBtn")?.addEventListener("click", async event => {

    const user = auth.currentUser;
    const reason = user && prompt("Why are you reporting this profile?")?.trim();

    if (!reason)
        return;

    const button = event.currentTarget;
    button.disabled = true;

    try {

        // Same fields the Admin Panel reads; the link gets its own button there
        await addDoc(collection(db, "reports"), {
            uid: user.uid,
            email: user.email || "",
            category: "Abuse or inappropriate content",
            details: `${reason.slice(0, 3500)}\n\nProfile UID: ${profileUid}\n${profileLink()}`,
            status: "open",
            createdAt: serverTimestamp()
        });

        alert("Report sent. Thank you.");

    } catch (error) {

        console.error("Report profile error:", error);
        alert("Unable to send report.");

    } finally {

        button.disabled = false;
    }
});
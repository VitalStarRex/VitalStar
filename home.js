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

// home.html uses the same VIP badge for posts
window.VitalStarVip = { isVip, badge: VIP_BADGE };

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
        return new Intl.NumberFormat("en-NG", {
            notation: "compact",
            maximumFractionDigits: 1
        }).format(naira);
    }

    return naira.toLocaleString("en-NG", {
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

// Posts are now created by home.html
const notificationBadge = document.getElementById("notificationBadge");

function escapeHTML(value = "") {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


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

/* Every friend is listed here, so the "See all" link is not needed */
document.querySelector(".friends-head a")?.remove();

/* A friend counts as online if their status says so, or they were seen in the last 2 minutes */
const ONLINE_WINDOW_MS = 2 * 60 * 1000;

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

/* Current friends, from the "friends" collection */
async function getAcceptedFriends(uid){

    const friendIds = new Set();

    try{

        const snapshot = await getDocs(query(
            collection(db, "friends"),
            where("users", "array-contains", uid)
        ));

        snapshot.forEach(friendDoc => {
            (friendDoc.data().users || []).forEach(id => {
                if(id !== uid){
                    friendIds.add(id);
                }
            });
        });

    }catch(error){
        console.warn("Friends query failed:", error);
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

    friends.forEach(friend => {
        cardsContainer.appendChild(createFriendCard(friend));
    });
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
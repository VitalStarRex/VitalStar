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
    doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
    ref, onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";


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

    const byId =
        $("createPostBtn") ||
        $("footerCreatePost") ||
        $("createPost");

    if (byId)
        return byId;

    const footer =
        document.querySelector("footer") ||
        document.querySelector(".bottom-nav") ||
        document.querySelector(".bottom-navigation") ||
        document.querySelector("nav");

    if (!footer)
        return null;

    return (
        footer.querySelector('button[data-action="create-post"]') ||
        footer.querySelector('button[href*="create-post"]') ||
        footer.querySelector("button")
    );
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

    if (!plus)
        return;

    if (plus.tagName.toLowerCase() === "button")
        plus.type = "button";

    plus.removeAttribute("href");

    if (plus.dataset.vitalstarCreatePostBound === "true")
        return;

    plus.dataset.vitalstarCreatePostBound = "true";

    plus.addEventListener("click", event => {

        event.preventDefault();

        if (plus.classList.contains("vitalstar-plus-locked"))
            return;

        window.location.href = "create-post.html";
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
        button.innerHTML = "👥 Add Friend";

        // The Add Friend button was removed from the page, so this
        // element stays detached (it is never shown).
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

    const friendBtn = createFriendButton();

    friendBtn.style.display =
        currentUser && currentUser.uid !== profileUid ? "" : "none";

    if (gallery) {

        gallery.innerHTML = `
            <div class="vs-private">
                <div class="lock">🔒</div>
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

// Active days needed for each star, highest first (see activity.js)
const STAR_RANKS = [
    [365, "🔷 VS Legend"],
    [180, "💎 Diamond Star"],
    [90, "🥇 Golden Star"],
    [30, "🥈 Silver Star"]
];

async function starRank(uid) {

    let days = 0;

    try {
        days = (await getDoc(doc(db, "activity", uid))).data()?.days || 0;
    } catch (error) {
        console.warn("Activity check failed:", error);
    }

    const found = STAR_RANKS.find(([needed]) => days >= needed);

    return found ? found[1] : "⭐ Newbie Star";
}

// The owner is VIP by default. Others need a document in "vips",
// which only the owner is allowed to create (see Firestore rules).
async function showVipBadge(uid) {

    const badge = $("vipBadge");

    if (!badge)
        return;

    let vip = uid === VITALSTAR_OWNER_UID;

    if (!vip) {

        try {
            vip = (await getDoc(doc(db, "vips", uid))).exists();
        } catch (error) {
            console.warn("VIP check failed:", error);
        }
    }

    badge.hidden = !vip;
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

        await setDoc(doc(db, "notifications", id), {
            uid: targetUid,
            fromUid: currentUser.uid,
            type,
            read: false,
            createdAt: Date.now(),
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

    button.style.display = "";
    button.disabled = false;

    isFriend = await checkIfFriends(currentUser.uid, profileUid);

    if (!isFriend)
        await checkFriendRequestStatus(currentUser.uid, profileUid);

    if (isFriend)
        setFriendState(button, "remove", "❌ Remove Friend");
    else if (requestSent)
        setFriendState(button, "pending", "⏳ Cancel Request");
    else if (requestReceived)
        setFriendState(button, "accept", "✅ Accept Friend");
    else
        setFriendState(button, "add", "👥 Add Friend");
}

async function sendFriendRequest() {

    if (!currentUser || !profileUid || currentUser.uid === profileUid)
        return;

    const button = createFriendButton();

    button.disabled = true;
    button.innerHTML = "⏳ Sending...";

    try {

        if (await findPendingRequest(currentUser.uid, profileUid)) {

            requestSent = true;

            await updateFriendButton();

            return;
        }

        const requestRef = doc(collection(db, "friendRequests"));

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
    }
}

async function cancelFriendRequest() {

    if (!currentUser || !profileUid)
        return;

    const button = createFriendButton();

    button.disabled = true;
    button.innerHTML = "⏳ Cancelling...";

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
    button.innerHTML = "⏳ Removing...";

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

    if (stored !== null) {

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
                : "Not verified",
        plus:
            data.vitalstarPlus === true || data.isPlus === true || data.plus === true
                ? "Active"
                : "Not active",
        communities: countOf(data, "communities", "communitiesCount"),
        badges: pick(data, ["badges"]) || countOf(data, "", "badgesCount")
    });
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

        const viewingOwnProfile = currentUser.uid === profileUid;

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

        showProfileElements();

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
                data.country ? `🌍 ${data.country}` : "🌍 Country";

        if (dob) {

            const birthday = data.dob || data.dateOfBirth || "";

            dob.textContent = birthday ? `🎂 ${birthday}` : "🎂 Birthday";
        }

        if (gender)
            gender.textContent =
                data.gender ? `🚻 ${data.gender}` : "🚻 Gender";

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

        if (rank) {

            // Owner > Admin > normal rank (Newbie, Legend, ...)
            if (profileUid === VITALSTAR_OWNER_UID)
                rank.textContent = "👑 Owner";
            else if (await isUserAdmin(profileUid))
                rank.textContent = "🛡️ Admin";
            else
                rank.textContent = await starRank(profileUid);
        }

        await showVipBadge(profileUid);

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

            await updateFriendButton();

            if (followButton) {

                try {

                    const followingSnap = await getDoc(
                        doc(db, "users", currentUser.uid, "following", profileUid)
                    );

                    followButton.textContent =
                        followingSnap.exists() ? "Following" : "Follow";

                } catch (error) {

                    console.error("Follow status error:", error);
                }
            }
        }

        await Promise.allSettled([
            loadCount(followersCount, profileUid, "followers", data,
                ["followersCount", "followerCount", "followers"]),
            loadCount(followingCount, profileUid, "following", data,
                ["followingCount", "followingsCount", "following"])
        ]);

        fillAbout(data, viewingOwnProfile);

        if (lastSeen) {

            onValue(ref(rtdb, `status/${profileUid}`), snapshot => {

                const status = snapshot.val();

                if (status && status.online === true) {

                    lastSeen.textContent = "🟢 Online";
                    lastSeen.style.color = "var(--vs-green)";

                } else if (status && status.lastSeen) {

                    lastSeen.textContent = formatLastSeen(status.lastSeen);
                    lastSeen.style.color = "var(--vs-dim)";

                } else {

                    lastSeen.textContent = "⚪ Offline";
                    lastSeen.style.color = "var(--vs-dim)";
                }
            });
        }

        await loadProfilePosts(profileUid);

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
        return "⚪ Offline";

    const seconds = Math.floor((Date.now() - time) / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const weeks = Math.floor(days / 7);

    if (seconds < 60) return "🟢 Last seen just now";
    if (minutes < 60) return `⚪ Last seen ${minutes}m ago`;
    if (hours < 24) return `⚪ Last seen ${hours}h ago`;
    if (days < 7) return `⚪ Last seen ${days}d ago`;

    return `⚪ Last seen ${weeks}w ago`;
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

    if (allProfilePosts.length > 10) {

        const seeMore = document.createElement("button");

        seeMore.type = "button";
        seeMore.id = "seeMorePostsBtn";
        seeMore.className = "view-more-btn";
        seeMore.innerHTML = "View More Posts";

        seeMore.addEventListener("click", () => {

            if (!profileUid)
                return;

            seeMore.disabled = true;
            seeMore.innerHTML = "Opening...";

            window.location.href =
                `user-posts.html?uid=${encodeURIComponent(profileUid)}`;
        });

        gallery.appendChild(seeMore);
    }
}

function renderPostCard(postDoc) {

    const post = postDoc.data();

    const card = document.createElement("div");

    card.className = "post-card";

    const text = post.text || post.content || "";

    let mediaHTML = "";

    if (post.image)
        mediaHTML += `<img src="${escapeAttribute(post.image)}" alt="Post image">`;

    if (post.video)
        mediaHTML += `<video src="${escapeAttribute(post.video)}" controls></video>`;

    card.innerHTML = `
        <div class="post-text">${escapeHTML(text)}</div>
        ${mediaHTML}
    `;

    gallery.appendChild(card);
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

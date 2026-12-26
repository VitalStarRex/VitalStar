// ============================================================
// VITALSTAR — GENERAL REALS
// generalvids.js
// ============================================================

import { auth, db } from "../firebase.js";

import {
    collection,
    collectionGroup,
    query,
    orderBy,
    limit,
    onSnapshot,
    getDoc,
    doc,
    where,
    setDoc,
    deleteDoc,
    updateDoc,
    increment,
    addDoc,
    serverTimestamp,
    runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// ============================================================
// STATE
// ============================================================

let container = null;

let settings = {
    autoplay: true,
    muted: true,
    dataSaver: false
};

let normalPosts = [];
let groupPosts = [];

let normalLoaded = false;
let groupsLoaded = false;

let normalUnsubscribe = null;
let groupsUnsubscribe = null;

let currentVideos = [];

let observer = null;

let destroyed = false;

const groupPrivacy = new Map();

let groupSnapshotNumber = 0;

// Who the viewer follows (null until loaded)
let following = null;
let followingUnsubscribe = null;
let followingRun = 0;
const followBusy = new Set();


// ============================================================
// SETTINGS
// ============================================================

function getSettings() {

    return {
        autoplay:
            localStorage.getItem(
                "vitalstar_reals_autoplay"
            ) !== "false",

        muted: localStorage.getItem("vitalstar_reals_muted") === "true",

        dataSaver:
            localStorage.getItem(
                "vitalstar_reals_dataSaver"
            ) === "true"
    };
}


// ============================================================
// ESCAPE HTML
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
// TIMESTAMP
// ============================================================

function getTimestamp(value) {

    if (!value) return 0;

    if (
        typeof value?.toMillis === "function"
    ) {
        return value.toMillis();
    }

    if (value instanceof Date) {
        return value.getTime();
    }

    if (typeof value === "number") {
        return value;
    }

    if (typeof value === "string") {

        const time =
            new Date(value).getTime();

        return Number.isNaN(time)
            ? 0
            : time;
    }

    return 0;
}


// ============================================================
// NORMAL PUBLIC VIDEO CHECK
// ============================================================

function isPublicNormalVideo(data) {

    if (!data) return false;

    const video =
        data.video ||
        data.videoUrl ||
        data.videoURL ||
        "";

    if (!video) return false;

    const privacy =
        String(
            data.privacy ??
            data.visibility ??
            "Public"
        )
            .trim()
            .toLowerCase();

    if (
        privacy === "only me" ||
        privacy === "onlyme" ||
        privacy === "private" ||
        privacy === "friends" ||
        privacy === "friends only" ||
        privacy === "friendsonly"
    ) {
        return false;
    }

    return (
        privacy === "public" ||
        privacy === ""
    );
}


// ============================================================
// GROUP VIDEO CHECK
// ============================================================

function isGroupVideo(data) {

    if (!data) return false;

    const mediaURL =
        data.mediaURL ||
        data.video ||
        data.videoUrl ||
        data.videoURL ||
        "";

    if (!mediaURL) {
        return false;
    }

    const mediaType =
        String(
            data.mediaType || ""
        )
            .trim()
            .toLowerCase();

    if (mediaType === "video") {
        return true;
    }

    if (
        mediaType === "video/mp4" ||
        mediaType.startsWith("video/")
    ) {
        return true;
    }

    const url =
        String(mediaURL).toLowerCase();

    return (
        url.includes(".mp4") ||
        url.includes(".webm") ||
        url.includes(".mov") ||
        url.includes("video/upload")
    );
}


// ============================================================
// PLAYABLE VIDEO URL
// ============================================================

function getPlayableVideoUrl(url) {

    if (!url) return "";

    let result = String(url);

    if (
        result.includes("res.cloudinary.com") &&
        result.includes("/video/upload/")
    ) {

        const marker =
            "/video/upload/";

        const index =
            result.indexOf(marker);

        if (
            index !== -1 &&
            !result.includes("/f_mp4/")
        ) {

            result =
                result.replace(
                    marker,
                    "/video/upload/f_mp4,q_auto,c_limit,w_720/"
                );
        }
    }

    return result;
}


// ============================================================
// LOADING
// ============================================================

function showLoading() {

    if (!container) return;

    container.innerHTML = `

        <div class="general-loading">

            <div class="vs-loader">
                <div class="vs-ring"></div>

                <div class="vs-logo">
                    VS
                </div>
            </div>

            <div class="vs-loading-title">
                Loading VitalStar...
            </div>

            <div class="vs-loading-text">
                Preparing videos
            </div>

        </div>
    `;
}


// ============================================================
// ERROR
// ============================================================

function showError(
    message = "Unable to load videos."
) {

    if (!container) return;

    container.innerHTML = `

        <div class="general-error">

            <div class="error-icon">
                !
            </div>

            <div class="error-title">
                Something went wrong
            </div>

            <div class="error-message">
                ${escapeHTML(message)}
            </div>

            <button
                class="retry-button"
                id="generalRetryButton"
                type="button"
            >
                Try Again
            </button>

        </div>
    `;

    const retry =
        container.querySelector(
            "#generalRetryButton"
        );

    if (retry) {

        retry.addEventListener(
            "click",
            initializeFeed
        );
    }
}


// ============================================================
// EMPTY
// ============================================================

function showEmpty() {

    if (!container) return;

    container.innerHTML = `

        <div class="general-empty">

            <div class="empty-icon">
                ▶
            </div>

            <div class="empty-title">
                No videos yet
            </div>

            <div class="empty-text">
                Public videos from VitalStar will appear here.
            </div>

        </div>
    `;
}


// ============================================================
// NORMALIZE NORMAL POST
// ============================================================

function normalizeNormalPost(
    id,
    data
) {

    return {

        id:
            `post_${id}`,

        originalId:
            id,

        type:
            "post",

        video:
            getPlayableVideoUrl(
                data.video ||
                data.videoUrl ||
                data.videoURL ||
                ""
            ),

        text:
            data.text ||
            data.caption ||
            "",

        creatorId:
            data.uid ||
            data.userId ||
            data.authorId ||
            data.createdBy ||
            "",

        creatorName:
            data.fullName ||
            data.authorName ||
            data.name ||
            data.username ||
            "VitalStar User",

        username:
            data.username ||
            "",

        creatorPhoto:
            data.profilePicture ||
            data.authorPhotoURL ||
            data.photoURL ||
            data.avatar ||
            "",

        createdAt:
            getTimestamp(
                data.createdAt
            ),

        likes:
            Number(data.likes || 0),

        comments:
            Number(data.comments || 0),

        reposts:
            Number(data.reposts || 0),

        shares:
            Number(data.shares || 0)
    };
}


// ============================================================
// NORMALIZE GROUP POST
// ============================================================

function normalizeGroupPost(
    id,
    data,
    groupId
) {

    return {

        id:
            `group_${groupId}_${id}`,

        originalId:
            id,

        type:
            "group",

        groupId,

        video:
            getPlayableVideoUrl(
                data.mediaURL ||
                data.video ||
                data.videoUrl ||
                data.videoURL ||
                ""
            ),

        text:
            data.text ||
            data.caption ||
            "",

        creatorId:
            data.authorId ||
            data.uid ||
            data.userId ||
            "",

        creatorName:
            data.authorName ||
            data.fullName ||
            data.name ||
            data.username ||
            "VitalStar User",

        username:
            data.username ||
            data.authorUsername ||
            "",

        creatorPhoto:
            data.authorPhotoURL ||
            data.profilePicture ||
            data.photoURL ||
            "",

        groupName:
            data.groupName ||
            data.groupTitle ||
            data.groupDisplayName ||
            "",

        groupPhoto:
            data.groupPhotoURL ||
            data.groupProfilePicture ||
            data.groupPhoto ||
            data.groupImage ||
            "",

        authorRole:
            data.authorRole ||
            "",

        createdAt:
            getTimestamp(
                data.createdAt
            ),

        likes:
            Number(
                data.likesCount ??
                data.likes ??
                0
            ),

        comments:
            Number(
                data.commentsCount ??
                data.comments ??
                0
            ),

        reposts:
            Number(
                data.repostsCount ??
                data.reposts ??
                0
            ),

        shares:
            Number(
                data.sharesCount ??
                data.shares ??
                0
            )
    };
}


// ============================================================
// LOAD GROUP INFORMATION
// ============================================================

async function loadGroupInformation(video) {

    if (
        !video ||
        video.type !== "group" ||
        !video.groupId
    ) {
        return;
    }

    try {

        const groupSnap =
            await getDoc(
                doc(
                    db,
                    "groups",
                    video.groupId
                )
            );

        if (!groupSnap.exists()) {
            return;
        }

        const data =
            groupSnap.data() || {};

        video.groupName =
            data.name ||
            data.groupName ||
            data.title ||
            data.displayName ||
            data.groupTitle ||
            video.groupName ||
            "VitalStar Group";

        video.groupPhoto =
            data.avatarURL ||
            data.avatarUrl ||
            data.profilePicture ||
            data.profilePhoto ||
            data.profilePictureURL ||
            data.photoURL ||
            data.avatar ||
            data.groupImage ||
            data.image ||
            data.coverPhoto ||
            video.groupPhoto ||
            "";

        if (
            !destroyed &&
            container
        ) {

            const card =
                container.querySelector(
                    `[data-id="${CSS.escape(video.id)}"]`
                );

            if (card) {

                updateGroupIdentity(
                    card,
                    video
                );
            }
        }

    } catch (error) {

        console.warn(
            "VitalStar Reals group information error:",
            error
        );
    }
}


// ============================================================
// UPDATE GROUP IDENTITY
// ============================================================

function updateGroupIdentity(
    card,
    video
) {

    const name =
        card.querySelector(
            ".creator-name"
        );

    const avatar =
        card.querySelector(
            ".creator-avatar"
        );

    if (name) {

        name.textContent =
            video.groupName ||
            "VitalStar Group";
    }

    if (avatar) {

        avatar.innerHTML =
            video.groupPhoto

                ? `
                    <img
                        src="${escapeHTML(
                            video.groupPhoto
                        )}"
                        alt="${escapeHTML(
                            video.groupName ||
                            "VitalStar Group"
                        )}"
                        loading="lazy"
                        referrerpolicy="no-referrer"
                    >
                `

                : `
                    <div class="default-avatar">
                        VS
                    </div>
                `;
    }
}


// ============================================================
// LOAD GROUP DATA
// ============================================================

async function loadAllGroupInformation() {

    await Promise.allSettled(
        groupPosts.map(
            video =>
                loadGroupInformation(
                    video
                )
        )
    );
}


// ============================================================
// MERGE FEED
// ============================================================

// Posts with many likes sometimes move to a random spot in the feed.
// Cards already on screen don't move; reload for a new mix.
const TRENDING_LIKES = 5;   // likes needed to count as trending
const TRENDING_CHANCE = 0.5; // how often a trending post moves

function moveTrending(list) {

    const result = [...list];

    list
        .filter(video => video.likes >= TRENDING_LIKES && Math.random() < TRENDING_CHANCE)
        .forEach(video => {
            result.splice(result.indexOf(video), 1);
            const spot = Math.floor(
                Math.random() * (result.length + 1)
            );
            result.splice(spot, 0, video);
        });

    return result;
}


function getMergedFeed() {

    const map =
        new Map();

    [
        ...normalPosts,
        ...groupPosts
    ].forEach(video => {

        if (
            video.video &&
            !map.has(video.id)
        ) {

            map.set(
                video.id,
                video
            );
        }
    });

    const sorted = Array.from(
        map.values()
    ).sort(
        (a, b) =>
            b.createdAt -
            a.createdAt
    );

    return moveTrending(sorted);
}


// ============================================================
// INIT
// ============================================================

export function init(options = {}) {

    destroyed = false;

    container =
        options.container ||
        document.querySelector("#realsFeed") ||
        document.querySelector(".reals-feed");

    settings = {
        ...getSettings(),
        ...(options.settings || {})
    };

    if (!container) {

        console.error(
            "VitalStar General Reals: feed container not found."
        );

        return () => {};
    }

    addStyles();

    container.classList.toggle(
        "hide-actions",
        localStorage.getItem("vitalstar_reals_hideActions") === "true"
    );

    showLoading();

    initializeFeed();

    return destroyGeneralVids;
}


// ============================================================
// ALIAS
// ============================================================

export function initGeneralVids(options = {}) {

    return init(options);
}


// ============================================================
// FIREBASE LOAD
// ============================================================

function initializeFeed() {

    if (
        !container ||
        destroyed
    ) {
        return;
    }

    cleanupListeners();

    watchFollowing();

    normalPosts = [];
    groupPosts = [];
    groupPrivacy.clear();

    normalLoaded = false;
    groupsLoaded = false;

    showLoading();


    // ========================================================
    // NORMAL POSTS
    // ========================================================

    try {

        const normalQuery =
            query(
                collection(
                    db,
                    "posts"
                ),
                orderBy(
                    "createdAt",
                    "desc"
                ),
                limit(50)
            );

        normalUnsubscribe =
            onSnapshot(
                normalQuery,
                snapshot => {

                    normalPosts = [];

                    snapshot.forEach(
                        snap => {

                            const data =
                                snap.data();

                            if (
                                isPublicNormalVideo(
                                    data
                                )
                            ) {

                                normalPosts.push(
                                    normalizeNormalPost(
                                        snap.id,
                                        data
                                    )
                                );
                            }
                        }
                    );

                    normalLoaded = true;

                    rebuildFeed();
                },
                error => {

                    console.error(
                        "VitalStar normal Reals error:",
                        error
                    );

                    normalLoaded = true;

                    rebuildFeed();
                }
            );

    } catch (error) {

        console.error(
            "VitalStar normal query error:",
            error
        );

        normalLoaded = true;

        rebuildFeed();
    }


    // ========================================================
    // GROUP POSTS
    // ========================================================

    listenToGroupVideos(true);
}


// Newest group videos first. Needs a Firestore index; until it
// exists, falls back to the unsorted query.
function listenToGroupVideos(newestFirst) {

    const handleError = error => {

        if (
            newestFirst &&
            error?.code === "failed-precondition"
        ) {

            console.warn(
                "Create the index in this message to show the newest group videos:",
                error.message
            );

            listenToGroupVideos(false);

            return;
        }

        console.error(
            "VitalStar group Reals error:",
            error
        );

        showToast(`Group videos failed: ${error?.code || error?.message}`);

        groupsLoaded = true;

        rebuildFeed();
    };

    try {

        const groupsQuery =
            newestFirst
                ? query(
                    collectionGroup(db, "posts"),
                    where("mediaType", "in", ["video", "video/mp4", "video/webm", "video/quicktime"]),
                    orderBy("createdAt", "desc"),
                    limit(100)
                )
                : query(
                    collectionGroup(db, "posts"),
                    limit(100)
                );

        groupsUnsubscribe =
            onSnapshot(
                groupsQuery,
                { includeMetadataChanges: true },
                async snapshot => {

                    // The first result can be cached normal posts only.
                    // Wait for the server's answer unless offline.
                    if (snapshot.metadata.fromCache && navigator.onLine) {
                        return;
                    }

                    const number = ++groupSnapshotNumber;
                    const found = [];

                    const seenGroupVideos =
                        new Set();

                    snapshot.forEach(
                        snap => {

                            const data =
                                snap.data();

                            if (
                                !isGroupVideo(
                                    data
                                )
                            ) {
                                return;
                            }

                            const path =
                                snap.ref.path.split("/");

                            const groupIndex =
                                path.indexOf(
                                    "groups"
                                );

                            const groupId =
                                groupIndex !== -1
                                    ? path[
                                        groupIndex + 1
                                    ]
                                    : "";

                            if (!groupId) {
                                return;
                            }

                            const uniqueKey =
                                `${groupId}_${snap.id}`;

                            if (
                                seenGroupVideos.has(
                                    uniqueKey
                                )
                            ) {
                                return;
                            }

                            seenGroupVideos.add(
                                uniqueKey
                            );

                            found.push(
                                normalizeGroupPost(
                                    snap.id,
                                    data,
                                    groupId
                                )
                            );
                        }
                    );

                    const visible =
                        await keepPublicGroups(found);

                    // A newer update arrived while we were checking
                    if (
                        number !== groupSnapshotNumber ||
                        destroyed
                    ) {
                        return;
                    }

                    groupPosts = visible.sort(
                        (a, b) =>
                            b.createdAt -
                            a.createdAt
                    );

                    groupsLoaded = true;

                    rebuildFeed();

                    await loadAllGroupInformation();
                },
                handleError
            );

    } catch (error) {

        handleError(error);
    }
}


// Private and unreadable groups stay out of the public feed
async function keepPublicGroups(videos) {

    const ids =
        [...new Set(videos.map(video => video.groupId))];

    await Promise.all(
        ids.map(async id => {

            if (groupPrivacy.has(id)) return;

            try {

                const snap =
                    await getDoc(doc(db, "groups", id));

                groupPrivacy.set(
                    id,
                    snap.exists() &&
                    snap.data().privacy !== "private"
                );

            } catch (error) {

                console.warn("Group privacy check failed:", error);
            }
        })
    );

    return videos.filter(
        video => groupPrivacy.get(video.groupId) === true
    );
}


// ============================================================
// REBUILD
// ============================================================

function rebuildFeed() {

    if (
        !container ||
        destroyed
    ) {
        return;
    }

    if (
        !normalLoaded ||
        !groupsLoaded
    ) {

        showLoading();

        return;
    }

    currentVideos =
        getMergedFeed();

    if (!currentVideos.length) {

        showEmpty();

        return;
    }

    renderFeed();
}


// ============================================================
// RENDER (keeps the videos already on screen)
// ============================================================

function renderFeed() {
    let feed = container.querySelector(".general-reals-feed");

    if (!feed) {
        disconnectObserver();
        container.innerHTML = "";
        feed = document.createElement("div");
        feed.className = "general-reals-feed";
        container.appendChild(feed);
        setupObserver();
    }

    const cards = new Map(
        [...feed.children].map(card => [card.dataset.id, card])
    );
    const fresh = new Map(currentVideos.map(video => [video.id, video]));
    const added = [];

    cards.forEach((card, id) => {
        const next = fresh.get(id);
        if (!next) {
            observer?.unobserve(card.querySelector(".reals-video"));
            releaseVideo(card.querySelector(".reals-video"));
            card.remove();
            return;
        }
        // Same object the buttons already use: refresh the counts only
        for (const key of ["likes", "comments", "reposts", "shares"]) {
            card.videoData[key] = next[key];
            const count = card.querySelector(`.${key.slice(0, -1)}-action .action-count`);
            if (count) {
                count.dataset.value = String(next[key]);
                count.textContent = formatCount(next[key]);
            }
        }
    });

    currentVideos.forEach(video => {
        if (cards.has(video.id)) return;
        const card = createVideoCard(video, 0);
        card.videoData = video;
        feed.appendChild(card); // new videos go to the end, so nothing jumps
        setupVideoBehavior(card);
        added.push(video);
    });

    [...feed.children].forEach((card, index) => {
        card.dataset.index = String(index);
    });

    added.forEach(video => {
        const element = feed.querySelector(`[data-id="${CSS.escape(video.id)}"] .reals-video`);
        if (observer) observer.observe(element);
        updateRealsLikeState(video);
        if (video.type === "post") {
        }
    });

    paintFollowButtons();

    if (!observer) {
        const first = feed.querySelector(".reals-video");
        if (first && !first.getAttribute("src")) {
            activateVideo(first);
            if (settings.autoplay) playVideo(first);
        }
    }
}


// ============================================================
// VIDEO CARD
// ============================================================

function createVideoCard(
    video,
    index
) {

    const card =
        document.createElement(
            "article"
        );

    card.className =
        "reals-video-card";

    card.dataset.index =
        String(index);

    card.dataset.id =
        video.id;


    const isGroup =
        video.type === "group";


    const name =
        isGroup
            ? (
                video.groupName ||
                "VitalStar Group"
            )
            : (
                video.creatorName ||
                "VitalStar User"
            );


    const photo =
        isGroup
            ? video.groupPhoto
            : video.creatorPhoto;


    const username =
        isGroup
            ? "Group"
            : (
                video.username
                    ? `@${video.username}`
                    : ""
            );


    const avatar =
        photo

            ? `
                <img
                    src="${escapeHTML(photo)}"
                    alt="${escapeHTML(name)}"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                >
            `

            : `
                <div class="default-avatar">
                    VS
                </div>
            `;


    card.innerHTML = `

        <video
            class="reals-video"
            data-src="${escapeHTML(video.video)}"
            playsinline
            webkit-playsinline
            ${settings.muted ? "muted" : ""}
            preload="none"
        ></video>

        <div class="video-buffering" role="status" aria-label="Loading video"></div>
        <button class="video-retry" type="button">Couldn’t load. Tap to retry</button>


        <div class="video-top-gradient"></div>
        <div class="video-bottom-gradient"></div>


        <button
            class="video-play-indicator"
            type="button"
            aria-label="Play or pause video"
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>


        <div
            class="video-progress-container"
            aria-label="Video progress"
        >

            <div class="video-progress-track">

                <div
                    class="video-progress-fill"
                ></div>

                <div
                    class="video-progress-thumb"
                ></div>

            </div>

        </div>


        <div class="video-actions">

            <button
                class="reals-action like-action"
                type="button"
                data-action="like"
                aria-label="Like"
            >

                <span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-4.9-8-10.6A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8 2.6C20 15.1 12 20 12 20z"/></svg></span>

                <span
                    class="action-count"
                    data-value="${video.likes}"
                >
                    ${formatCount(video.likes)}
                </span>

            </button>


            <button
                class="reals-action comment-action"
                type="button"
                data-action="comment"
                aria-label="Comments"
            >

                <span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-5A8.5 8.5 0 1 1 21 11.5z"/></svg></span>

                <span
                    class="action-count"
                    data-value="${video.comments}"
                >
                    ${formatCount(video.comments)}
                </span>

            </button>





            <button
                class="reals-action share-action"
                type="button"
                data-action="share"
                aria-label="Share"
            >

                <span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l7 6.5-7 6.5v-4C8 14 5 16 3 19c0-6 4-10 11-10.5z"/></svg></span>

                <span
                    class="action-count"
                    data-value="${video.shares}"
                >
                    ${formatCount(video.shares)}
                </span>

            </button>





            <button
                class="reals-action more-action"
                type="button"
                data-action="more"
                aria-label="More options"
            >

                <span class="action-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="dots" d="M5 12h.01M12 12h.01M19 12h.01"/></svg></span>

            </button>

        </div>


        <button class="actions-toggle" type="button" aria-label="Hide or show buttons">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>
        </button>

        <div class="sound-hint">Tap the video for sound</div>


        <div class="video-info">

            <div class="video-source-label">
                ${isGroup ? "Group" : "Post"}
            </div>


            <div class="creator-row">

                <button
                    class="creator-avatar"
                    type="button"
                    data-action="${
                        isGroup
                            ? "group"
                            : "profile"
                    }"
                >
                    ${avatar}
                </button>


                <div class="creator-details">

                    <button
                        class="creator-name-button"
                        type="button"
                        data-action="${
                            isGroup
                                ? "group"
                                : "profile"
                        }"
                    >

                        <span class="creator-name">
                            ${escapeHTML(name)}
                        </span>

                    </button>


                    ${
                        username
                            ? `
                                <div class="creator-username">
                                    ${escapeHTML(username)}
                                </div>
                            `
                            : ""
                    }

                </div>

                ${
                    !isGroup && video.creatorId
                        ? `<button class="follow-chip" type="button" data-action="follow" hidden></button>`
                        : ""
                }

            </div>


            ${
                video.text
                    ? `
                        <div class="video-caption">
                            ${escapeHTML(
                                video.text
                            )}
                        </div>
                    `
                    : ""
            }

        </div>
    `;


    // ========================================================
    // VIDEO PROGRESS
    // ========================================================

    const videoElement =
        card.querySelector(
            ".reals-video"
        );

    const progressContainer =
        card.querySelector(
            ".video-progress-container"
        );

    const progressTrack =
        card.querySelector(
            ".video-progress-track"
        );

    const progressFill =
        card.querySelector(
            ".video-progress-fill"
        );

    const progressThumb =
        card.querySelector(
            ".video-progress-thumb"
        );


    let draggingProgress = false;


    function updateProgress() {

        if (!videoElement) {
            return;
        }

        const duration =
            Number(videoElement.duration);

        if (
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            return;
        }

        const percent =
            Math.min(
                100,
                Math.max(
                    0,
                    (
                        videoElement.currentTime /
                        duration
                    ) * 100
                )
            );

        if (progressFill) {

            progressFill.style.width =
                `${percent}%`;
        }

        if (progressThumb) {

            progressThumb.style.left =
                `${percent}%`;
        }
    }


    function seekFromPointer(event) {

        if (
            !videoElement ||
            !progressTrack
        ) {
            return;
        }

        const duration =
            Number(videoElement.duration);

        if (
            !Number.isFinite(duration) ||
            duration <= 0
        ) {
            return;
        }

        const rect =
            progressTrack.getBoundingClientRect();

        if (!rect.width) {
            return;
        }

        let position =
            (
                event.clientX -
                rect.left
            ) / rect.width;

        position =
            Math.min(
                1,
                Math.max(
                    0,
                    position
                )
            );

        videoElement.currentTime =
            duration * position;

        updateProgress();
    }


    videoElement?.addEventListener(
        "timeupdate",
        updateProgress
    );


    videoElement?.addEventListener(
        "loadedmetadata",
        updateProgress
    );


    videoElement?.addEventListener(
        "durationchange",
        updateProgress
    );


    progressContainer?.addEventListener(
        "pointerdown",
        event => {

            event.preventDefault();
            event.stopPropagation();

            draggingProgress = true;

            progressContainer.setPointerCapture?.(
                event.pointerId
            );

            seekFromPointer(event);
        }
    );


    progressContainer?.addEventListener(
        "pointermove",
        event => {

            if (!draggingProgress) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            seekFromPointer(event);
        }
    );


    progressContainer?.addEventListener(
        "pointerup",
        event => {

            if (!draggingProgress) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            draggingProgress = false;

            try {

                progressContainer.releasePointerCapture?.(
                    event.pointerId
                );

            } catch {}
        }
    );


    progressContainer?.addEventListener(
        "pointercancel",
        event => {

            draggingProgress = false;

            try {

                progressContainer.releasePointerCapture?.(
                    event.pointerId
                );

            } catch {}
        }
    );


    // ========================================================
    // CARD ACTIONS
    // ========================================================

    card.addEventListener(
        "click",
        event => {

            if (
                event.target.closest(
                    ".video-progress-container"
                )
            ) {
                return;
            }

            const button =
                event.target.closest(
                    "[data-action]"
                );

            if (!button) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            handleAction(
                button.dataset.action,
                video,
                card
            );
        }
    );


    // ========================================================
    // PLAY BUTTON
    // ========================================================

    const playButton =
        card.querySelector(
            ".video-play-indicator"
        );


    playButton?.addEventListener(
        "click",
        event => {

            event.preventDefault();
            event.stopPropagation();

            if (!videoElement) return;

            if (videoElement.paused) {

                playVideo(
                    videoElement
                );

            } else {

                videoElement.pause();
            }
        }
    );


    return card;
}


// ============================================================
// ACTION HANDLER
// ============================================================

function handleAction(
    action,
    video,
    card
) {

    if (
        video.type === "group"
    ) {

        switch (action) {

                        case "comment":
            case "repost":
            case "share":

                showGroupOnlyMessage();

                return;


            case "group":

                openGroup(
                    video
                );

                return;


            case "mute":

                toggleMute(
                    video,
                    card
                );

                return;
        }
    }


    switch (action) {

        case "follow":

            toggleFollow(video);

            break;

        case "like":

            handleLike(
                video,
                card
            );

            break;

        case "comment":

            handleComment(
                video
            );

            break;

        case "repost":

            handleRepost(
                video,
                card
            );

            break;

        case "share":

            handleShare(
                video,
                card
            );

            break;

        case "mute":

            toggleMute(
                video,
                card
            );

            break;

        case "profile":

            openProfile(
                video
            );

            break;

        case "group":

            openGroup(
                video
            );

            break;

        case "more":

            showMoreMenu(video, card);

            break;
    }
}


// ============================================================
// GROUP ACTION MESSAGE
// ============================================================

function showGroupOnlyMessage() {

    showToast(
        "This action can only be taken inside the group."
    );
}


// ============================================================
// FOLLOW (same records as the profile and notifications pages)
// ============================================================

async function watchFollowing() {

    const run = followingRun;

    await auth.authStateReady();

    const user = auth.currentUser;

    // The feed may have been closed or reloaded while waiting
    if (!user || run !== followingRun) return;

    followingUnsubscribe = onSnapshot(
        collection(db, "users", user.uid, "following"),
        snapshot => {
            following = new Set(snapshot.docs.map(item => item.id));
            paintFollowButtons();
        },
        error => console.error("VitalStar follow list error:", error)
    );
}


function paintFollowButtons() {

    if (!container || !following) return;

    const me = auth.currentUser?.uid;

    container.querySelectorAll(".reals-video-card").forEach(card => {

        const button = card.querySelector(".follow-chip");
        const id = card.videoData?.creatorId;

        if (!button || !id) return;

        const isFollowing = following.has(id);

        button.hidden = id === me;
        button.disabled = followBusy.has(id);
        button.textContent = isFollowing ? "Following" : "Follow";
        button.classList.toggle("is-following", isFollowing);
        button.setAttribute("aria-pressed", String(isFollowing));
    });
}


async function toggleFollow(video) {

    const user = auth.currentUser;

    if (!user) {
        window.location.href = "../login.html";
        return;
    }

    const targetId = video.creatorId;

    if (!targetId || targetId === user.uid || followBusy.has(targetId)) return;

    followBusy.add(targetId);
    const was = following?.has(targetId);
    was ? following.delete(targetId) : following?.add(targetId);
    paintFollowButtons();

    const followingRef = doc(db, "users", user.uid, "following", targetId);
    const followerRef = doc(db, "users", targetId, "followers", user.uid);

    try {

        const nowFollowing = await runTransaction(db, async transaction => {

            const existing = await transaction.get(followingRef);
            const step = existing.exists() ? -1 : 1;

            if (existing.exists()) {
                transaction.delete(followingRef);
                transaction.delete(followerRef);
            } else {
                transaction.set(followingRef, { followedAt: serverTimestamp() });
                transaction.set(followerRef, { followedAt: serverTimestamp() });
            }

            transaction.update(doc(db, "users", user.uid), { followingCount: increment(step) });
            transaction.update(doc(db, "users", targetId), { followersCount: increment(step) });

            return step === 1;
        });

        if (nowFollowing) notifyFollow(targetId);

    } catch (error) {

        was ? following?.add(targetId) : following?.delete(targetId);
        console.error("VitalStar Reals follow error:", error);
        showToast("Unable to update follow.");

    } finally {

        followBusy.delete(targetId);
        paintFollowButtons();
    }
}


// One notification per follower, so following again adds no duplicates
async function notifyFollow(targetId) {

    try {

        const sender = await getCurrentUserData();

        await setDoc(doc(db, "notifications", `follow_${sender.uid}_${targetId}`), {
            receiverId: targetId,
            recipientId: targetId,
            senderId: sender.uid,
            senderName: sender.fullName,
            senderPhoto: sender.profilePicture,
            senderPhotoURL: sender.profilePicture,
            type: "follow",
            text: "started following you.",
            message: `${sender.fullName} started following you.`,
            read: false,
            createdAt: serverTimestamp()
        });

    } catch (error) {
        console.warn("VitalStar follow notification:", error);
    }
}


// ============================================================
// LIKE
// ============================================================

async function handleLike(video, card) {
    const user = auth.currentUser;
    if (!user) {
        window.location.href = "../login.html";
        return;
    }

    const button = card?.querySelector(".like-action");
    if (!video.originalId || !button || button.disabled) return;
    button.disabled = true;
    // Show the change at once, undo it if saving fails
    const wasLiked = button.classList.contains("liked");
    showLike(button, !wasLiked);

    const postRef = doc(db, "posts", video.originalId);
    const likeRef = doc(db, "postLikes", `${video.originalId}_${user.uid}`);

    try {
        if (video.type === "group") {
            await likeGroupVideo(video, button, user);
            return;
        }

        const liked = await runTransaction(db, async transaction => {
            const post = await transaction.get(postRef);
            if (!post.exists()) throw new Error("Post not found");
            const like = await transaction.get(likeRef);
            // Older likes made on the home page
            const old = await transaction.get(doc(db, "likes", `${video.originalId}_${user.uid}`));
            const records = [like, old].filter(item => item.exists());

            if (records.length) {
                records.forEach(item => transaction.delete(item.ref));
                transaction.update(postRef, { likes: increment(-records.length) });
                return false;
            }

            transaction.set(likeRef, {
                postId: video.originalId,
                uid: user.uid,
                createdAt: serverTimestamp()
            });
            transaction.update(postRef, { likes: increment(1) });
            return true;
        });

        if (liked === wasLiked) showLike(button, liked);

        if (liked) notifyOwner(video, "post_like", "liked your post.");
    } catch (error) {
        showLike(button, wasLiked);
        console.error("VitalStar Reals like error:", error);
        showToast("Unable to like this post.");
    } finally {
        button.disabled = false;
    }
}


// Same notification the comments page sends
async function notifyOwner(video, type, text) {
    try {
        await createNotification({
            receiverId: video.creatorId,
            sender: await getCurrentUserData(),
            type,
            postId: video.originalId,
            text
        });
    } catch (error) {
        console.warn("VitalStar notification error:", error);
    }
}


// Group likes, saved the same way group.html saves them
async function likeGroupVideo(video, button, user) {
    const path = ["groups", video.groupId, "posts", video.originalId];
    const postRef = doc(db, ...path);
    const likeRef = doc(db, ...path, "likes", user.uid);

    const member = await getDoc(doc(db, "groups", video.groupId, "members", user.uid));
    if (member.data()?.status !== "active") {
        showToast("Join this group to like posts.");
        showLike(button, !button.classList.contains("liked"));
        return;
    }

    const liked = await runTransaction(db, async transaction => {
        const like = await transaction.get(likeRef);
        if (like.exists()) {
            transaction.delete(likeRef);
            transaction.update(postRef, { likesCount: increment(-1) });
            return false;
        }
        transaction.set(likeRef, { uid: user.uid, likedAt: serverTimestamp() });
        transaction.update(postRef, { likesCount: increment(1) });
        return true;
    });

    if (liked !== button.classList.contains("liked")) showLike(button, liked);

    if (!liked || !video.creatorId || video.creatorId === user.uid) return;

    try {
        const profile = (await getDoc(doc(db, "users", user.uid))).data() || {};
        const name = profile.fullName || profile.displayName || profile.name || "VitalStar User";
        await addDoc(collection(db, "notifications"), {
            receiverId: video.creatorId,
            senderId: user.uid,
            senderName: name,
            senderPhotoURL: profile.photoURL || profile.profilePicture || "",
            senderPhoto: profile.photoURL || profile.profilePicture || "",
            text: "liked your post.",
            type: "group_post_like",
            message: `${name} liked your post.`,
            groupId: video.groupId,
            postId: video.originalId,
            commentId: null,
            read: false,
            createdAt: serverTimestamp()
        });
    } catch (error) {
        console.warn("VitalStar notification error:", error);
    }
}


function showLike(button, liked) {
    button.classList.toggle("liked", liked);
    const count = button.querySelector(".action-count");
    const next = Math.max(0, Number(count.dataset.value) + (liked ? 1 : -1));
    count.dataset.value = String(next);
    count.textContent = formatCount(next);
}


// ============================================================
// CURRENT USER
// ============================================================

async function getCurrentUserData() {

    const user =
        auth.currentUser;

    if (!user) {
        return null;
    }

    try {

        const snap =
            await getDoc(
                doc(
                    db,
                    "users",
                    user.uid
                )
            );

        if (!snap.exists()) {

            return {

                uid:
                    user.uid,

                username:
                    "username",

                fullName:
                    "VitalStar User",

                profilePicture:
                    ""
            };
        }

        const data =
            snap.data();

        return {

            uid:
                user.uid,

            username:
                data.username ||
                "username",

            fullName:
                data.fullName ||
                "VitalStar User",

            profilePicture:
                data.profilePicture ||
                ""
        };

    } catch {

        return {

            uid:
                user.uid,

            username:
                "username",

            fullName:
                "VitalStar User",

            profilePicture:
                ""
        };
    }
}


// ============================================================
// NOTIFICATION
// ============================================================

async function createNotification({
    receiverId,
    sender,
    type,
    postId,
    text
}) {

    if (
        !receiverId ||
        !sender ||
        receiverId === sender.uid
    ) {
        return;
    }

    await addDoc(
        collection(
            db,
            "notifications"
        ),
        {

            receiverId,

            senderId:
                sender.uid,

            senderName:
                sender.fullName,

            senderPhoto:
                sender.profilePicture,

            senderPhotoURL:
                sender.profilePicture,

            type,

            postId,

            text,

            message:
                `${sender.fullName} ${text}`,

            read:
                false,

            createdAt:
                serverTimestamp()
        }
    );
}


// ============================================================
// LIKE STATE
// ============================================================

async function updateRealsLikeState(
    video
) {

    const user =
        auth.currentUser;

    if (!user) return;

    try {

        const snap =
            await getDoc(
                video.type === "group"
                    ? doc(db, "groups", video.groupId, "posts", video.originalId, "likes", user.uid)
                    : doc(db, "postLikes", `${video.originalId}_${user.uid}`)
            );

        const card =
            container?.querySelector(
                `[data-id="${CSS.escape(video.id)}"]`
            );

        const button =
            card?.querySelector(
                ".like-action"
            );

        const icon =
            button?.querySelector(
                ".action-icon"
            );

        const old =
            video.type === "group"
                ? null
                : await getDoc(doc(db, "likes", `${video.originalId}_${user.uid}`));

        if (snap.exists() || old?.exists()) {

            button?.classList.add(
                "liked"
            );

        } else {

            button?.classList.remove(
                "liked"
            );
        }

    } catch (error) {

        console.warn(
            "Like state error:",
            error
        );
    }
}


// ============================================================
// REPOST STATE
// ============================================================

async function updateRealsRepostState(
    video
) {

    if (
        video.type !== "post"
    ) {
        return;
    }

    const user =
        auth.currentUser;

    if (!user) return;

    try {

        const snap =
            await getDoc(
                doc(
                    db,
                    "postReposts",
                    `${video.originalId}_${user.uid}`
                )
            );

        const card =
            container?.querySelector(
                `[data-id="${CSS.escape(video.id)}"]`
            );

        const button =
            card?.querySelector(
                ".repost-action"
            );

        const icon =
            button?.querySelector(
                ".action-icon"
            );

        if (snap.exists()) {

            button?.classList.add(
                "reposted"
            );

            if (icon) {
                icon.textContent = "⟳";
            }

        } else {

            button?.classList.remove(
                "reposted"
            );

            if (icon) {
                icon.textContent = "↻";
            }
        }

    } catch (error) {

        console.warn(
            "Repost state error:",
            error
        );
    }
}


// ============================================================
// COMMENT
// ============================================================

function handleComment(video) {

    if (
        video.type === "group"
    ) {

        showGroupOnlyMessage();

        return;
    }

    if (
        !video.originalId
    ) {
        return;
    }

    window.location.href =
        `../comments.html?postId=${
            encodeURIComponent(
                video.originalId
            )
        }`;
}


// ============================================================
// REPOST
// ============================================================

async function handleRepost(
    video,
    card
) {

    if (
        video.type === "group"
    ) {

        showGroupOnlyMessage();

        return;
    }

    const user =
        auth.currentUser;

    if (!user) {

        window.location.href =
            "../login.html";

        return;
    }

    const postId =
        video.originalId;

    if (!postId) return;

    const postRef =
        doc(
            db,
            "posts",
            postId
        );

    const repostRef =
        doc(
            db,
            "postReposts",
            `${postId}_${user.uid}`
        );

    const button =
        card?.querySelector(
            ".repost-action"
        );

    const count =
        button?.querySelector(
            ".action-count"
        );

    const icon =
        button?.querySelector(
            ".action-icon"
        );

    try {

        if (button) {
            button.disabled = true;
        }

        const repostSnap =
            await getDoc(
                repostRef
            );

        const postSnap =
            await getDoc(
                postRef
            );

        if (!postSnap.exists()) {

            showToast(
                "This post is no longer available."
            );

            return;
        }

        if (
            repostSnap.exists()
        ) {

            await deleteDoc(
                repostRef
            );

            await updateDoc(
                postRef,
                {
                    reposts:
                        increment(-1)
                }
            );

            const current =
                Number(
                    count?.dataset.value ??
                    video.reposts ??
                    0
                );

            const next =
                Math.max(
                    0,
                    current - 1
                );

            if (count) {

                count.dataset.value =
                    String(next);

                count.textContent =
                    formatCount(next);
            }

            video.reposts =
                next;

            button?.classList.remove(
                "reposted"
            );

            if (icon) {
                icon.textContent = "↻";
            }

            showToast(
                "Repost removed"
            );

        } else {

            await setDoc(
                repostRef,
                {
                    postId,

                    uid:
                        user.uid,

                    createdAt:
                        serverTimestamp()
                }
            );

            await updateDoc(
                postRef,
                {
                    reposts:
                        increment(1)
                }
            );

            const current =
                Number(
                    count?.dataset.value ??
                    video.reposts ??
                    0
                );

            const next =
                current + 1;

            if (count) {

                count.dataset.value =
                    String(next);

                count.textContent =
                    formatCount(next);
            }

            video.reposts =
                next;

            button?.classList.add(
                "reposted"
            );

            if (icon) {
                icon.textContent = "⟳";
            }

            showToast(
                "Post reposted"
            );

            const post =
                postSnap.data() || {};

            const receiverId =
                post.uid ||
                post.userId ||
                post.authorId ||
                post.createdBy ||
                "";

            if (
                receiverId &&
                receiverId !== user.uid
            ) {

                const sender =
                    await getCurrentUserData();

                await createNotification({

                    receiverId,

                    sender,

                    type:
                        "post_repost",

                    postId,

                    text:
                        "reposted your post."
                });
            }
        }

    } catch (error) {

        console.error(
            "VitalStar Reals repost error:",
            error
        );

        showToast(
            "Unable to repost this post."
        );

    } finally {

        if (button) {
            button.disabled = false;
        }
    }
}


// ============================================================
// SHARE
// ============================================================

async function handleShare(
    video,
    card
) {

    if (
        video.type === "group"
    ) {

        showGroupOnlyMessage();

        return;
    }

    if (
        !video.originalId
    ) {
        return;
    }

    const url =
        new URL(
            "../comments.html",
            window.location.href
        );

    url.searchParams.set(
        "postId",
        video.originalId
    );

    const shareUrl =
        url.toString();

    try {

        if (
            navigator.share
        ) {

            await navigator.share({

                title:
                    "VitalStar",

                text:
                    video.text ||
                    "Check out this post on VitalStar.",

                url:
                    shareUrl
            });

        } else if (
            navigator.clipboard
        ) {

            await navigator.clipboard.writeText(
                shareUrl
            );

            showToast(
                "Post link copied"
            );

        } else {

            showToast(
                "Share link ready"
            );
        }

        notifyOwner(video, "share", "shared your post.");


        await updateDoc(
            doc(
                db,
                "posts",
                video.originalId
            ),
            {
                shares:
                    increment(1)
            }
        );

    } catch (error) {

        if (
            error?.name !==
            "AbortError"
        ) {

            console.warn(
                "VitalStar share error:",
                error
            );
        }
    }
}


// ============================================================
// MUTE
// ============================================================

function toggleMute(
    video,
    card
) {

    const element =
        card?.querySelector(
            ".reals-video"
        );

    if (!element) return;

    element.muted =
        !element.muted;

    settings.muted =
        element.muted;

    localStorage.setItem(
        "vitalstar_reals_muted",
        String(settings.muted)
    );

    const icon =
        card.querySelector(
            ".mute-icon"
        );

    if (icon) {

        icon.textContent =
            element.muted
                ? "🔇"
                : "🔊";
    }

    document
        .querySelectorAll(
            ".reals-video"
        )
        .forEach(
            other => {

                other.muted =
                    settings.muted;
            }
        );
}


// ============================================================
// PROFILE
// ============================================================

function openProfile(video) {

    if (!video.creatorId) {
        return;
    }

    window.location.href =
        `../profile.html?uid=${
            encodeURIComponent(
                video.creatorId
            )
        }`;
}


// ============================================================
// GROUP PROFILE
// ============================================================

function openGroup(video) {

    if (
        !video.groupId
    ) {
        return;
    }

    window.location.href =
        `../group.html?id=${
            encodeURIComponent(
                video.groupId
            )
        }`;
}


// ============================================================
// MORE
// ============================================================

function showMoreMenu(video, card) {
    const menu = document.createElement("div");
    menu.className = "reals-menu";
    menu.innerHTML = `
        <div class="reals-sheet">
            <button type="button" data-item="report"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h11l-1.5 4L16 12H5"/></svg>Report</button>
            <button type="button" data-item="sound">${settings.muted
                ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16.5 9.5l5 5M21.5 9.5l-5 5"/></svg>'
                : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>'}Sound: ${settings.muted ? "Off" : "On"}</button>
            <button type="button" data-item="download"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>Download</button>
            <button type="button" data-item="eye"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>${container.classList.contains("hide-actions") ? "Show buttons" : "Hide buttons"}</button>
        </div>`;

    menu.addEventListener("click", event => {
        event.stopPropagation();
        const item = event.target.closest("[data-item]")?.dataset.item;

        // Tapping outside the list just closes it
        menu.remove();

        if (item === "report") reportVideo(video);
        if (item === "sound") setSound(card, settings.muted);
        if (item === "download") downloadVideo(video);
        // Same as tapping the eye
        if (item === "eye") card.querySelector(".actions-toggle").click();
    });

    card.appendChild(menu);
}


function setSound(card, on) {
    settings.muted = !on;
    localStorage.setItem("vitalstar_reals_muted", String(!on));
    document.querySelectorAll(".reals-video").forEach(element => {
        element.muted = !on;
    });
    card.classList.toggle("is-muted", !on);
}


// Same fields the Admin Panel reads
async function reportVideo(video) {
    const user = auth.currentUser;
    if (!user) {
        window.location.href = "../login.html";
        return;
    }

    const reason = prompt("Why are you reporting this video?")?.trim();
    if (!reason) return;

    const where = video.type === "group"
        ? `Group ID: ${video.groupId}\nPost ID: ${video.originalId}`
        : `Post ID: ${video.originalId}`;

    showToast("Sending report...");

    try {
        await addDoc(collection(db, "reports"), {
            uid: user.uid,
            email: user.email || "",
            category: "Abuse or inappropriate content",
            details: `${reason.slice(0, 3500)}\n\n${where}\n${video.video}`,
            status: "open",
            createdAt: serverTimestamp()
        });
        showToast("Report sent. Thank you.");
    } catch (error) {
        console.error("VitalStar Reals report error:", error);
        showToast("Unable to send report.");
    }
}


async function downloadVideo(video) {
    showToast("Downloading...");

    try {
        const response = await fetch(video.video);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement("a");
        link.href = url;
        link.download = `vitalstar-${video.originalId}.mp4`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
        console.error("VitalStar Reals download error:", error);
        showToast("Unable to download this video.");
    }
}


// ============================================================
// TOAST
// ============================================================

function showToast(message) {

    let toast =
        document.querySelector(
            ".vitalstar-reals-toast"
        );

    if (!toast) {

        toast =
            document.createElement(
                "div"
            );

        toast.className =
            "vitalstar-reals-toast";

        document.body.appendChild(
            toast
        );
    }

    toast.textContent =
        message;

    toast.classList.add(
        "show"
    );

    clearTimeout(
        toast._timer
    );

    toast._timer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "show"
                );

            },
            2400
        );
}


// ============================================================
// SETTINGS CHANGE
// ============================================================

export function onSettingChange(
    newSettings = {}
) {

    settings = {
        ...settings,
        ...newSettings
    };

    localStorage.setItem(
        "vitalstar_reals_autoplay",
        String(settings.autoplay)
    );

    localStorage.setItem(
        "vitalstar_reals_muted",
        String(settings.muted)
    );

    localStorage.setItem(
        "vitalstar_reals_dataSaver",
        String(settings.dataSaver)
    );

    if (!container) {
        return;
    }

    container
        .querySelectorAll(
            ".reals-video"
        )
        .forEach(
            video => {

                video.muted =
                    settings.muted;

                            }
        );
}


// ============================================================
// LOAD ONLY WHAT IS NEEDED
// ============================================================

function attachSource(video, preload) {
    video.preload = preload;
    if (!video.getAttribute("src")) {
        video.src = video.dataset.src;
    }
}

function releaseVideo(video) {
    if (!video?.getAttribute("src")) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.closest(".reals-video-card")?.classList.remove("is-buffering", "has-error");
}

function activateVideo(video) {
    const cards = [...video.closest(".general-reals-feed").children];
    const current = cards.indexOf(video.closest(".reals-video-card"));

    cards.forEach((card, index) => {
        const element = card.querySelector(".reals-video");
        if (index === current) {
            attachSource(element, "auto");
        } else if (index === current + 1) {
            attachSource(element, settings.dataSaver ? "metadata" : "auto");
        } else if (Math.abs(index - current) > 1) {
            releaseVideo(element);
        }
    });
}


// ============================================================
// VIDEO BEHAVIOR
// ============================================================

function shortenCaption(caption, text) {
    const words = String(text).trim().split(/\s+/);
    // Stop at 20 words or 120 characters, whichever comes first
    const full = words.join(" ");
    const chars = Array.from(full); // keeps emoji whole
    let short = words.slice(0, 20).join(" ");
    if (Array.from(short).length > 120) short = chars.slice(0, 120).join("");
    const long = short.length < full.length;
    let open = false;

    const paint = () => {
        caption.textContent = long && !open
            ? `${short.replace(/[,.;:\s]+$/, "")}... `
            : `${full} `;

        if (long) {
            const more = document.createElement("b");
            more.textContent = open ? "less" : "more";
            caption.appendChild(more);
        }

        caption.classList.toggle("open", open);
    };

    caption.addEventListener("click", () => {
        if (!long) return;
        open = !open;
        paint();
    });

    paint();
}


function setupVideoBehavior(card) {
    const video = card.querySelector(".reals-video");
    const on = (events, handler) =>
        events.split(" ").forEach(name => video.addEventListener(name, handler));
    const buffering = value => card.classList.toggle("is-buffering", value);

    on("loadstart waiting", () => {
        card.classList.remove("has-error");
        buffering(Boolean(video.getAttribute("src")));
    });
    on("playing canplay pause", () => buffering(false));
    on("loadedmetadata suspend", () => { if (video.paused) buffering(false); });
    on("error", () => {
        if (!video.getAttribute("src")) return;
        buffering(false);
        card.classList.add("has-error");
    });
    on("play", () => {
        card.classList.add("is-playing");
        updatePlayIndicator(card, true);
    });
    on("pause", () => {
        card.classList.remove("is-playing");
        updatePlayIndicator(card, false);
    });
    on("click", event => {
        event.stopPropagation();
        if (video.muted) {
            settings.muted = false;
            localStorage.setItem("vitalstar_reals_muted", "false");
            video.muted = false;
            if (video.paused) playVideo(video);
        } else if (video.paused) playVideo(video);
        else video.pause();
    });

    on("volumechange play", () => card.classList.toggle("is-muted", video.muted));

    // Long captions show 20 words, then "more"
    const caption = card.querySelector(".video-caption");
    if (caption) shortenCaption(caption, card.videoData.text);

    card.querySelector(".actions-toggle").addEventListener("click", event => {
        event.stopPropagation();
        const hidden = container.classList.toggle("hide-actions");
        localStorage.setItem("vitalstar_reals_hideActions", String(hidden));
    });

    card.querySelector(".video-retry").addEventListener("click", event => {
        event.stopPropagation();
        card.classList.remove("has-error");
        video.load();
        playVideo(video);
    });
}


// ============================================================
// PLAY INDICATOR
// ============================================================

function updatePlayIndicator(
    card,
    playing
) {

    if (!card) return;

    const button =
        card.querySelector(
            ".video-play-indicator"
        );

    if (!button) return;

    if (playing) {

        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>';

        button.classList.add(
            "playing"
        );

    } else {

        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

        button.classList.remove(
            "playing"
        );
    }
}


// ============================================================
// OBSERVER
// ============================================================

function setupObserver() {
    if (!("IntersectionObserver" in window)) return;

    observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                const video = entry.target;
                if (entry.isIntersecting && entry.intersectionRatio >= .65) {
                    activateVideo(video);
                    if (settings.autoplay) playVideo(video);
                } else {
                    video.pause();
                }
            });
        },
        { threshold: [0, .65] }
    );
}


// ============================================================
// PLAY VIDEO
// ============================================================

function playVideo(video) {

    if (!video) return;

    activateVideo(video);

    document
        .querySelectorAll(
            ".reals-video"
        )
        .forEach(
            other => {

                if (
                    other !== video
                ) {

                    other.pause();
                }
            }
        );

    video.muted =
        settings.muted;

    const promise =
        video.play();

    if (
        promise &&
        typeof promise.catch ===
            "function"
    ) {

        promise.catch(error => {
            // Phone blocked sound: play silently until the viewer taps
            if (error?.name === "NotAllowedError") {
                video.muted = true;
                video.play().catch(() => {});
            }
        });
    }
}


// ============================================================
// CLEANUP
// ============================================================

function cleanupListeners() {

    followingRun++;
    followingUnsubscribe?.();
    followingUnsubscribe = null;
    following = null;

    if (
        typeof normalUnsubscribe ===
        "function"
    ) {

        normalUnsubscribe();

        normalUnsubscribe =
            null;
    }

    if (
        typeof groupsUnsubscribe ===
        "function"
    ) {

        groupsUnsubscribe();

        groupsUnsubscribe =
            null;
    }

    disconnectObserver();
}


function disconnectObserver() {

    if (observer) {

        observer.disconnect();

        observer = null;
    }
}


export function destroyGeneralVids() {

    destroyed = true;

    cleanupListeners();

    normalPosts = [];
    groupPosts = [];
    currentVideos = [];

    if (container) {
        container.querySelectorAll(".reals-video").forEach(releaseVideo);
        container.innerHTML = "";
    }

    container = null;
}


// ============================================================
// COUNT FORMAT
// ============================================================

function formatCount(number) {

    number =
        Number(number) || 0;

    if (number >= 1000000) {

        return (
            (number / 1000000)
                .toFixed(1)
                .replace(".0", "")
            + "M"
        );
    }

    if (number >= 1000) {

        return (
            (number / 1000)
                .toFixed(1)
                .replace(".0", "")
            + "K"
        );
    }

    return String(number);
}


// ============================================================
// STYLES
// ============================================================

function addStyles() {

    if (
        document.getElementById(
            "vitalstar-general-reals-styles"
        )
    ) {
        return;
    }

    const style =
        document.createElement(
            "style"
        );

    style.id =
        "vitalstar-general-reals-styles";

    style.textContent = `

        /* ====================================================
           GLOBAL FEED RESET
           Removes the empty space below the video
           ==================================================== */

        .general-reals-feed {

            width:100%;

            height:100%;

            min-height:100%;

            margin:0;

            padding:0;

            overflow-y:auto;

            overflow-x:hidden;

            scroll-snap-type:y mandatory;

            scroll-behavior:smooth;

            background:#050914;

            scrollbar-width:none;

            box-sizing:border-box;

            overscroll-behavior-y:contain;
        }


        .general-reals-feed::-webkit-scrollbar {

            display:none;
        }


        /* ====================================================
           VIDEO CARD
           FULL SCREEN
           ==================================================== */

        .reals-video-card {

            position:relative;

            width:100%;

            height:100dvh;

            min-height:100dvh;

            max-height:100dvh;

            margin:0;

            padding:0;

            overflow:hidden;

            background:#050914;

            border-radius:0;

            scroll-snap-align:start;

            scroll-snap-stop:always;

            box-sizing:border-box;

            flex-shrink:0;
        }


        /* ====================================================
           VIDEO
           ==================================================== */

        .reals-video {

            position:absolute;

            inset:0;

            width:100%;

            height:100%;

            object-fit:cover;

            background:#050914;

            display:block;

            margin:0;

            padding:0;
        }


        /* ====================================================
           TOP GRADIENT
           ==================================================== */

        .video-top-gradient {

            position:absolute;

            top:0;

            left:0;

            right:0;

            height:16%;

            pointer-events:none;

            background:
                linear-gradient(
                    to bottom,
                    rgba(0,0,0,.48),
                    transparent
                );
        }


        /* ====================================================
           BOTTOM GRADIENT
           ==================================================== */

        .video-bottom-gradient {

            position:absolute;

            left:0;

            right:0;

            bottom:0;

            height:42%;

            pointer-events:none;

            background:
                linear-gradient(
                    to top,
                    rgba(0,0,0,.78),
                    rgba(0,0,0,.28),
                    transparent
                );
        }


        /* ====================================================
           LARGE PLAY BUTTON
           ==================================================== */

        .video-play-indicator {

            position:absolute;

            top:50%;

            left:50%;

            transform:
                translate(-50%,-50%);

            width:88px;

            height:88px;

            border:0;

            border-radius:50%;

            background:
                rgba(5,9,20,.68);

            color:white;

            font-size:42px;

            font-weight:500;

            display:flex;

            align-items:center;

            justify-content:center;

            padding-left:6px;

            cursor:pointer;

            z-index:12;

            opacity:0;

            pointer-events:none;

            backdrop-filter:blur(5px);

            box-shadow:
                0 5px 25px
                rgba(0,0,0,.35);

            transition:
                opacity .18s ease,
                transform .18s ease;
        }


        .reals-video-card:not(.is-playing)
        .video-play-indicator {

            opacity:.9;

            pointer-events:auto;
        }


        .video-play-indicator.playing {

            opacity:0;

            pointer-events:none;
        }


        .reals-video-card:hover
        .video-play-indicator {

            transform:
                translate(-50%,-50%)
                scale(1.05);
        }


        /* ====================================================
           PROGRESS BAR
           ==================================================== */

        .video-progress-container {

            position:absolute;

            left:0;

            right:0;

            bottom:0;

            height:24px;

            z-index:15;

            display:flex;

            align-items:flex-end;

            padding:0 0 5px;

            cursor:pointer;

            touch-action:none;

            pointer-events:auto;
        }


        .video-progress-track {

            position:relative;

            width:100%;

            height:3px;

            background:
                rgba(255,255,255,.42);

            overflow:visible;
        }


        .video-progress-fill {

            position:absolute;

            left:0;

            top:0;

            width:0%;

            height:100%;

            background:#ffffff;
        }


        .video-progress-thumb {

            position:absolute;

            top:50%;

            left:0%;

            width:9px;

            height:9px;

            border-radius:50%;

            background:#ffffff;

            transform:
                translate(-50%,-50%);

            box-shadow:
                0 1px 5px
                rgba(0,0,0,.35);

            transition:
                width .12s ease,
                height .12s ease;
        }


        .video-progress-container:hover
        .video-progress-thumb {

            width:13px;

            height:13px;
        }


        .video-progress-container:active
        .video-progress-thumb {

            width:15px;

            height:15px;
        }


        /* ====================================================
           ACTION BUTTONS
           ==================================================== */

        .video-actions {

            position:absolute;

            right:7px;

            bottom:74px;

            z-index:20;

            display:flex;

            flex-direction:column;

            align-items:center;

            gap:10px;
        }


        .reals-action {

            width:44px;

            min-height:44px;

            padding:2px;

            border:0;

            background:transparent;

            color:white;

            display:flex;

            flex-direction:column;

            align-items:center;

            justify-content:center;

            gap:3px;

            cursor:pointer;

            -webkit-tap-highlight-color:transparent;

            transition:
                transform .12s ease;
        }


        .reals-action:active {

            transform:
                scale(.86);
        }


        .reals-action:disabled {

            opacity:.6;

            cursor:wait;
        }


        .action-icon {

            width:32px;

            height:32px;

            display:flex;

            align-items:center;

            justify-content:center;

            color:#ffffff;

            font-size:29px;

            line-height:1;

            font-weight:600;

            text-shadow:
                0 2px 7px
                rgba(0,0,0,.65);

            filter:
                drop-shadow(
                    0 2px 4px
                    rgba(0,0,0,.45)
                );
        }


        .action-count {

            color:#ffffff;

            font-size:9px;

            font-weight:700;

            line-height:1;

            text-shadow:
                0 1px 5px
                rgba(0,0,0,.75);
        }


        /* ====================================================
           HEART
           ==================================================== */

        .tiktok-heart-icon {

            font-family:
                Arial,
                sans-serif;

            font-size:34px;

            font-weight:400;

            transform:
                translateY(-1px);
        }


        .like-action.liked
        .tiktok-heart-icon {

            color:#ff315f;

            transform:
                scale(1.08);
        }


        /* ====================================================
           COMMENT
           ==================================================== */

        .tiktok-comment-icon {

            position:relative;

            width:28px;

            height:24px;

            border:2.5px solid #ffffff;

            border-radius:50%;

            box-sizing:border-box;
        }


        .tiktok-comment-icon::after {

            content:"";

            position:absolute;

            left:3px;

            bottom:-6px;

            width:8px;

            height:8px;

            border-left:2.5px solid #ffffff;

            border-bottom:2.5px solid #ffffff;

            transform:
                skew(-25deg)
                rotate(-10deg);

            background:transparent;
        }


        .tiktok-comment-icon span {

            width:4px;

            height:4px;

            border-radius:50%;

            background:#ffffff;

            box-shadow:
                7px 0 0 #ffffff,
                14px 0 0 #ffffff;
        }


        /* ====================================================
           REPOST
           ==================================================== */

        .tiktok-repost-icon {

            font-size:34px;

            font-weight:400;
        }


        .repost-action.reposted
        .tiktok-repost-icon {

            color:#60a5fa;

            transform:
                scale(1.08);
        }


        /* ====================================================
           SHARE
           ==================================================== */

        .tiktok-share-icon {

            font-size:34px;

            font-weight:500;

            transform:
                translate(1px,-1px);
        }


        /* ====================================================
           MORE
           ==================================================== */

        .tiktok-more-icon {

            font-size:29px;

            letter-spacing:1px;

            font-weight:900;
        }


        /* ====================================================
           MUTE
           ==================================================== */

        .mute-icon {

            font-size:21px;

            filter:
                drop-shadow(
                    0 2px 4px
                    rgba(0,0,0,.55)
                );
        }


        /* ====================================================
           VIDEO INFORMATION
           ==================================================== */

        .video-info {

            position:absolute;

            left:13px;

            right:72px;

            bottom:20px;

            z-index:5;
        }


        .video-source-label {

            display:inline-flex;

            margin-bottom:7px;

            padding:4px 8px;

            border-radius:13px;

            background:
                rgba(8,15,35,.78);

            border:1px solid
                rgba(100,150,255,.22);

            color:#e9efff;

            font-size:9px;

            font-weight:650;
        }


        .creator-row {

            display:flex;

            align-items:center;

            gap:8px;
        }


        .creator-avatar {

            width:38px;

            height:38px;

            padding:0;

            border:1px solid
                rgba(255,255,255,.28);

            border-radius:50%;

            overflow:hidden;

            background:#101a35;

            flex-shrink:0;

            cursor:pointer;
        }


        .creator-avatar img {

            width:100%;

            height:100%;

            object-fit:cover;

            display:block;
        }


        .default-avatar {

            width:100%;

            height:100%;

            display:flex;

            align-items:center;

            justify-content:center;

            background:
                linear-gradient(
                    135deg,
                    #1d4ed8,
                    #6d28d9
                );

            color:white;

            font-weight:800;

            font-size:12px;
        }


        .creator-details {

            min-width:0;

            flex:1;
        }


        .creator-name-button {

            display:inline-flex;

            padding:0;

            border:0;

            background:transparent;

            color:white;

            cursor:pointer;

            text-align:left;
        }


        .creator-name {

            color:white;

            font-size:13px;

            font-weight:650;

            white-space:nowrap;

            overflow:hidden;

            text-overflow:ellipsis;
        }


        .creator-username {

            margin-top:1px;

            color:
                rgba(255,255,255,.68);

            font-size:10px;
        }


        .video-caption {

            margin-top:7px;

            color:
                rgba(255,255,255,.91);

            font-size:12.5px;

            line-height:1.38;

            word-break:break-word;
        }


        /* ====================================================
           LOADING / EMPTY / ERROR
           ==================================================== */

        .general-loading,
        .general-empty,
        .general-error {

            width:100%;

            height:100dvh;

            min-height:100dvh;

            margin:0;

            padding:20px;

            display:flex;

            flex-direction:column;

            align-items:center;

            justify-content:center;

            text-align:center;

            background:#050914;

            color:white;

            box-sizing:border-box;
        }


        .vs-loader {

            position:relative;

            width:68px;

            height:68px;

            display:flex;

            align-items:center;

            justify-content:center;
        }


        .vs-ring {

            position:absolute;

            inset:0;

            border-radius:50%;

            border:3px solid
                rgba(255,255,255,.10);

            border-top-color:#3b82f6;

            border-right-color:#8b5cf6;

            animation:
                vitalstarSpin
                1s linear infinite;
        }


        .vs-logo {

            width:42px;

            height:42px;

            border-radius:50%;

            display:flex;

            align-items:center;

            justify-content:center;

            background:
                linear-gradient(
                    135deg,
                    #123b8f,
                    #54209a
                );

            color:white;

            font-size:13px;

            font-weight:900;
        }


        .vs-loading-title {

            margin-top:18px;

            font-size:15px;

            font-weight:650;
        }


        .vs-loading-text {

            margin-top:6px;

            color:
                rgba(255,255,255,.52);

            font-size:11px;
        }


        .empty-icon,
        .error-icon {

            width:56px;

            height:56px;

            border-radius:50%;

            display:flex;

            align-items:center;

            justify-content:center;

            background:#101a35;

            border:1px solid
                rgba(100,150,255,.22);

            font-size:21px;

            font-weight:750;
        }


        .empty-title,
        .error-title {

            margin-top:15px;

            font-size:17px;

            font-weight:750;
        }


        .empty-text,
        .error-message {

            margin-top:7px;

            max-width:300px;

            color:
                rgba(255,255,255,.56);

            font-size:12px;

            line-height:1.45;
        }


        .retry-button {

            margin-top:17px;

            padding:9px 18px;

            border:0;

            border-radius:20px;

            background:
                linear-gradient(
                    135deg,
                    #2563eb,
                    #6d28d9
                );

            color:white;

            font-size:12px;

            font-weight:650;
        }


        /* ====================================================
           TOAST
           ==================================================== */

        .vitalstar-reals-toast {

            position:fixed;

            left:50%;

            bottom:24px;

            transform:
                translate(-50%,20px);

            z-index:99999;

            padding:10px 15px;

            border-radius:20px;

            background:
                rgba(10,17,36,.96);

            border:1px solid
                rgba(100,150,255,.25);

            color:white;

            font-size:12px;

            opacity:0;

            pointer-events:none;

            transition:
                opacity .2s ease,
                transform .2s ease;

            max-width:85vw;

            text-align:center;
        }


        .vitalstar-reals-toast.show {

            opacity:1;

            transform:
                translate(-50%,0);
        }


        .video-buffering {
            position:absolute; top:50%; left:50%; z-index:13;
            width:52px; height:52px; margin:-26px 0 0 -26px;
            border:4px solid rgba(255,255,255,.25); border-top-color:#fff; border-radius:50%;
            opacity:0; pointer-events:none;
        }
        .is-buffering .video-buffering {
            opacity:1; animation:vitalstarSpin .8s linear infinite;
        }
        .reals-video-card.is-buffering .video-play-indicator,
        .reals-video-card.has-error .video-play-indicator {
            opacity:0; pointer-events:none;
        }
        .video-retry {
            display:none; position:absolute; top:50%; left:50%; z-index:14;
            transform:translate(-50%,-50%); white-space:nowrap;
            padding:12px 18px; border:0; border-radius:22px;
            background:rgba(5,9,20,.85); color:#fff; font-size:13px;
        }
        .has-error .video-retry { display:block; }

        /* ====================================================
           ANIMATION
           ==================================================== */

        @keyframes vitalstarSpin {

            to {
                transform:rotate(360deg);
            }
        }


        /* ====================================================
           MOBILE
           ==================================================== */

        @media(max-width:480px) {

            .general-reals-feed {

                width:100%;

                height:100dvh;

                min-height:100dvh;

                padding:0;

                margin:0;

                overflow-y:auto;

                scroll-snap-type:y mandatory;
            }


            .reals-video-card {

                width:100%;

                height:100dvh;

                min-height:100dvh;

                max-height:100dvh;

                margin:0;

                padding:0;

                border-radius:0;

                scroll-snap-align:start;
            }


            .video-info {

                left:11px;

                right:68px;

                bottom:18px;
            }


            .video-actions {

                right:5px;

                bottom:70px;

                gap:7px;
            }


            .reals-action {

                width:40px;

                min-height:40px;
            }


            .action-icon {

                width:30px;

                height:30px;

                font-size:27px;
            }


            .tiktok-heart-icon {

                font-size:32px;
            }


            .tiktok-comment-icon {

                width:27px;

                height:23px;
            }


            .action-count {

                font-size:8px;
            }


            .creator-avatar {

                width:36px;

                height:36px;
            }


            .creator-name {

                font-size:12.5px;
            }


            .video-caption {

                font-size:12px;
            }


            .video-play-indicator {

                width:82px;

                height:82px;

                font-size:39px;
            }


            .video-progress-container {

                height:24px;

                padding-bottom:5px;
            }
        }


        /* ====================================================
           VERY SMALL PHONES
           ==================================================== */

        @media(max-height:650px) {

            .video-actions {

                bottom:62px;

                gap:4px;
            }


            .video-info {

                bottom:14px;
            }


            .reals-action {

                min-height:36px;

                width:38px;
            }


            .action-icon {

                width:27px;

                height:27px;

                font-size:25px;
            }
        }


        /* ====================================================
           SAFE AREA
           ==================================================== */

        @supports (
            padding-bottom:
            env(safe-area-inset-bottom)
        ) {

            .video-info {

                bottom:
                    calc(
                        18px +
                        env(safe-area-inset-bottom)
                    );
            }


            .video-actions {

                bottom:
                    calc(
                        70px +
                        env(safe-area-inset-bottom)
                    );
            }
        }

        /* Clean line icons */
        .action-icon svg, .actions-toggle svg {
            width:30px; height:30px; fill:none; stroke:#fff; stroke-width:1.8;
            stroke-linecap:round; stroke-linejoin:round;
            filter:drop-shadow(0 1px 3px rgba(0,0,0,.6));
        }
        .action-icon .dots { stroke-width:3.5; }
        .action-count { font-size:12px; }
        .liked .action-icon svg { fill:#ff315f; stroke:#ff315f; }
        .video-actions { gap:14px; bottom:calc(70px + env(safe-area-inset-bottom)); }
        .hide-actions .video-actions { display:none; }
        .actions-toggle {
            position:absolute; right:7px; bottom:calc(20px + env(safe-area-inset-bottom));
            z-index:20; width:44px; height:44px; border:0; background:transparent;
            display:flex; align-items:center; justify-content:center; cursor:pointer;
        }
        .hide-actions .actions-toggle { opacity:.55; }
        .sound-hint {
            display:none; position:absolute; left:50%; transform:translateX(-50%);
            top:calc(20px + env(safe-area-inset-top)); z-index:14; pointer-events:none;
            white-space:nowrap; padding:7px 12px; border-radius:16px;
            background:rgba(0,0,0,.6); color:#fff; font-size:12px;
        }
        .reals-video-card.is-muted.is-playing .sound-hint { display:block; }

        /* Follow button beside the creator's name */
        .creator-row .creator-details { flex:0 1 auto; }
        .follow-chip {
            flex-shrink:0; min-height:30px; padding:5px 14px; border-radius:16px;
            border:1px solid #fff; background:#2563eb; color:#fff;
            font-size:12px; font-weight:700; cursor:pointer;
        }
        .follow-chip.is-following { background:rgba(0,0,0,.45); border-color:rgba(255,255,255,.55); }
        .follow-chip:disabled { opacity:.6; }
        .follow-chip[hidden] { display:none; }

    
        /* Bigger text, quicker taps */
        .video-source-label { font-size:12px; }
        .creator-name { font-size:16px !important; }
        .creator-username { font-size:13px; }
        .video-caption { font-size:15px !important; }
        .action-count { font-size:14px !important; }
        .follow-chip { font-size:14px; }
        .reals-video-card button { touch-action:manipulation; }
        .like-action:disabled, .follow-chip:disabled { opacity:1; }

        /* Three dot menu */
        .reals-menu {
            position:absolute; inset:0; z-index:30; display:flex; align-items:flex-end;
            background:rgba(0,0,0,.45);
        }
        .reals-sheet {
            width:100%; padding:8px 8px calc(12px + env(safe-area-inset-bottom));
            border-radius:18px 18px 0 0; background:#101a35;
        }
        .reals-sheet button {
            width:100%; padding:16px; border:0; background:transparent;
            color:#fff; font-size:16px; font-weight:700; text-align:left;
        }

        /* Reels-style layout */
        .video-source-label { display:none; }
        .video-info { left:12px; right:68px; bottom:calc(20px + env(safe-area-inset-bottom)); }
        .video-actions { right:8px; gap:16px; bottom:calc(14px + env(safe-area-inset-bottom)); }
        .actions-toggle { top:calc(14px + env(safe-area-inset-top)); bottom:auto; }
        .creator-row { gap:10px; }
        .creator-avatar { width:44px; height:44px; }
        .follow-chip, .follow-chip.is-following {
            background:transparent; border:1px solid rgba(255,255,255,.55); border-radius:10px;
        }
        .video-caption {
            margin-top:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;
        }
        .video-caption.open { white-space:normal; max-height:35vh; overflow-y:auto; }

        /* Larger text */
        .creator-name { font-size:19px !important; }
        .creator-username { font-size:16px; }
        .video-caption { font-size:18px !important; }
        .action-count { font-size:17px !important; }
        .follow-chip { font-size:17px; min-height:38px; }
        .reals-sheet button { font-size:19px; }
        .sound-hint, .vitalstar-reals-toast, .video-retry { font-size:16px; }

        /* Caption shows 20 words before "more" */
        .video-caption { white-space:normal; overflow-wrap:anywhere; }
        .video-caption.open { max-height:35vh; overflow-y:auto; }

        /* Line icons */
        .reals-sheet button { display:flex; align-items:center; gap:16px; }
        .reals-sheet svg {
            width:26px; height:26px; flex-shrink:0; fill:none; stroke:#fff;
            stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round;
        }
        .video-play-indicator { padding-left:0; }
        .video-play-indicator svg { width:40px; height:40px; fill:#fff; }

        /* Every tap shows a response at once */
        .reals-video-card, .reals-video-card * { -webkit-tap-highlight-color:transparent; }
        .reals-video-card button, .reals-video, .video-caption { touch-action:manipulation; }
        .reals-video-card button:active { opacity:.5; }
`;

    document.head.appendChild(
        style
    );
}


// ============================================================
// DEFAULT EXPORT
// ============================================================

export default {

    init,

    initGeneralVids,

    onSettingChange,

    destroyGeneralVids

};
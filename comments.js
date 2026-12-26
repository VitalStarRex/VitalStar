// ============================================================
// VITALSTAR — COMMENTS.JS
// Navy + Glowing Blue Theme
// Posts / Comments / Likes / Replies / Shares / Notifications
// Firebase v10.12.2
// ============================================================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp,
    doc,
    getDoc,
    updateDoc,
    increment,
    deleteDoc,
    setDoc,
    runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// ============================================================
// VITALSTAR NAVY / BLUE THEME
// ============================================================

const VS_THEME = `
<style>

/* Colours come from the site theme; the second value is a light backup */

#postContainer, #commentList {
    width: min(700px, 94%);
    margin-left: auto;
    margin-right: auto;
}

.comment, .post-preview, .reply, #commentingIndicator {
    background: var(--vs-card, #fff) !important;
    color: var(--vs-text, #141a33) !important;
    border: 1px solid var(--vs-line, rgba(90,130,255,.2)) !important;
    border-radius: 16px !important;
    box-shadow: none !important;
}

.comment-header, .comment-header b, .comment a, .comment-text,
.reply b, .reply p {
    color: var(--vs-text, #141a33) !important;
}

.comment-header small, .reply small {
    color: var(--vs-dim, #65708f) !important;
}

.comment-avatar {
    background: var(--vs-chip, #eef1fa) !important;
    border: 2px solid var(--vs-purple, #4d8dff);
}

.comment-text { line-height: 1.55; }

.comment-photo { max-width: 100%; border-radius: 14px; }

.comment-actions, .post-actions {
    border-top: 1px solid var(--vs-line, rgba(90,130,255,.2));
    margin-top: 12px;
    padding-top: 8px;
}

.comment-actions button, .post-actions button {
    background: transparent !important;
    border: 0;
    color: var(--vs-dim, #65708f) !important;
    cursor: pointer;
}

.reply {
    margin: 8px 0 0 35px;
    padding: 10px;
    border-left: 3px solid var(--vs-purple, #4d8dff) !important;
}

[id^="replyBox-"] { margin-top: 8px; }

[id^="replyBox-"] input, #commentText {
    background: var(--vs-input, #fff) !important;
    color: var(--vs-text, #141a33) !important;
    border: 1px solid var(--vs-line, rgba(90,130,255,.35)) !important;
    border-radius: 18px !important;
}

[id^="replyBox-"] button, #sendCommentBtn {
    background: #2563eb !important;
    color: #fff !important;
    border: 0 !important;
    border-radius: 14px !important;
}

#commentingIndicator { text-align: center; padding: 10px 14px; }

.post-preview { position: relative; }
.post-preview .comment-header { padding-right: 42px; }

#postMenuBtn {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 40px;
    height: 36px;
    border: 0;
    background: transparent;
    color: var(--vs-dim, #65708f);
    font-size: 24px;
    cursor: pointer;
}

.post-options {
    position: absolute;
    top: 46px;
    right: 10px;
    z-index: 5;
    min-width: 170px;
    padding: 6px;
    border-radius: 14px;
    background: var(--vs-card, #fff);
    border: 1px solid var(--vs-line, rgba(90,130,255,.2));
    box-shadow: 0 10px 28px rgba(0,0,0,.2);
}

.post-options button {
    display: block;
    width: 100%;
    padding: 11px 12px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--vs-text, #141a33);
    font-size: 14px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
}

.post-options button.danger { color: #e0294a; }

</style>
`;

document.head.insertAdjacentHTML(
    "beforeend",
    VS_THEME
);


// ============================================================
// ELEMENTS
// ============================================================

const commentList =
    document.getElementById("commentList");

const postContainer =
    document.getElementById("postContainer");


// ============================================================
// POST ID
// ============================================================

const params =
    new URLSearchParams(window.location.search);

const postId =
    params.get("postId");

if (!postId) {

    console.error("Post ID not found.");

    throw new Error("Missing postId");

}


// ============================================================
// AUTH
// ============================================================

onAuthStateChanged(auth, (user) => {

    if (!user) {

        window.location.href = "login.html";

    }

    updatePostLikeState();

});


// ============================================================
// ESCAPE HTML
// ============================================================

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// ============================================================
// GET CURRENT USER DATA
// ============================================================

async function getCurrentUserData() {

    const user =
        auth.currentUser;

    if (!user) return null;

    const userSnap =
        await getDoc(
            doc(
                db,
                "users",
                user.uid
            )
        );

    if (!userSnap.exists()) {

        return {

            uid: user.uid,

            username: "username",

            fullName: "VitalStar User",

            profilePicture: ""

        };

    }

    const data =
        userSnap.data();

    return {

        uid: user.uid,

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

}


// ============================================================
// CREATE NOTIFICATION
// ============================================================

async function createNotification({
    receiverId,
    sender,
    type,
    postId,
    commentId = null,
    text
}) {

    if (!receiverId || !sender) return;

    if (receiverId === sender.uid) return;

    const notification = {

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

        read: false,

        createdAt:
            serverTimestamp()

    };

    if (commentId) {

        notification.commentId =
            commentId;

    }

    await addDoc(
        collection(
            db,
            "notifications"
        ),
        notification
    );

}


// ============================================================
// LOAD POST
// ============================================================

async function loadPost() {

    try {

        const postSnap =
            await getDoc(
                doc(
                    db,
                    "posts",
                    postId
                )
            );

        if (!postSnap.exists()) {

            if (postContainer) {

                postContainer.innerHTML = `

                    <div
                        style="
                            text-align:center;
                            padding:30px;
                            color:#7894b3;
                        "
                    >
                        Post not found.
                    </div>

                `;

            }

            return;

        }

        const post =
            postSnap.data();

        let date =
            "Just now";

        if (post.createdAt) {

            try {

                date =
                    post.createdAt
                        .toDate()
                        .toLocaleString();

            } catch (error) {}

        }

        if (!postContainer) return;

        postContainer.innerHTML = `

            <div class="comment post-preview">

                <button
                    type="button"
                    id="postMenuBtn"
                    aria-label="Post options"
                >⋯</button>

                <div class="comment-header">

                    <div class="comment-avatar">

                        ${
                            post.profilePicture
                            ?
                            `
                            <img
                                src="${escapeHTML(
                                    post.profilePicture
                                )}"
                                style="
                                    width:100%;
                                    height:100%;
                                    border-radius:50%;
                                    object-fit:cover;
                                "
                            >
                            `
                            :
                            "👤"
                        }

                    </div>

                    <div>

                        <b>

                            <a
                                href="profile.html?uid=${encodeURIComponent(
                                    post.uid || ""
                                )}"
                                style="
                                    text-decoration:none;
                                "
                            >
                                ${escapeHTML(
                                    post.fullName ||
                                    "VitalStar User"
                                )}
                            </a>

                        </b>

                        <br>

                        <small>
                            ${escapeHTML(date)}
                        </small>

                    </div>

                </div>

                ${
                    post.text
                    ?
                    `
                    <p class="comment-text">
                        ${escapeHTML(post.text)}
                    </p>
                    `
                    :
                    ""
                }

                ${
                    post.image
                    ?
                    `
                    <img
                        class="comment-photo"
                        src="${escapeHTML(post.image)}"
                    >
                    `
                    :
                    ""
                }

                ${
                    post.video
                    ?
                    `
                    <video
                        class="comment-photo"
                        controls
                    >
                        <source
                            src="${escapeHTML(post.video)}"
                            type="video/mp4"
                        >
                    </video>
                    `
                    :
                    ""
                }

                <div
                    class="comment-actions post-actions"
                    style="
                        display:flex;
                        align-items:center;
                        gap:8px;
                    "
                >

                    <button
                        type="button"
                        id="postLikeBtn"
                        class="post-like-btn"
                        aria-label="Like post"
                        title="Like post"
                    >
                        <span class="like-icon">🤍</span>
                        <span id="postLikeCount">
                            ${post.likes || 0}
                        </span>
                    </button>

                    <span>
                        💬
                        <span id="postCommentCount">
                            ${post.comments || 0}
                        </span>
                    </span>

                    <button
                        type="button"
                        id="postShareBtn"
                        class="post-share-btn"
                        aria-label="Share post"
                        title="Share post"
                    >
                        🔗
                        <span id="shareCount">
                            ${post.shares || 0}
                        </span>
                    </button>

                </div>

            </div>

        `;

        document.getElementById("postMenuBtn")?.addEventListener(
            "click",
            () => togglePostMenu(post.uid)
        );

        const likeButton =
            document.getElementById(
                "postLikeBtn"
            );

        if (likeButton) {

            likeButton.addEventListener(
                "click",
                (event) => {

                    event.preventDefault();

                    event.stopPropagation();

                    window.likePost();

                }
            );

        }

        const shareButton =
            document.getElementById(
                "postShareBtn"
            );

        if (shareButton) {

            shareButton.addEventListener(
                "click",
                (event) => {

                    event.preventDefault();

                    event.stopPropagation();

                    window.sharePost();

                }
            );

        }

        await updatePostLikeState();

    } catch (error) {

        console.error(
            "Load post error:",
            error
        );

    }

}

loadPost().then(watchPostCounts);


// Keeps the like, comment and share totals current
function watchPostCounts() {

    onSnapshot(
        doc(db, "posts", postId),
        (snap) => {

            if (!snap.exists()) return;

            const post = snap.data();

            const counts = {
                postLikeCount: post.likes,
                postCommentCount: post.comments,
                shareCount: post.shares
            };

            Object.entries(counts).forEach(([id, value]) => {

                const element = document.getElementById(id);

                // Leave a like that is still being saved
                if (id === "postLikeCount" && likesInFlight.has("post")) return;

                if (element) {
                    element.textContent = Math.max(0, value || 0);
                }

            });

        },
        (error) => console.error("Post listener error:", error)
    );

}


// Red heart when liked, white heart when not
function setLikedLook(button, liked) {

    if (!button) return;

    button.setAttribute("aria-pressed", liked ? "true" : "false");

    const icon = button.querySelector(".like-icon");

    if (icon) icon.textContent = liked ? "❤️" : "🤍";

}


// One like or unlike at a time, saved in a single transaction
const likesInFlight = new Set();

function toggleLikeRecord(targetRef, likeRef, likeData, oldRef = null) {

    return runTransaction(db, async (transaction) => {

        const target = await transaction.get(targetRef);

        if (!target.exists()) return null;

        const like = await transaction.get(likeRef);

        const old = oldRef ? await transaction.get(oldRef) : null;
        const records = [like, old].filter((item) => item?.exists());

        if (records.length) {

            records.forEach((item) => transaction.delete(item.ref));
            transaction.update(targetRef, { likes: increment(-records.length) });
            return { liked: false, data: target.data() };

        }

        transaction.set(likeRef, {
            ...likeData,
            createdAt: serverTimestamp()
        });
        transaction.update(targetRef, { likes: increment(1) });
        return { liked: true, data: target.data() };

    });

}


// Shows a like at once. Call finish() with the saved result,
// or with nothing if saving failed, to correct the screen.
function previewLike(button, countElement) {

    const wasLiked = button?.getAttribute("aria-pressed") === "true";
    const before = Number(countElement?.textContent) || 0;
    const after = Math.max(0, before + (wasLiked ? -1 : 1));

    setLikedLook(button, !wasLiked);
    if (countElement) countElement.textContent = after;

    return (result) => {

        if (!result) {
            setLikedLook(button, wasLiked);
            if (countElement) countElement.textContent = before;
            return;
        }

        setLikedLook(button, result.liked);

        // The first guess was wrong: use the saved total instead
        if (result.liked === wasLiked && countElement) {
            countElement.textContent =
                Math.max(0, (result.data.likes || 0) + (result.liked ? 1 : -1));
        }

    };

}


// ============================================================
// UPDATE POST LIKE STATE
// ============================================================

async function updatePostLikeState() {

    const user =
        auth.currentUser;

    if (!user) return;

    const likeId =
        `${postId}_${user.uid}`;

    const likeSnap =
        await getDoc(
            doc(
                db,
                "postLikes",
                likeId
            )
        );

    const button =
        document.getElementById(
            "postLikeBtn"
        );

    if (!button) return;

    // Older likes made on the home page
    const oldSnap = await getDoc(doc(db, "likes", likeId));

    // Don't overwrite a tap that is still being saved
    if (likesInFlight.has("post")) return;

    setLikedLook(button, likeSnap.exists() || oldSnap.exists());

}


// ============================================================
// POST LIKE
// ============================================================

window.likePost =
async function() {

    const user = auth.currentUser;

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    if (likesInFlight.has("post")) return;

    likesInFlight.add("post");

    const finish = previewLike(
        document.getElementById("postLikeBtn"),
        document.getElementById("postLikeCount")
    );

    let saved = false;

    try {

        const result = await toggleLikeRecord(
            doc(db, "posts", postId),
            doc(db, "postLikes", `${postId}_${user.uid}`),
            { postId, uid: user.uid },
            doc(db, "likes", `${postId}_${user.uid}`)
        );

        if (!result) {
            finish();
            return;
        }

        saved = true;
        finish(result);

        if (result.liked) {

            await createNotification({
                receiverId: result.data.uid,
                sender: await getCurrentUserData(),
                type: "post_like",
                postId,
                text: "liked your post."
            });

        }

    } catch (error) {

        console.error("Post like error:", error);
        if (!saved) finish();

    } finally {

        likesInFlight.delete("post");

    }

};


// ============================================================
// POST OPTIONS (report and delete)
// ============================================================

// Admins have a document in "admins", the owner has one in "Owner"
async function isStaff(uid) {

    const exists = async (name) => {
        try {
            return (await getDoc(doc(db, name, uid))).exists();
        } catch (error) {
            return false;
        }
    };

    const results = await Promise.all([exists("admins"), exists("Owner")]);

    return results.includes(true);

}


function closePostMenu() {
    document.querySelector(".post-options")?.remove();
}


function menuItem(label, action, danger = false) {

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


async function togglePostMenu(authorId) {

    // Tapping the dots again closes the menu
    if (document.querySelector(".post-options")) {
        closePostMenu();
        return;
    }

    const menu = document.createElement("div");
    menu.className = "post-options";
    menu.appendChild(menuItem("Report post", reportPost));
    document.querySelector(".post-preview")?.appendChild(menu);

    const user = auth.currentUser;

    if (!user) return;

    // Delete shows only for the creator, an admin or the owner
    if (authorId === user.uid || await isStaff(user.uid)) {
        menu.appendChild(menuItem("Delete post", deletePost, true));
    }

}


// Tapping anywhere else closes the menu
document.addEventListener("click", (event) => {

    if (!event.target.closest("#postMenuBtn, .post-options")) {
        closePostMenu();
    }

});


// Shows in the Admin Panel under Reports
async function reportPost() {

    const user = auth.currentUser;

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const reason = prompt("Why are you reporting this post?")?.trim();

    if (!reason) return;

    try {

        const details = `${reason}\n\nPost ID: ${postId}\n` +
            `${window.location.origin}/comments.html?postId=${encodeURIComponent(postId)}`;

        await addDoc(collection(db, "reports"), {
            uid: user.uid,
            email: user.email || "",
            category: "Abuse or inappropriate content",
            details: details.slice(0, 4000),
            status: "open",
            createdAt: serverTimestamp()
        });

        alert("Report sent. Thank you.");

    } catch (error) {

        console.error("Report post error:", error);

        alert("Unable to send report.");

    }

}


// The database rules must also allow this
async function deletePost() {

    if (!confirm("Delete this post?")) return;

    try {

        await deleteDoc(doc(db, "posts", postId));

        window.location.href = "home.html";

    } catch (error) {

        console.error("Delete post error:", error);

        alert("Unable to delete post.");

    }

}


// ============================================================
// LOAD COMMENTS
// ============================================================

const commentsQuery =
    query(

        collection(
            db,
            "comments"
        ),

        where(
            "postId",
            "==",
            postId
        ),

        orderBy(
            "createdAt",
            "desc"
        )

    );

// Comments already on screen, so reply boxes and typed text survive updates
const commentElements = new Map();
const replyListeners = new Map();

onSnapshot(

    commentsQuery,

    (snapshot) => {

        if (!commentList) return;

        const ids = new Set(snapshot.docs.map((snap) => snap.id));

        commentElements.forEach((element, id) => {

            if (ids.has(id)) return;

            replyListeners.get(id)?.();
            replyListeners.delete(id);
            element.remove();
            commentElements.delete(id);

        });

        if (snapshot.empty) {

            commentList.innerHTML = `

                <div
                    style="
                        text-align:center;
                        padding:25px;
                        color:#7894b3;
                    "
                >
                    No comments yet.
                </div>

            `;

            return;

        }

        // Clears the "No comments yet" message and any old placeholder
        if (!commentElements.size) commentList.innerHTML = "";

        snapshot.docs.forEach((commentSnap, index) => {

            const id = commentSnap.id;
            const comment = commentSnap.data();

            if (!commentElements.has(id)) {
                renderComment(id, comment);
            } else {
                updateComment(commentElements.get(id), comment);
            }

            const element = commentElements.get(id);

            // Move only what is out of place
            if (commentList.children[index] !== element) {
                commentList.insertBefore(
                    element,
                    commentList.children[index] || null
                );
            }

        });

    },

    (error) => {

        console.error(
            "Comments listener error:",
            error
        );

    }

);


function updateComment(element, comment) {

    const count = element.querySelector("[data-comment-like] .like-count");

    if (count && !likesInFlight.has(element.dataset.commentId)) {
        count.textContent = comment.likes || 0;
    }

    const time = element.querySelector(".comment-header small");

    if (time && comment.createdAt?.toDate) {
        time.textContent = comment.createdAt.toDate().toLocaleString();
    }

}


async function updateCommentLikeState(commentId, button) {

    // Auth may still be loading when the first comments arrive
    await auth.authStateReady();

    const user = auth.currentUser;

    if (!user) return;

    try {

        const like = await getDoc(
            doc(db, "commentLikes", `${commentId}_${user.uid}`)
        );

        if (likesInFlight.has(commentId)) return;

        setLikedLook(button, like.exists());

    } catch (error) {

        console.warn("Comment like state error:", error);

    }

}


// ============================================================
// RENDER COMMENT
// ============================================================

function renderComment(
    commentId,
    comment
) {

    if (!commentList) return;

    let date =
        "Just now";

    if (comment.createdAt) {

        try {

            date =
                comment.createdAt
                    .toDate()
                    .toLocaleString();

        } catch (error) {}

    }

    const element =
        document.createElement(
            "div"
        );

    element.className =
        "comment";

    element.dataset.commentId = commentId;

    element.innerHTML = `

        <div class="comment-header">

            <div class="comment-avatar">

                ${
                    comment.profilePicture
                    ?
                    `
                    <img
                        src="${escapeHTML(
                            comment.profilePicture
                        )}"
                        style="
                            width:100%;
                            height:100%;
                            border-radius:50%;
                            object-fit:cover;
                        "
                    >
                    `
                    :
                    "👤"
                }

            </div>

            <div>

                <b>

                    <a
                        href="profile.html?uid=${encodeURIComponent(
                            comment.uid || ""
                        )}"
                        style="
                            text-decoration:none;
                        "
                    >
                        ${escapeHTML(
                            comment.fullName ||
                            "VitalStar User"
                        )}
                    </a>

                </b>

                <br>

                <span
                    style="
                        color:#43a9ff;
                        font-size:13px;
                    "
                >
                    @${escapeHTML(
                        comment.username ||
                        "username"
                    )}
                </span>

                <br>

                <small>
                    ${escapeHTML(date)}
                </small>

            </div>

        </div>

        ${
            comment.text
            ?
            `
            <p class="comment-text">
                ${escapeHTML(comment.text)}
            </p>
            `
            :
            ""
        }

        ${
            comment.image
            ?
            `
            <img
                class="comment-photo"
                src="${escapeHTML(comment.image)}"
            >
            `
            :
            ""
        }

        <div
            class="comment-actions"
            style="
                display:flex;
                align-items:center;
                gap:8px;
            "
        >

            <button
                type="button"
                class="comment-like-btn"
                data-comment-like="${commentId}"
                aria-label="Like comment"
                title="Like comment"
            >
                <span class="like-icon">🤍</span>
                <span class="like-count">
                    ${comment.likes || 0}
                </span>
            </button>

            <button
                type="button"
                class="comment-reply-btn"
                data-comment-reply="${commentId}"
            >
                💬 Reply
            </button>

        </div>

        <div id="replyBox-${commentId}"></div>

        <div id="replies-${commentId}"></div>

    `;

    commentList.appendChild(element);

    commentElements.set(commentId, element);

    updateCommentLikeState(
        commentId,
        element.querySelector("[data-comment-like]")
    );

    const likeButton =
        element.querySelector(
            "[data-comment-like]"
        );

    if (likeButton) {

        likeButton.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                event.stopPropagation();

                window.likeComment(
                    commentId
                );

            }
        );

    }

    const replyButton =
        element.querySelector(
            "[data-comment-reply]"
        );

    if (replyButton) {

        replyButton.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                event.stopPropagation();

                window.showReplyBox(
                    commentId
                );

            }
        );

    }

    loadReplies(commentId);

}


// ============================================================
// COMMENTING INDICATOR
// ============================================================

function showCommentingIndicator(text) {

    const indicator =
        document.getElementById(
            "commentingIndicator"
        );

    if (!indicator) return;

    indicator.textContent =
        text;

    indicator.style.display =
        "block";

}

function hideCommentingIndicator() {

    const indicator =
        document.getElementById(
            "commentingIndicator"
        );

    if (!indicator) return;

    indicator.style.display =
        "none";

}


// ============================================================
// SEND COMMENT
// ============================================================

window.sendComment =
async function() {

    const sendButton =
        document.getElementById(
            "sendCommentBtn"
        );

    try {

        const textElement =
            document.getElementById(
                "commentText"
            );

        const imageElement =
            document.getElementById(
                "commentImage"
            );

        const text =
            textElement
                ? textElement.value.trim()
                : "";

        const imageFile =
            imageElement &&
            imageElement.files &&
            imageElement.files[0]
                ? imageElement.files[0]
                : null;

        if (!text && !imageFile) return;

        const user =
            auth.currentUser;

        if (!user) {

            window.location.href =
                "login.html";

            return;

        }

        showCommentingIndicator(
            "💬 Posting comment..."
        );

        if (sendButton) {

            sendButton.disabled = true;

            sendButton.style.opacity =
                ".6";

        }

        const userData =
            await getCurrentUserData();

        let imageUrl = "";

        if (imageFile) {

            showCommentingIndicator(
                "📤 Uploading image..."
            );

            const formData =
                new FormData();

            formData.append(
                "file",
                imageFile
            );

            formData.append(
                "upload_preset",
                "vitalstar_upload"
            );

            const response =
                await fetch(
                    "https://api.cloudinary.com/v1_1/m0scmqqv/image/upload",
                    {
                        method: "POST",
                        body: formData
                    }
                );

            const data =
                await response.json();

            if (!data.secure_url) {

                throw new Error(
                    "Image upload failed."
                );

            }

            imageUrl =
                data.secure_url;

        }

        showCommentingIndicator(
            "💬 Posting comment..."
        );

        await addDoc(
            collection(
                db,
                "comments"
            ),
            {

                postId,

                uid:
                    user.uid,

                username:
                    userData.username,

                fullName:
                    userData.fullName,

                profilePicture:
                    userData.profilePicture,

                text,

                image:
                    imageUrl,

                likes: 0,

                replies: 0,

                createdAt:
                    serverTimestamp()

            }
        );

        await updateDoc(
            doc(
                db,
                "posts",
                postId
            ),
            {
                comments:
                    increment(1)
            }
        );

        const postSnap =
            await getDoc(
                doc(
                    db,
                    "posts",
                    postId
                )
            );

        if (postSnap.exists()) {

            const post =
                postSnap.data();

            await createNotification({

                receiverId:
                    post.uid,

                sender:
                    userData,

                type:
                    "comment",

                postId,

                text:
                    "commented on your post."

            });

        }

        if (textElement) {

            textElement.value =
                "";

        }

        if (imageElement) {

            imageElement.value =
                "";

        }

        showCommentingIndicator(
            "✓ Comment posted"
        );

        setTimeout(
            hideCommentingIndicator,
            1200
        );

    } catch (error) {

        console.error(
            "Comment error:",
            error
        );

        showCommentingIndicator(
            "⚠️ Failed to post comment"
        );

        setTimeout(
            hideCommentingIndicator,
            2000
        );

    } finally {

        if (sendButton) {

            sendButton.disabled =
                false;

            sendButton.style.opacity =
                "1";

        }

    }

};


// ============================================================
// LIKE COMMENT
// ============================================================

window.likeComment =
async function(commentId) {

    const user = auth.currentUser;

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    if (likesInFlight.has(commentId)) return;

    likesInFlight.add(commentId);

    const button = commentElements
        .get(commentId)
        ?.querySelector("[data-comment-like]");

    const finish = previewLike(button, button?.querySelector(".like-count"));

    let saved = false;

    try {

        const result = await toggleLikeRecord(
            doc(db, "comments", commentId),
            doc(db, "commentLikes", `${commentId}_${user.uid}`),
            { commentId, uid: user.uid }
        );

        if (!result) {
            finish();
            return;
        }

        saved = true;
        finish(result);

        if (result.liked) {

            await createNotification({
                receiverId: result.data.uid,
                sender: await getCurrentUserData(),
                type: "comment_like",
                postId,
                commentId,
                text: "liked your comment."
            });

        }

    } catch (error) {

        console.error("Comment like error:", error);
        if (!saved) finish();

    } finally {

        likesInFlight.delete(commentId);

    }

};


// ============================================================
// SHOW REPLY BOX
// ============================================================

window.showReplyBox =
function(commentId) {

    const box =
        document.getElementById(
            `replyBox-${commentId}`
        );

    if (!box) return;

    if (box.innerHTML.trim()) {

        box.innerHTML = "";

        return;

    }

    box.innerHTML = `

        <div
            style="
                display:flex;
                gap:8px;
                margin:8px 0;
            "
        >

            <input
                id="replyInput-${commentId}"
                type="text"
                placeholder="Write a reply..."
            >

            <button
                type="button"
                id="replySend-${commentId}"
            >
                Send
            </button>

        </div>

    `;

    const input =
        document.getElementById(
            `replyInput-${commentId}`
        );

    const send =
        document.getElementById(
            `replySend-${commentId}`
        );

    if (input) {

        input.focus();

        input.addEventListener(
            "keydown",
            (event) => {

                if (
                    event.key ===
                    "Enter"
                ) {

                    event.preventDefault();

                    sendReply(
                        commentId
                    );

                }

            }
        );

    }

    if (send) {

        send.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                sendReply(
                    commentId
                );

            }
        );

    }

};


// ============================================================
// SEND REPLY
// ============================================================

async function sendReply(commentId) {

    try {

        const user =
            auth.currentUser;

        if (!user) {

            window.location.href =
                "login.html";

            return;

        }

        const input =
            document.getElementById(
                `replyInput-${commentId}`
            );

        if (!input) return;

        const text =
            input.value.trim();

        if (!text) return;

        const userData =
            await getCurrentUserData();

        const commentSnap =
            await getDoc(
                doc(
                    db,
                    "comments",
                    commentId
                )
            );

        if (!commentSnap.exists()) return;

        const comment =
            commentSnap.data();

        await addDoc(
            collection(
                db,
                "comments",
                commentId,
                "replies"
            ),
            {

                uid:
                    user.uid,

                username:
                    userData.username,

                fullName:
                    userData.fullName,

                profilePicture:
                    userData.profilePicture,

                text,

                createdAt:
                    serverTimestamp()

            }
        );

        await updateDoc(
            doc(
                db,
                "comments",
                commentId
            ),
            {
                replies:
                    increment(1)
            }
        );

        await createNotification({

            receiverId:
                comment.uid,

            sender:
                userData,

            type:
                "comment_reply",

            postId,

            commentId,

            text:
                "replied to your comment."

        });

        input.value = "";

        const box =
            document.getElementById(
                `replyBox-${commentId}`
            );

        if (box) {

            box.innerHTML = "";

        }

    } catch (error) {

        console.error(
            "Reply error:",
            error
        );

    }

}


// ============================================================
// LOAD REPLIES
// ============================================================

function loadReplies(commentId) {

    const container =
        document.getElementById(
            `replies-${commentId}`
        );

    if (!container) return;

    const repliesQuery =
        query(

            collection(
                db,
                "comments",
                commentId,
                "replies"
            ),

            orderBy(
                "createdAt",
                "asc"
            )

        );

    replyListeners.get(commentId)?.();

    replyListeners.set(commentId, onSnapshot(
        repliesQuery,

        (snapshot) => {

            container.innerHTML = "";

            snapshot.forEach(
                (replySnap) => {

                    const reply =
                        replySnap.data();

                    let date =
                        "Just now";

                    if (
                        reply.createdAt
                    ) {

                        try {

                            date =
                                reply.createdAt
                                    .toDate()
                                    .toLocaleString();

                        } catch (error) {}

                    }

                    container.innerHTML += `

                        <div class="reply">

                            <div
                                style="
                                    display:flex;
                                    gap:8px;
                                    align-items:center;
                                "
                            >

                                <img
                                    src="${escapeHTML(
                                        reply.profilePicture ||
                                        "https://via.placeholder.com/35"
                                    )}"
                                    style="
                                        width:35px;
                                        height:35px;
                                        border-radius:50%;
                                        object-fit:cover;
                                    "
                                >

                                <div>

                                    <b>
                                        ${escapeHTML(
                                            reply.fullName ||
                                            "VitalStar User"
                                        )}
                                    </b>

                                    <br>

                                    <small>
                                        ${escapeHTML(date)}
                                    </small>

                                </div>

                            </div>

                            <p
                                style="
                                    margin:7px 0 0 43px;
                                "
                            >
                                ${escapeHTML(
                                    reply.text || ""
                                )}
                            </p>

                        </div>

                    `;

                }
            );

        },

        (error) => {

            console.error(
                "Replies error:",
                error
            );

        }

    ));

}


// ============================================================
// SHARE POST
// ============================================================

window.sharePost =
async function() {

    try {

        const user =
            auth.currentUser;

        if (!user) {

            window.location.href =
                "login.html";

            return;

        }

        const postRef =
            doc(
                db,
                "posts",
                postId
            );

        const postSnap =
            await getDoc(
                postRef
            );

        if (!postSnap.exists()) return;

        const post =
            postSnap.data();

        const userData =
            await getCurrentUserData();

        const shareUrl =
            `${window.location.origin}${window.location.pathname}?postId=${encodeURIComponent(
                postId
            )}`;

        const shareData = {

            title:
                `${post.fullName || "VitalStar"}'s post`,

            text:
                post.text
                    ? post.text.substring(0, 120)
                    : "Check out this post on VitalStar.",

            url:
                shareUrl

        };

        let shared = false;

        if (navigator.share) {

            try {

                await navigator.share(
                    shareData
                );

                shared = true;

            } catch (error) {

                if (
                    error.name ===
                    "AbortError"
                ) {

                    return;

                }

                console.error(
                    "Share error:",
                    error
                );

                return;

            }

        } else {

            try {

                await navigator.clipboard.writeText(
                    shareUrl
                );

                shared = true;

            } catch (error) {

                console.error(
                    "Copy link error:",
                    error
                );

                return;

            }

        }

        if (!shared) return;

        await updateDoc(
            postRef,
            {
                shares:
                    increment(1)
            }
        );

        await createNotification({

            receiverId:
                post.uid,

            sender:
                userData,

            type:
                "share",

            postId,

            text:
                "shared your post."

        });

    } catch (error) {

        console.error(
            "Share error:",
            error
        );

    }

};
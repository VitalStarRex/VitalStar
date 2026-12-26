// VITALSTAR — comments.js
// Guests can read and share. Everything else asks them to log in.

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp,
    doc, getDoc, updateDoc, increment, deleteDoc, runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = id => document.getElementById(id);
const postContainer = $("postContainer");
const commentList = $("commentList");
const textInput = $("commentText");
const imageInput = $("commentImage");
const postId = new URLSearchParams(location.search).get("postId");

let post = null;
const busy = new Set();            // likes still being saved
const comments = new Map();        // id -> { element, stop }

// ---------- icons ----------

const svg = body => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

const ICON = {
    heart: svg('<path d="M12 20.5s-8-4.6-8-10.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 6-8 10.6-8 10.6z"/>'),
    comment: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
    share: svg('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/>'),
    dots: svg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>')
};

// ---------- helpers ----------

const esc = value => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#039;");

const dateText = stamp => stamp?.toDate ? stamp.toDate().toLocaleString() : "Just now";

const avatar = (data, small = "") => `
    <div class="avatar ${small}">${data.profilePicture
        ? `<img src="${esc(data.profilePicture)}" alt="">`
        : esc((data.fullName || "V").charAt(0).toUpperCase())}</div>`;

// VIP badge: the owner, plus anyone with a document in "vips"
const OWNER_UID = "FvbfTXi65VgpuPtBxr8kGzBRLRr1";
const vips = new Map([[OWNER_UID, true]]);   // uid -> true / false

function showVip(uid){
    document.querySelectorAll("[data-vip]").forEach(element => {
        if(element.dataset.vip === uid) element.hidden = !vips.get(uid);
    });
}

function vipBadge(uid){
    if(!uid) return "";

    // Each person is looked up only once
    if(!vips.has(uid)){
        vips.set(uid, false);
        getDoc(doc(db, "vips", uid))
            .then(snap => { vips.set(uid, snap.exists()); showVip(uid); })
            .catch(error => console.warn("VIP check failed:", error));
    }

    return `<span class="vip" data-vip="${esc(uid)}" role="img" aria-label="VIP" title="VIP"${vips.get(uid) ? "" : " hidden"}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="seal" d="M12.00 0.35L12.38 0.38L12.76 0.47L13.12 0.62L13.47 0.83L13.80 1.10L14.09 1.51L14.35 1.92L14.62 2.21L14.89 2.46L15.17 2.68L15.44 2.85L15.73 2.99L16.03 3.10L16.36 3.17L16.70 3.21L17.07 3.22L17.47 3.21L17.94 3.10L18.43 3.02L18.86 3.06L19.25 3.16L19.62 3.31L19.95 3.51L20.24 3.76L20.49 4.05L20.69 4.38L20.84 4.75L20.94 5.14L20.98 5.57L20.90 6.06L20.79 6.53L20.78 6.93L20.79 7.30L20.83 7.64L20.90 7.97L21.01 8.27L21.15 8.56L21.32 8.83L21.54 9.11L21.79 9.38L22.08 9.65L22.49 9.91L22.90 10.20L23.17 10.53L23.38 10.88L23.53 11.24L23.62 11.62L23.65 12.00L23.62 12.38L23.53 12.76L23.38 13.12L23.17 13.47L22.90 13.80L22.49 14.09L22.08 14.35L21.79 14.62L21.54 14.89L21.32 15.17L21.15 15.44L21.01 15.73L20.90 16.03L20.83 16.36L20.79 16.70L20.78 17.07L20.79 17.47L20.90 17.94L20.98 18.43L20.94 18.86L20.84 19.25L20.69 19.62L20.49 19.95L20.24 20.24L19.95 20.49L19.62 20.69L19.25 20.84L18.86 20.94L18.43 20.98L17.94 20.90L17.47 20.79L17.07 20.78L16.70 20.79L16.36 20.83L16.03 20.90L15.73 21.01L15.44 21.15L15.17 21.32L14.89 21.54L14.62 21.79L14.35 22.08L14.09 22.49L13.80 22.90L13.47 23.17L13.12 23.38L12.76 23.53L12.38 23.62L12.00 23.65L11.62 23.62L11.24 23.53L10.88 23.38L10.53 23.17L10.20 22.90L9.91 22.49L9.65 22.08L9.38 21.79L9.11 21.54L8.83 21.32L8.56 21.15L8.27 21.01L7.97 20.90L7.64 20.83L7.30 20.79L6.93 20.78L6.53 20.79L6.06 20.90L5.57 20.98L5.14 20.94L4.75 20.84L4.38 20.69L4.05 20.49L3.76 20.24L3.51 19.95L3.31 19.62L3.16 19.25L3.06 18.86L3.02 18.43L3.10 17.94L3.21 17.47L3.22 17.07L3.21 16.70L3.17 16.36L3.10 16.03L2.99 15.73L2.85 15.44L2.68 15.17L2.46 14.89L2.21 14.62L1.92 14.35L1.51 14.09L1.10 13.80L0.83 13.47L0.62 13.12L0.47 12.76L0.38 12.38L0.35 12.00L0.38 11.62L0.47 11.24L0.62 10.88L0.83 10.53L1.10 10.20L1.51 9.91L1.92 9.65L2.21 9.38L2.46 9.11L2.68 8.83L2.85 8.56L2.99 8.27L3.10 7.97L3.17 7.64L3.21 7.30L3.22 6.93L3.21 6.53L3.10 6.06L3.02 5.57L3.06 5.14L3.16 4.75L3.31 4.38L3.51 4.05L3.76 3.76L4.05 3.51L4.38 3.31L4.75 3.16L5.14 3.06L5.57 3.02L6.06 3.10L6.53 3.21L6.93 3.22L7.30 3.21L7.64 3.17L7.97 3.10L8.27 2.99L8.56 2.85L8.83 2.68L9.11 2.46L9.38 2.21L9.65 1.92L9.91 1.51L10.20 1.10L10.53 0.83L10.88 0.62L11.24 0.47L11.62 0.38Z"/><path class="tick" d="M7.4 12.3l3.1 3.1 6.1-6.3"/></svg></span>`;
}

const profileLink = data => `
    <a data-profile href="profile.html?uid=${encodeURIComponent(data.uid || "")}">
        ${esc(data.fullName || "VitalStar User")}</a>${vipBadge(data.uid)}`;

let statusTimer;
function status(message, hideAfter){
    clearTimeout(statusTimer);
    $("status").textContent = message;
    $("status").hidden = false;
    if(hideAfter){
        statusTimer = setTimeout(() => $("status").hidden = true, hideAfter);
    }
}

// ---------- login popup ----------

function showLogin(){
    document.activeElement?.blur();
    $("loginPopup").hidden = false;
}

function hideLogin(){
    $("loginPopup").hidden = true;
}

function requireLogin(){
    if(auth.currentUser) return true;
    showLogin();
    return false;
}

$("loginClose").addEventListener("click", hideLogin);
$("loginPopup").addEventListener("click", event => {
    if(event.target === $("loginPopup")) hideLogin();
});
document.addEventListener("keydown", event => {
    if(event.key === "Escape") hideLogin();
});

// Guests: profile names open the popup too
document.addEventListener("click", event => {
    if(event.target.closest("[data-profile]") && !requireLogin()){
        event.preventDefault();
    }
    if(!event.target.closest("#postMenuBtn, .menu")){
        document.querySelector(".menu")?.remove();
    }
});

// ---------- back button ----------

$("backBtn").addEventListener("click", () => {
    if(document.referrer.startsWith(location.origin) && history.length > 1){
        history.back();
    }else if(auth.currentUser){
        location.href = "home.html";
    }else{
        showLogin();
    }
});

// ---------- users and notifications ----------

async function me(){
    const user = auth.currentUser;
    const snap = await getDoc(doc(db, "users", user.uid));
    const data = snap.exists() ? snap.data() : {};
    return {
        uid: user.uid,
        username: data.username || "username",
        fullName: data.fullName || "VitalStar User",
        profilePicture: data.profilePicture || ""
    };
}

async function notify(receiverId, sender, type, text, commentId){
    if(!receiverId || receiverId === sender.uid) return;
    try{
        await addDoc(collection(db, "notifications"), {
            receiverId,
            senderId: sender.uid,
            senderName: sender.fullName,
            senderPhoto: sender.profilePicture,
            senderPhotoURL: sender.profilePicture,
            type,
            postId,
            text,
            message: `${sender.fullName} ${text}`,
            read: false,
            createdAt: serverTimestamp(),
            ...(commentId ? { commentId } : {})
        });
    }catch(error){
        console.warn("Notification error:", error);
    }
}

// ---------- likes ----------

function paint(button, liked, count){
    if(!button) return;
    button.setAttribute("aria-pressed", String(liked));
    if(count !== undefined){
        button.querySelector(".like-count").textContent = Math.max(0, count);
    }
}

// Shared by post and comment likes, saved in one transaction
async function toggleLike({ key, button, target, records, data }){

    if(!requireLogin() || busy.has(key)) return null;
    busy.add(key);

    const wasLiked = button.getAttribute("aria-pressed") === "true";
    const before = Number(button.querySelector(".like-count").textContent) || 0;
    paint(button, !wasLiked, before + (wasLiked ? -1 : 1));

    try{
        const result = await runTransaction(db, async transaction => {
            const item = await transaction.get(target);
            if(!item.exists()) return null;

            const found = [];
            for(const record of records){
                const snap = await transaction.get(record);
                if(snap.exists()) found.push(snap.ref);
            }

            const total = item.data().likes || 0;

            if(found.length){
                found.forEach(ref => transaction.delete(ref));
                transaction.update(target, { likes: increment(-found.length) });
                return { liked: false, count: total - found.length, owner: item.data().uid };
            }

            transaction.set(records[0], { ...data, createdAt: serverTimestamp() });
            transaction.update(target, { likes: increment(1) });
            return { liked: true, count: total + 1, owner: item.data().uid };
        });

        if(result) paint(button, result.liked, result.count);
        else paint(button, wasLiked, before);
        return result;

    }catch(error){
        console.error("Like error:", error);
        paint(button, wasLiked, before);
        return null;
    }finally{
        busy.delete(key);
    }
}

async function likePost(button){
    const uid = auth.currentUser?.uid;
    const id = `${postId}_${uid}`;
    const result = await toggleLike({
        key: "post",
        button,
        target: doc(db, "posts", postId),
        records: [doc(db, "postLikes", id), doc(db, "likes", id)],
        data: { postId, uid }
    });
    if(result?.liked) await notify(result.owner, await me(), "post_like", "liked your post.");
}

async function likeComment(commentId, button){
    const uid = auth.currentUser?.uid;
    const result = await toggleLike({
        key: commentId,
        button,
        target: doc(db, "comments", commentId),
        records: [doc(db, "commentLikes", `${commentId}_${uid}`)],
        data: { commentId, uid }
    });
    if(result?.liked){
        await notify(result.owner, await me(), "comment_like", "liked your comment.", commentId);
    }
}

async function loadMyLike(button, key, paths){
    if(!auth.currentUser || !button) return;
    try{
        const id = `${key}_${auth.currentUser.uid}`;
        const snaps = await Promise.all(paths.map(path => getDoc(doc(db, path, id))));
        paint(button, snaps.some(snap => snap.exists()));
    }catch(error){
        console.warn("Like state error:", error);
    }
}

// ---------- share (open to everyone) ----------

async function sharePost(){

    const url = `${location.origin}${location.pathname}?postId=${encodeURIComponent(postId)}`;

    try{
        if(navigator.share){
            await navigator.share({
                title: `${post.fullName || "VitalStar"}'s post`,
                text: post.text?.substring(0, 120) || "Check out this post on VitalStar.",
                url
            });
        }else if(navigator.clipboard){
            await navigator.clipboard.writeText(url);
            status("Link copied", 2000);
        }else{
            prompt("Copy this link:", url);
        }
    }catch(error){
        if(error.name !== "AbortError") status("Could not share", 2000);
        return;
    }

    // Only signed-in shares are counted, so guests never write to the database
    if(!auth.currentUser) return;

    try{
        await updateDoc(doc(db, "posts", postId), { shares: increment(1) });
        await notify(post.uid, await me(), "share", "shared your post.");
    }catch(error){
        console.warn("Share count error:", error);
    }
}

// ---------- post menu ----------

async function isStaff(uid){
    const exists = async name => {
        try{ return (await getDoc(doc(db, name, uid))).exists(); }
        catch{ return false; }
    };
    return (await Promise.all([exists("admins"), exists("Owner")])).includes(true);
}

function menuItem(label, action, className = ""){
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.className = className;
    button.addEventListener("click", () => {
        document.querySelector(".menu")?.remove();
        action();
    });
    return button;
}

async function toggleMenu(){
    if(!requireLogin()) return;

    const open = document.querySelector(".menu");
    if(open){ open.remove(); return; }

    const menu = document.createElement("div");
    menu.className = "menu";
    menu.appendChild(menuItem("Report post", reportPost));
    document.querySelector(".post-preview").appendChild(menu);

    const uid = auth.currentUser.uid;
    if(post.uid === uid || await isStaff(uid)){
        menu.appendChild(menuItem("Delete post", deletePost, "danger"));
    }
}

async function reportPost(){
    const reason = prompt("Why are you reporting this post?")?.trim();
    if(!reason) return;

    try{
        const user = auth.currentUser;
        const details = `${reason}\n\nPost ID: ${postId}\n` +
            `${location.origin}/comments.html?postId=${encodeURIComponent(postId)}`;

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
        console.error("Report error:", error);
        alert("Unable to send report.");
    }
}

async function deletePost(){
    if(!confirm("Delete this post?")) return;
    try{
        await deleteDoc(doc(db, "posts", postId));
        location.href = "home.html";
    }catch(error){
        console.error("Delete error:", error);
        alert("Unable to delete post.");
    }
}

// ---------- the post ----------

function renderPost(){
    postContainer.innerHTML = `
        <article class="card post-preview">
            <button type="button" class="more" id="postMenuBtn" aria-label="Post options">${ICON.dots}</button>
            <div class="head">
                ${avatar(post)}
                <div class="who"><b>${profileLink(post)}</b><small>${esc(dateText(post.createdAt))}</small></div>
            </div>
            ${post.text ? `<div class="text">${esc(post.text)}</div>` : ""}
            ${post.image ? `<img class="media" src="${esc(post.image)}" alt="Post image">` : ""}
            ${post.video ? `<video class="media" src="${esc(post.video)}" controls playsinline preload="metadata"></video>` : ""}
            <div class="actions post">
                <button type="button" class="chip" id="postLikeBtn" aria-label="Like post" aria-pressed="false">
                    ${ICON.heart}<span class="like-count">${Number(post.likes) || 0}</span>
                </button>
                <button type="button" class="chip" id="postCommentBtn" aria-label="Comment">
                    ${ICON.comment}<span id="postCommentCount">${Number(post.comments) || 0}</span>
                </button>
                <button type="button" class="chip" id="postShareBtn" aria-label="Share post">
                    ${ICON.share}<span id="shareCount">${Number(post.shares) || 0}</span>
                </button>
            </div>
        </article>`;

    $("postMenuBtn").addEventListener("click", toggleMenu);
    $("postLikeBtn").addEventListener("click", event => likePost(event.currentTarget));
    $("postCommentBtn").addEventListener("click", () => { if(requireLogin()) textInput.focus(); });
    $("postShareBtn").addEventListener("click", sharePost);
}

function watchPost(){
    onSnapshot(doc(db, "posts", postId), snap => {

        if(!snap.exists()){
            post = null;
            postContainer.innerHTML = `<div class="empty">Post not found.</div>`;
            return;
        }

        const first = !post;
        post = snap.data();

        if(first){
            renderPost();
            loadMyLike($("postLikeBtn"), postId, ["postLikes", "likes"]);
            return;
        }

        if(!busy.has("post")){
            $("postLikeBtn").querySelector(".like-count").textContent = post.likes || 0;
        }
        $("postCommentCount").textContent = post.comments || 0;
        $("shareCount").textContent = post.shares || 0;

    }, error => {
        console.error("Post error:", error);
        postContainer.innerHTML = `<div class="empty">Unable to load this post.</div>`;
    });
}

// ---------- comments and replies ----------

function createComment(id, comment){

    const element = document.createElement("article");
    element.className = "card";
    element.innerHTML = `
        <div class="head">
            ${avatar(comment)}
            <div class="who">
                <b>${profileLink(comment)}</b>
                <small>@${esc(comment.username || "username")} · <span data-time>${esc(dateText(comment.createdAt))}</span></small>
            </div>
        </div>
        ${comment.text ? `<div class="text">${esc(comment.text)}</div>` : ""}
        ${comment.image ? `<img class="media" src="${esc(comment.image)}" alt="Comment image">` : ""}
        <div class="actions">
            <button type="button" class="chip" data-like aria-label="Like comment" aria-pressed="false">
                ${ICON.heart}<span class="like-count">${Number(comment.likes) || 0}</span>
            </button>
            <button type="button" class="chip" data-reply>${ICON.comment}Reply</button>
        </div>
        <div data-box></div>
        <div class="replies"></div>`;

    const like = element.querySelector("[data-like]");
    like.addEventListener("click", () => likeComment(id, like));
    element.querySelector("[data-reply]")
        .addEventListener("click", () => toggleReply(id, element));
    loadMyLike(like, id, ["commentLikes"]);

    const list = element.querySelector(".replies");
    const stop = onSnapshot(
        query(collection(db, "comments", id, "replies"), orderBy("createdAt", "asc")),
        snapshot => {
            list.innerHTML = snapshot.docs.map(item => {
                const reply = item.data();
                return `
                    <div class="reply">
                        <div class="head">
                            ${avatar(reply, "small")}
                            <div class="who"><b>${profileLink(reply)}</b><small>${esc(dateText(reply.createdAt))}</small></div>
                        </div>
                        <div class="text">${esc(reply.text)}</div>
                    </div>`;
            }).join("");
        },
        error => console.error("Replies error:", error)
    );

    return { element, stop };
}

function toggleReply(commentId, element){
    if(!requireLogin()) return;

    const box = element.querySelector("[data-box]");
    if(box.firstChild){ box.innerHTML = ""; return; }

    box.innerHTML = `
        <form class="reply-form">
            <input type="text" class="field" placeholder="Write a reply..." autocomplete="off">
            <button type="submit" class="send">Send</button>
        </form>`;

    const form = box.firstElementChild;
    const input = form.querySelector("input");
    const button = form.querySelector("button");
    input.focus();

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const text = input.value.trim();
        if(!text || button.disabled || !requireLogin()) return;
        button.disabled = true;

        try{
            const user = await me();
            const commentRef = doc(db, "comments", commentId);
            const comment = await getDoc(commentRef);
            if(!comment.exists()) return;

            await addDoc(collection(db, "comments", commentId, "replies"),
                { ...user, text, createdAt: serverTimestamp() });
            box.innerHTML = "";

            await updateDoc(commentRef, { replies: increment(1) });
            await notify(comment.data().uid, user, "comment_reply", "replied to your comment.", commentId);
        }catch(error){
            console.error("Reply error:", error);
            status("Failed to send reply", 2500);
            button.disabled = false;
        }
    });
}

function watchComments(){
    onSnapshot(
        query(collection(db, "comments"), where("postId", "==", postId), orderBy("createdAt", "desc")),
        snapshot => {
            const ids = new Set(snapshot.docs.map(item => item.id));

            comments.forEach((entry, id) => {
                if(!ids.has(id)){
                    entry.stop();
                    entry.element.remove();
                    comments.delete(id);
                }
            });

            if(snapshot.empty){
                commentList.innerHTML = `<div class="empty">No comments yet.</div>`;
                return;
            }

            if(!comments.size) commentList.innerHTML = "";

            snapshot.docs.forEach((item, index) => {
                const data = item.data();
                let entry = comments.get(item.id);

                if(!entry){
                    entry = createComment(item.id, data);
                    comments.set(item.id, entry);
                }else{
                    if(!busy.has(item.id)){
                        entry.element.querySelector("[data-like] .like-count").textContent = data.likes || 0;
                    }
                    entry.element.querySelector("[data-time]").textContent = dateText(data.createdAt);
                }

                if(commentList.children[index] !== entry.element){
                    commentList.insertBefore(entry.element, commentList.children[index] || null);
                }
            });
        },
        error => {
            console.error("Comments error:", error);
            commentList.innerHTML = `<div class="empty">Unable to load comments.</div>`;
        }
    );
}

// ---------- composer ----------

function showFile(){
    const file = imageInput.files[0];
    $("fileName").hidden = !file;
    $("fileName").querySelector("span").textContent = file ? `Photo: ${file.name}` : "";
}

$("photoBtn").addEventListener("click", () => { if(requireLogin()) imageInput.click(); });
imageInput.addEventListener("change", showFile);
$("removeFile").addEventListener("click", () => { imageInput.value = ""; showFile(); });
textInput.addEventListener("click", requireLogin);

$("composer").addEventListener("submit", async event => {
    event.preventDefault();
    if(!requireLogin() || !post) return;

    const button = $("sendCommentBtn");
    const text = textInput.value.trim();
    const file = imageInput.files[0];
    if(button.disabled || (!text && !file)) return;

    button.disabled = true;

    try{
        const user = await me();
        let image = "";

        if(file){
            status("Uploading image...");
            const form = new FormData();
            form.append("file", file);
            form.append("upload_preset", "vitalstar_upload");
            const response = await fetch(
                "https://api.cloudinary.com/v1_1/m0scmqqv/image/upload",
                { method: "POST", body: form }
            );
            image = (await response.json()).secure_url;
            if(!image) throw new Error("Image upload failed.");
        }

        status("Posting comment...");

        await addDoc(collection(db, "comments"), {
            postId, ...user, text, image,
            likes: 0, replies: 0,
            createdAt: serverTimestamp()
        });

        textInput.value = "";
        imageInput.value = "";
        showFile();
        status("Comment posted", 1500);

        // The comment is already saved, so a failure here is only logged
        try{
            await updateDoc(doc(db, "posts", postId), { comments: increment(1) });
            await notify(post.uid, user, "comment", "commented on your post.");
        }catch(error){
            console.warn("Comment count error:", error);
        }

    }catch(error){
        console.error("Comment error:", error);
        status("Failed to post comment", 2500);
    }finally{
        button.disabled = false;
    }
});

// ---------- start ----------

async function start(){
    await auth.authStateReady();

    if(!postId){
        postContainer.innerHTML = `<div class="empty">Post not found.</div>`;
        commentList.innerHTML = "";
        $("composer").hidden = true;
        return;
    }

    textInput.readOnly = !auth.currentUser;

    onAuthStateChanged(auth, user => {
        textInput.readOnly = !user;
        if(user) hideLogin();
    });

    watchPost();
    watchComments();
}

start();

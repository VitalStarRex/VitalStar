// ============================================================
// VITALSTAR — notifications-page.js
// Likes, comments, follows, messages and every group notification
// (joins, join requests, invites, posts, mentions, admin, subscriptions)
// ============================================================

import { auth, db } from "./firebase.js";
import {
  collection, query, where, orderBy, limit, onSnapshot,
  updateDoc, doc, getDoc, getDocs, addDoc, writeBatch,
  deleteDoc, runTransaction, increment, serverTimestamp, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


/* ============================================================
   DOM + STATE
============================================================ */

const list = document.getElementById("notifications");
if (!list) throw new Error("Notifications container not found.");

const items = new Map();        // notification id -> { ref, data }
let unsubscribe = null;
let markAllBtn = document.getElementById("markAllReadLink");

if (!markAllBtn) {              // older HTML without the button: create one
  markAllBtn = document.createElement("button");
  markAllBtn.id = "markAllReadLink";
  markAllBtn.type = "button";
  markAllBtn.className = "mark-all";
  markAllBtn.textContent = "Mark all as read";
  list.parentNode.insertBefore(markAllBtn, list);
}
markAllBtn.hidden = true;

const BASE_TITLE = document.title;


/* ============================================================
   HELPERS
============================================================ */

const esc = v => String(v ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));

/* Mountain picture for anyone without a photo (same as the Friends page) */
const DEFAULT_AVATAR = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
  '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3fb5"/><stop offset="1" stop-color="#f08fb0"/></linearGradient></defs>' +
  '<rect width="120" height="120" fill="url(#s)"/><circle cx="88" cy="32" r="12" fill="#ffe9a8"/>' +
  '<path d="M0 100 L38 44 L62 78 L80 58 L120 100 V120 H0Z" fill="#2a2f6b"/>' +
  '<path d="M0 108 L30 70 L52 98 L76 74 L120 112 V120 H0Z" fill="#171b45"/>' +
  '<path d="M38 44 L30 57 L38 54 L45 58Z" fill="#fff" opacity=".9"/></svg>');

document.addEventListener("error", e => {
  const i = e.target;
  if (i?.classList?.contains("avatar") && i.src !== DEFAULT_AVATAR) i.src = DEFAULT_AVATAR;
}, true);

function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

const skeleton = n => Array(n).fill(
  `<div class="skeleton"><i class="sk-av"></i><div class="sk-lines"><i></i><i></i></div></div>`).join("");

const emptyState = (icon, title, text) =>
  `<div class="empty"><div class="empty-icon">${icon}</div><strong>${title}</strong><p>${text}</p></div>`;

/* Only same-site http(s) links are allowed from a notification's custom url */
function safeUrl(u) {
  try {
    const x = new URL(u, location.href);
    return (x.protocol === "http:" || x.protocol === "https:") && x.origin === location.origin ? u : null;
  } catch { return null; }
}

const millis = ts => ts?.toMillis ? ts.toMillis() : 0;

function timeAgo(ms) {
  if (!ms) return "Just now";                    // serverTimestamp not resolved yet
  const s = Math.max(0, Date.now() - ms) / 1000;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const ICONS = {
  like: "❤️", comment: "💬", follow: "👤", message: "📩", group: "👥",
  group_join: "👋", group_join_request: "🙋", group_invite: "📨", group_post: "📝",
  group_post_like: "❤️", group_post_comment: "💬", group_message: "💬",
  group_admin: "🛡️", group_member: "👥", group_mention: "🔔", group_subscription: "⭐",
  friend_request: "🤝", friend_accepted: "🎉", mention: "🔔", system: "⚙️"
};
const iconOf = type => ICONS[type] || "🔔";

const textOf = n => n.text || n.message || "New notification";
const photoOf = n => n.senderPhoto || n.senderPhotoURL || n.photoURL || DEFAULT_AVATAR;
const applicantOf = n => n.requesterId || n.applicantId || n.senderId;

const GROUP_POST_TYPES = ["group_post", "group_post_like", "group_post_comment", "group_mention"];
const isGroupPost = n => Boolean(n.groupId && n.postId) && GROUP_POST_TYPES.includes(n.type);

/* Create a notification for another user */
function sendNotification(receiverId, text, extra = {}) {
  const me = auth.currentUser;
  return addDoc(collection(db, "notifications"), {
    receiverId, recipientId: receiverId,
    senderId: me.uid,
    senderName: me.displayName || "Group Admin",
    senderPhoto: me.photoURL || "", senderPhotoURL: me.photoURL || "",
    text, message: text,
    read: false, createdAt: serverTimestamp(),
    ...extra
  });
}


/* ============================================================
   DESTINATION  (group posts open group.html, never comments.html)
============================================================ */

function destinationOf(n) {
  const gid = n.groupId ? encodeURIComponent(n.groupId) : "";

  if (isGroupPost(n)) return `group.html?id=${gid}&tab=posts&postId=${encodeURIComponent(n.postId)}`;
  if (n.groupId && n.chatId) return `group.html?id=${gid}&tab=chat`;
  if (n.type === "group_join_request") return `group.html?id=${gid}&tab=members`;
  if (n.groupId) return `group.html?id=${gid}`;
  if (n.postId) return `comments.html?postId=${encodeURIComponent(n.postId)}`;
  if (n.chatId || n.conversationId) return `chat.html?id=${encodeURIComponent(n.chatId || n.conversationId)}`;
  if (n.url) return safeUrl(n.url);
  return null;
}


/* ============================================================
   PERMISSIONS
============================================================ */

async function canManageGroup(groupId, uid) {
  if (!groupId || !uid) return false;
  try {
    const g = await getDoc(doc(db, "groups", groupId));
    if (!g.exists()) return false;
    const grp = g.data();
    if ((grp.ownerId || grp.ownerUid || grp.createdBy || grp.creatorId) === uid) return true;

    const m = await getDoc(doc(db, "groups", groupId, "members", uid));
    if (!m.exists()) return false;
    const mem = m.data();
    return mem.status === "active" && ["owner", "admin", "moderator"].includes(mem.role);
  } catch (e) {
    console.error("Permission check:", e);
    return false;
  }
}


/* ============================================================
   JOIN REQUESTS
============================================================ */

const statusHTML = status => status === "approved"
  ? `<div class="join-status ok">✓ Request approved</div>`
  : `<div class="join-status no">✕ Request declined</div>`;

async function groupNameOf(groupId, fallback) {
  const snap = await getDoc(doc(db, "groups", groupId));
  return (snap.exists() && snap.data().name) || fallback || "the group";
}

async function approveJoinRequest(id) {
  const { ref, data: n } = items.get(id);
  const me = auth.currentUser;
  const applicantId = applicantOf(n);

  if (!n.groupId || !applicantId) throw new Error("This join request is missing information.");
  if (!(await canManageGroup(n.groupId, me.uid))) throw new Error("You do not have permission to approve this request.");

  const memberRef = doc(db, "groups", n.groupId, "members", applicantId);
  const groupRef = doc(db, "groups", n.groupId);

  await runTransaction(db, async tx => {
    const snap = await tx.get(memberRef);
    if (!snap.exists()) throw new Error("Join request no longer exists.");
    if (snap.data().status !== "pending") throw new Error("This request has already been processed.");
    tx.update(memberRef, { status: "active", role: "member", joinedAt: serverTimestamp() });
    tx.update(groupRef, { memberCount: increment(1) });
  });

  await updateDoc(ref, { read: true, requestStatus: "approved", processedAt: serverTimestamp(), processedBy: me.uid });

  const groupName = await groupNameOf(n.groupId, n.groupName);
  await sendNotification(applicantId, `Your request to join ${groupName} was approved.`, {
    type: "group_join", groupId: n.groupId, groupName,
    url: `group.html?id=${encodeURIComponent(n.groupId)}`
  });
}

async function rejectJoinRequest(id) {
  const { ref, data: n } = items.get(id);
  const me = auth.currentUser;
  const applicantId = applicantOf(n);

  if (!n.groupId || !applicantId) throw new Error("This join request is missing information.");
  if (!(await canManageGroup(n.groupId, me.uid))) throw new Error("You do not have permission to decline this request.");

  const memberRef = doc(db, "groups", n.groupId, "members", applicantId);
  const snap = await getDoc(memberRef);
  if (snap.exists() && snap.data().status === "pending") await deleteDoc(memberRef);

  await updateDoc(ref, { read: true, requestStatus: "rejected", processedAt: serverTimestamp(), processedBy: me.uid });

  const groupName = await groupNameOf(n.groupId, n.groupName);
  await sendNotification(applicantId, `Your request to join ${groupName} was declined.`, {
    type: "group_join", groupId: n.groupId, groupName,
    url: `group.html?id=${encodeURIComponent(n.groupId)}`
  });
}

async function handleJoinAction(act, card) {
  const id = card.dataset.id;
  const area = card.querySelector(".join-request-actions");
  const buttons = area.querySelectorAll("button");

  if (act === "decline" && !confirm("Decline this join request?")) return;

  buttons.forEach(b => (b.disabled = true));
  try {
    if (act === "approve") { await approveJoinRequest(id); area.innerHTML = statusHTML("approved"); toast("Request approved"); }
    else                   { await rejectJoinRequest(id);  area.innerHTML = statusHTML("rejected"); toast("Request declined"); }
  } catch (e) {
    console.error("Join request:", e);
    toast(e.message || "Something went wrong.");
    buttons.forEach(b => (b.disabled = false));
  }
}

function joinActionsHTML(n) {
  if (n.type !== "group_join_request") return "";
  const inner =
    n.requestStatus === "approved" ? statusHTML("approved") :
    n.requestStatus === "rejected" ? statusHTML("rejected") :
    `<button type="button" class="action-btn success" data-act="approve">Approve</button>
     <button type="button" class="action-btn danger" data-act="decline">Decline</button>`;
  return `<div class="join-request-actions">${inner}</div>`;
}


/* ============================================================
   FOLLOW BACK
   Same records as the profile page:
   users/{me}/following/{them} and users/{them}/followers/{me}
============================================================ */

let following = null;            // Set of user ids I follow (null while loading)
let stopFollowing = null;
const followBusy = new Set();

function watchFollowing(uid) {
  if (stopFollowing) stopFollowing();
  following = null;

  stopFollowing = onSnapshot(
    collection(db, "users", uid, "following"),
    snap => {
      following = new Set(snap.docs.map(d => d.id));
      paintFollowButtons();
    },
    error => console.error("Follow list:", error)
  );
}

function followHTML(n) {
  const id = n.senderId;
  if (n.type !== "follow" || !id || id === auth.currentUser?.uid) return "";
  return `<div class="follow-actions" style="margin-top:8px">
    <button type="button" class="action-btn" data-follow="${esc(id)}" data-type="${esc(n.type)}" hidden></button>
  </div>`;
}

function paintFollowButtons() {
  list.querySelectorAll("[data-follow]").forEach(button => {
    if (!following) return;                       // stays hidden until known
    const id = button.dataset.follow;
    const isFollowing = following.has(id);

    button.hidden = isFollowing;                  // only for people I don't follow yet
    button.parentElement.style.display = isFollowing ? "none" : "";   // CSS can't override this
    button.disabled = followBusy.has(id);
    button.textContent = "Follow back";
    button.classList.add("success");
  });
}

async function toggleFollow(targetId) {
  const me = auth.currentUser;
  if (!me || !following || followBusy.has(targetId)) return;

  followBusy.add(targetId);
  paintFollowButtons();

  const followingRef = doc(db, "users", me.uid, "following", targetId);
  const followerRef = doc(db, "users", targetId, "followers", me.uid);

  try {
    const nowFollowing = await runTransaction(db, async tx => {
      const existing = await tx.get(followingRef);
      if (existing.exists()) return false;        // already following, change nothing

      tx.set(followingRef, { followedAt: serverTimestamp() });
      tx.set(followerRef, { followedAt: serverTimestamp() });
      tx.update(doc(db, "users", me.uid), { followingCount: increment(1) });
      tx.update(doc(db, "users", targetId), { followersCount: increment(1) });
      return true;
    });

    if (nowFollowing) {
      toast("Following");
      await notifyFollow(targetId);
    }
  } catch (e) {
    console.error("Follow:", e);
    toast("Could not update. Please try again.");
  } finally {
    followBusy.delete(targetId);
    paintFollowButtons();
  }
}

/* A fixed id per pair, so following again never piles up duplicates */
async function notifyFollow(targetId) {
  const me = auth.currentUser;
  try {
    const snap = await getDoc(doc(db, "users", me.uid));
    const profile = snap.exists() ? snap.data() : {};
    const name = profile.fullName || profile.username || me.displayName || "VitalStar User";
    const photo = profile.profilePicture || profile.photoURL || me.photoURL || "";

    await setDoc(doc(db, "notifications", `follow_${me.uid}_${targetId}`), {
      receiverId: targetId, recipientId: targetId,
      senderId: me.uid,
      senderName: name,
      senderPhoto: photo, senderPhotoURL: photo,
      type: "follow",
      text: "started following you.", message: `${name} started following you.`,
      read: false, createdAt: serverTimestamp()
    });
  } catch (e) {
    console.warn("Follow notification:", e);      // the follow itself is saved
  }
}


/* ============================================================
   RENDER
============================================================ */

/* Label for the separate link button */
function linkLabel(n) {
  if (isGroupPost(n)) return "📝 View post in group";
  if (n.groupId && n.chatId) return "💬 Open group chat";
  if (n.type === "group_join_request") return "👥 View members";
  if (n.groupId) return "👥 View group";
  if (n.postId) return "📝 View post";
  if (n.chatId || n.conversationId) return "💬 Open chat";
  return "🔗 Open";
}

function linkHTML(n) {
  const dest = destinationOf(n);
  if (!dest) return "";
  return `<div style="margin-top:8px">
    <a class="action-btn" data-open href="${esc(dest)}" style="display:inline-block;text-decoration:none">${linkLabel(n)}</a>
  </div>`;
}

function nameHTML(n) {
  const name = `<strong>${esc(n.senderName || n.fullName || "Someone")}</strong>`;
  if (!n.senderId) return name;
  return `<a data-open href="profile.html?uid=${encodeURIComponent(n.senderId)}" style="color:inherit;text-decoration:none">${name}</a>`;
}

function cardHTML(id, n) {
  const unread = n.read !== true;
  const ms = millis(n.createdAt);

  const groupLabel = n.groupId && n.groupName
    ? `<div class="notification-meta">👥 ${esc(n.groupName)}</div>` : "";

  return `
  <div class="notification-card ${unread ? "unread" : "read"}" data-id="${esc(id)}" style="cursor:default">
    <img class="avatar" src="${esc(photoOf(n))}" alt="" loading="lazy">
    <div class="notification-text">
      <div class="notification-title">
        ${nameHTML(n)}
        ${unread ? `<span class="notification-new">NEW</span>` : ""}
      </div>
      <p>${iconOf(n.type)} ${esc(textOf(n))}</p>
      ${groupLabel}
      <time data-ms="${ms}">${esc(timeAgo(ms))}</time>
      ${joinActionsHTML(n)}
      ${linkHTML(n)}
      ${followHTML(n)}
    </div>
    ${unread ? `<span class="unread-dot" title="Unread"></span>` : ""}
  </div>`;
}

function render(snapshot) {
  items.clear();
  let unreadCount = 0;

  if (snapshot.empty) {
    list.innerHTML = emptyState("🔔", "No notifications yet", "Likes, comments, requests and updates will show up here.");
  } else {
    let html = "";
    snapshot.forEach(d => {
      const data = d.data();
      items.set(d.id, { ref: d.ref, data });
      if (data.read !== true) unreadCount++;
      html += cardHTML(d.id, data);
    });
    list.innerHTML = html;
    paintFollowButtons();
  }

  markAllBtn.hidden = unreadCount === 0;
  markAllBtn.textContent = unreadCount ? `Mark all as read (${unreadCount})` : "Mark all as read";
  document.title = unreadCount ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE;
}

/* keep "5m ago" labels fresh without re-rendering */
setInterval(() => {
  list.querySelectorAll("time[data-ms]").forEach(t => { t.textContent = timeAgo(Number(t.dataset.ms)); });
}, 60000);


/* ============================================================
   ACTIONS
============================================================ */

/* Marks it read, then opens the link or profile that was tapped */
async function openLink(id, href) {
  const entry = items.get(id);
  if (entry && entry.data.read !== true) {
    try { await updateDoc(entry.ref, { read: true }); }
    catch (e) { console.error("Mark read:", e); }      // still open it
  }
  location.href = href;
}

list.addEventListener("click", e => {
  const card = e.target.closest(".notification-card");
  if (!card) return;

  const follow = e.target.closest("[data-follow]");
  if (follow) { toggleFollow(follow.dataset.follow); return; }

  const act = e.target.closest("[data-act]");
  if (act) { handleJoinAction(act.dataset.act, card); return; }
  const link = e.target.closest("[data-open]");
  if (link) { e.preventDefault(); openLink(card.dataset.id, link.getAttribute("href")); }
});

markAllBtn.addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return;
  markAllBtn.disabled = true;

  try {
    const snap = await getDocs(query(
      collection(db, "notifications"),
      where("receiverId", "==", user.uid),
      where("read", "==", false)
    ));

    for (let i = 0; i < snap.docs.length; i += 450) {          // batches are limited to 500 writes
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 450).forEach(d => batch.update(d.ref, { read: true }));
      await batch.commit();
    }
    if (!snap.empty) toast("All caught up ✓");
  } catch (e) {
    console.error("Mark all read:", e);
    toast("Could not mark notifications as read.");
  } finally {
    markAllBtn.disabled = false;
  }
});


/* ============================================================
   AUTH + LIVE LISTENER
============================================================ */

auth.onAuthStateChanged(user => {
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  if (stopFollowing) { stopFollowing(); stopFollowing = null; }

  if (!user) { location.href = "login.html"; return; }

  list.innerHTML = skeleton(4);
  watchFollowing(user.uid);

  unsubscribe = onSnapshot(
    query(
      collection(db, "notifications"),
      where("receiverId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(50)
    ),
    render,
    error => {
      console.error("Notification listener:", error);
      list.innerHTML = emptyState("⚠️", "Could not load notifications", esc(error.message));
    }
  );
});
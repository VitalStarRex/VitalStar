// ============================================================
// VITALSTAR - home-community.js
// Discover new communities + trending activity on the home page
// ============================================================

import { auth, db } from "./firebase.js";
import {
  collection,
  query,
  where,
  getDocs,
  getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// This script is intentionally attached to the home content navigation only.
// It does not intercept unrelated links or the separate top-menu Communities link.
const feed = document.getElementById("feed");
const tabs = document.getElementById("homeContentTabs");
const oldSection = document.getElementById("vsGroupsSection");

if (oldSection) oldSection.hidden = true;

const panel = document.createElement("section");
panel.id = "vsCommunityPanel";
panel.hidden = true;
panel.setAttribute("aria-label", "Discover communities");

const stateBox = document.createElement("div");
const grid = document.createElement("div");
grid.id = "vsCommunityGrid";
panel.append(stateBox, grid);

if (feed) feed.before(panel);
else document.querySelector("main")?.append(panel);

function safeText(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showState(message, kind = "empty", retry = false) {
  stateBox.hidden = false;
  stateBox.className = `vs-state ${kind === "error" ? "vs-state-error" : "vs-state-empty"}`;
  stateBox.replaceChildren();
  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  stateBox.append(paragraph);
  if (retry) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "vs-state-btn";
    button.textContent = "Try again";
    button.addEventListener("click", loadGroups);
    stateBox.append(button);
  }
}

function renderSkeletons() {
  grid.setAttribute("aria-busy", "true");
  grid.innerHTML = Array.from({ length: 4 }, () =>
    '<div class="vs-g-card vs-g-skeleton"><div class="vs-sk-avatar"></div><div class="vs-sk-line"></div><div class="vs-sk-line short"></div><div class="vs-sk-btn"></div></div>'
  ).join("");
}

const LIST_SIZE = 10;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
let loadNumber = 0;

const listStyle = document.createElement("style");
listStyle.id = "vsCommunityStyles";
listStyle.textContent = `
  #vsCommunityPanel{width:100%;max-width:900px;margin:0 auto;padding:0 12px 110px;box-sizing:border-box}
  #vsCommunityPanel[hidden]{display:none!important}
  #vsCommunityPanel .vs-g-card{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:8px;padding:14px 10px;border-radius:18px;text-align:center;background:var(--vs-card,#0a1634);border:1px solid var(--vs-card-border,rgba(70,120,255,.42))}
  #vsCommunityPanel .vs-g-cover{display:block;align-self:stretch;height:78px;margin:-14px -10px 0;background:linear-gradient(140deg,#1d3fa8,#5b34c4 55%,#9b3c9e)}
  #vsCommunityPanel .vs-g-cover img{width:100%;height:100%;object-fit:cover;display:block}
  #vsCommunityPanel .vs-g-link{display:flex;flex-direction:column;align-items:center;gap:8px;max-width:100%;color:var(--vs-text,#fff);text-decoration:none;font-weight:800;font-size:13px}
  #vsCommunityPanel .vs-g-avatar{position:relative;width:58px;height:58px;margin-top:-38px;border:3px solid var(--vs-card,#0a1634);border-radius:18px;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:22px;color:#fff;background:linear-gradient(135deg,#6a3cff,#19c8ff)}
  #vsCommunityPanel .vs-g-avatar img{width:100%;height:100%;object-fit:cover}
  #vsCommunityPanel .vs-g-meta{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--vs-dim,#8396c4)}
  #vsCommunityPanel .vs-g-btn{width:100%;min-height:34px;border-radius:17px;background:#2563eb;color:#fff;font-size:12px;font-weight:800;margin-top:auto}
  #vsCommunityPanel .vs-g-heading{margin:14px 0 8px;font-size:15px;font-weight:850;color:var(--vs-text,#fff)}
  #vsCommunityPanel .vs-g-row{display:flex;flex-wrap:nowrap;gap:10px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}
  #vsCommunityPanel .vs-g-row>.vs-g-card{flex:0 0 172px;overflow:hidden;position:relative;scroll-snap-align:start}
  #vsCommunityPanel .vs-g-rank{position:absolute;top:8px;left:8px;min-width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#2563eb;color:#fff;font-size:12px;font-weight:900}
  #vsCommunityPanel .vs-g-note{margin:0;font-size:12px;color:var(--vs-dim,#8396c4)}
`;
if (!document.getElementById(listStyle.id)) document.head.append(listStyle);

function createdTime(data) {
  const value = data?.createdAt;
  if (value && typeof value.toMillis === "function") return value.toMillis();
  if (value instanceof Date) return value.getTime();
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function buildCard(group, user, rank, weekText = "") {
  const { id, data } = group;
  const name = safeText(data.name, "VitalStar Group");
  const avatar = safeText(data.avatarURL) || safeText(data.avatarUrl);
  const cover = safeText(data.coverURL) || safeText(data.coverUrl);
  const count = Number(data.memberCount ?? data.membersCount ?? 0);
  const privacy = safeText(data.privacy, safeText(data.type, "public"));
  const verified = data.verified === true;
  const href = `group.html?id=${encodeURIComponent(id)}`;
  const card = document.createElement("article");
  card.className = "vs-g-card";
  const safeName = escapeHTML(name);
  const initial = escapeHTML(name.slice(0, 1).toUpperCase());

  card.innerHTML = `
    <span class="vs-g-cover">${cover ? `<img src="${escapeHTML(cover)}" alt="" loading="lazy">` : ""}</span>
    <span class="vs-g-rank">${rank}</span>
    <a class="vs-g-link" href="${href}">
      <span class="vs-g-avatar">${avatar ? `<img src="${escapeHTML(avatar)}" alt="" loading="lazy">` : initial}</span>
      <span class="vs-g-name">${safeName}${verified ? '<span class="vs-g-verified" aria-label="Verified">✓</span>' : ""}</span>
    </a>
    <div class="vs-g-meta">
      <span>👥 ${Number.isFinite(count) && count >= 0 ? count.toLocaleString() : "0"} members</span>
      <span class="vs-g-tag">${privacy.toLowerCase() === "private" ? "Private" : "Public"}</span>
    </div>
    ${weekText ? `<p class="vs-g-note">${escapeHTML(weekText)}</p>` : ""}
    <a class="vs-g-btn ${user ? "is-primary" : ""}" href="${href}">${user ? "View group" : "Explore group"}</a>`;

  card.querySelector(".vs-g-cover img")?.addEventListener("error", event => event.currentTarget.remove(), { once: true });
  card.querySelector(".vs-g-avatar img")?.addEventListener("error", event => {
    const image = event.currentTarget;
    image.remove();
    const avatarBox = card.querySelector(".vs-g-avatar");
    if (avatarBox) avatarBox.textContent = name.slice(0, 1).toUpperCase();
  }, { once: true });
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

async function weeklyActivity(group) {
  const since = new Date(Date.now() - WEEK_MS);
  const countSince = async (subcollection, field) => {
    try {
      const result = await getCountFromServer(query(
        collection(db, "groups", group.id, subcollection),
        where(field, ">=", since)
      ));
      return result.data().count || 0;
    } catch (error) {
      // Missing permissions or a missing activity collection should not
      // prevent the new-community list from loading.
      console.warn(`VitalStar community activity unavailable (${group.id}/${subcollection}):`, error);
      return 0;
    }
  };
  const [posts, joins] = await Promise.all([
    countSince("posts", "createdAt"),
    countSince("members", "joinedAt")
  ]);
  return { ...group, posts, joins, score: posts + joins };
}

async function loadGroups() {
  const number = ++loadNumber;
  renderSkeletons();
  stateBox.hidden = true;
  try {
    await auth.authStateReady();
    const user = auth.currentUser;
    const snapshot = await getDocs(collection(db, "groups"));
    const groups = snapshot.docs
      .map(doc => ({ id: doc.id, data: doc.data() }))
      .filter(group => group.data && group.data.isDeleted !== true && group.data.deleted !== true)
      .sort((a, b) => createdTime(b.data) - createdTime(a.data));

    const trending = (await Promise.all(groups.map(weeklyActivity)))
      .filter(group => group.score > 0)
      .sort((a, b) => b.score - a.score || createdTime(b.data) - createdTime(a.data))
      .slice(0, LIST_SIZE);

    if (number !== loadNumber) return;
    grid.setAttribute("aria-busy", "false");
    grid.replaceChildren();

    if (!groups.length) {
      showState("No groups are available yet. Create a group or browse all groups.");
      return;
    }

    addList("🆕 New communities", groups.slice(0, LIST_SIZE).map((group, index) => buildCard(group, user, index + 1)), "");
    addList("🔥 Trending this week", trending.map((group, index) =>
      buildCard(group, user, index + 1, `${group.posts} new posts · ${group.joins} joined`)
    ), "No community activity in the last 7 days.");
  } catch (error) {
    if (number !== loadNumber) return;
    console.error("VitalStar Discover Groups error:", error);
    grid.replaceChildren();
    grid.setAttribute("aria-busy", "false");
    showState("Groups could not load. Check your connection or Firebase access, then try again.", "error", true);
  }
}

function showCommunities(show) {
  panel.hidden = !show;
  if (feed) feed.hidden = show;
  if (show) loadGroups();
}

if (tabs) {
  tabs.addEventListener("click", event => {
    const tab = event.target.closest("[data-home-tab]");
    if (!tab || !tabs.contains(tab)) return;
    const selected = tab.dataset.homeTab;
    if (selected === "communities") {
      event.preventDefault();
      showCommunities(true);
      tabs.querySelectorAll("[data-home-tab]").forEach(item => {
        item.classList.toggle("active", item === tab);
        item.setAttribute("aria-current", item === tab ? "page" : "false");
      });
    } else if (selected === "posts") {
      showCommunities(false);
      tabs.querySelectorAll("[data-home-tab]").forEach(item => {
        item.classList.toggle("active", item === tab);
        item.setAttribute("aria-current", item === tab ? "page" : "false");
      });
    }
    // Videos keeps its existing link and existing video-page behavior.
  });
}

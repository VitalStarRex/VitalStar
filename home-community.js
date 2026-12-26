// ============================================================
// VITALSTAR - home-community.js
// New communities + trending this week (home page)
// ============================================================

import { auth, db } from "./firebase.js";

import {
    collection, query, where, getDocs, getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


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
// Which of the three home buttons was tapped?
const TABS = ["Posts", "Videos", "Communities"];

function showCommunities(show) {
  panel.hidden = !show;
  if (feed) feed.style.display = show ? "none" : "";
  if (show) loadGroups();
}

// Runs before the button's own action, so Communities stays on this page
window.addEventListener("click", event => {
  const tab = event.target.closest?.("button, a, [role='tab'], [onclick]");
  const label = tab?.textContent.trim();
  if (!TABS.includes(label)) return;

  // The top menu also has a "Communities" tile. Only handle the row with Posts and Videos.
  let row = tab.parentElement;
  while (row && row !== document.body &&
         !(row.textContent.includes("Posts") && row.textContent.includes("Videos"))) {
    row = row.parentElement;
  }
  if (!row || row === document.body || row.textContent.includes("Friends")) return;

  if (label !== "Communities") {
    showCommunities(false);
    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  row.querySelectorAll(".vs-tab").forEach(item => item.classList.toggle("is-active", item === tab));
  showCommunities(true);
  // Tell home.js to stop loading posts
  window.dispatchEvent(new CustomEvent("vs:tab", { detail: label }));
}, true);

}

import { auth, db, escapeHtml, isAdmin } from "./helpers.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { spinner, errorBox, app, session } from "./core.js";

const userLabel = document.getElementById("vt-user");
const adminLink = document.getElementById("nav-admin");
const nav = document.querySelector(".vt-nav");

// Page names come from this table only, never from the address bar.
const ROUTES = [
  { re: /^\/$/, page: "tasks", nav: "/" },
  { re: /^\/task\/([^/]+)$/, page: "task", nav: "/", keys: ["id"] },
  { re: /^\/post$/, page: "post", nav: "/post" },
  { re: /^\/my-tasks$/, page: "my-tasks", nav: "/my-tasks" },
  { re: /^\/review\/([^/]+)$/, page: "review", nav: "/my-tasks", keys: ["id"] },
  { re: /^\/wallet$/, page: "wallet", nav: "/wallet" },
  { re: /^\/admin$/, page: "admin", nav: "/admin" },
];

const PAGES = {
  auth: (ctx) => import("./page-auth.js").then((m) => m.renderAuth(ctx)),
  tasks: (ctx) => import("./page-tasks.js").then((m) => m.renderTasks(ctx)),
  task: (ctx) => import("./page-tasks.js").then((m) => m.renderTask(ctx)),
  post: (ctx) => import("./page-post.js").then((m) => m.renderPost(ctx)),
  "my-tasks": (ctx) => import("./page-mine.js?v=2").then((m) => m.renderMyTasks(ctx)),
  review: (ctx) => import("./page-mine.js?v=2").then((m) => m.renderReview(ctx)),
  wallet: (ctx) => import("./page-wallet.js").then((m) => m.renderWallet(ctx)),
  admin: (ctx) => import("./page-admin.js").then((m) => m.renderAdmin(ctx)),
};



let routeToken = 0;
let cleanup = null;

/* ---------- helpers ---------- */

function parseHash() {
  const raw = location.hash.slice(1) || "/";
  const [path, queryString = ""] = raw.split("?");
  return { path: path || "/", query: new URLSearchParams(queryString) };
}

function go(path) {
  const target = "#" + path;

  if (location.hash === target) {
    route();
  } else {
    location.hash = target;
  }
}

function markNav(active) {
  document.querySelectorAll(".vt-nav a").forEach((link) => {
    if (link.dataset.route === active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function drawHeader() {
  const user = session.user;

  if (nav) nav.style.display = user ? "" : "none";
  if (adminLink) adminLink.hidden = !session.admin;

  if (!user) {
    userLabel.textContent = "";
    return;
  }

  const icon = (path) =>
    `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const userIcon = icon('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>');
  const homeIcon = icon('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>');
  const row = "display:inline-flex;align-items:center;gap:6px";

  userLabel.style.cssText = "display:inline-flex;align-items:center;gap:12px;min-width:0";
  userLabel.innerHTML = `
    <span style="${row};min-width:0">${userIcon}<span id="vt-name" style="max-width:38vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(user.displayName || "")}</span></span>
    <a class="vt-link" href="https://vitalstar.web.app/home.html" style="${row};text-decoration:none">${homeIcon}Home</a>`;

  showFullName(user);
}

// The full name comes from the main Vitalstar profile: users/{userId}
async function showFullName(user) {
  let name = user.displayName || "";
  try {
    const data = (await getDoc(doc(db, "users", user.uid))).data() || {};
    name =
      data.fullName || data.fullname || data.full_name || data.name || data.displayName ||
      [data.firstName, data.lastName].filter(Boolean).join(" ") || name;
  } catch {
    /* keep the sign-in name */
  }
  const label = document.getElementById("vt-name");
  if (label && session.user?.uid === user.uid) label.textContent = name || "My account";
}

function runCleanup() {
  if (typeof cleanup === "function") {
    try {
      cleanup();
    } catch {
      /* ignore */
    }
  }
  cleanup = null;
}

/* ---------- the router ---------- */

async function route() {
  if (!session.ready) return;

  const token = ++routeToken;
  runCleanup();

  const isCurrent = () => token === routeToken;
  const { path, query } = parseHash();

  app.innerHTML = spinner();

  try {
    let pageName;
    let params = {};
    let activeNav = null;

    if (!session.user) {
      pageName = "auth";
    } else {
      const match = ROUTES.map((r) => ({ r, m: path.match(r.re) })).find((x) => x.m);

      if (!match) {
        app.innerHTML = `<div class="vt-card"><h1 class="vt-h1">Page not found</h1><a href="#/">Go to tasks</a></div>`;
        markNav(null);
        return;
      }

      pageName = match.r.page;
      activeNav = match.r.nav;

      (match.r.keys || []).forEach((key, i) => {
        try {
          params[key] = decodeURIComponent(match.m[i + 1]);
        } catch {
          params[key] = "";
        }
      });
    }

    markNav(activeNav);

    const mod = { render: PAGES[pageName] };
    if (!isCurrent()) return;

    const result = await mod.render({
      app,
      user: session.user,
      params,
      query,
      isAdmin: session.admin,
      go,
      isCurrent,
    });

    if (typeof result === "function") {
      if (isCurrent()) cleanup = result;
      else result();
    }

    if (isCurrent()) {
      window.scrollTo(0, 0);
      app.focus({ preventScroll: true });
    }
  } catch (error) {
    if (isCurrent()) app.innerHTML = errorBox(error);
  }
}

/* ---------- start ---------- */

window.addEventListener("hashchange", route);

onAuthStateChanged(auth, async (user) => {
  session.user = user;
  session.admin = false;
  drawHeader();

  if (user) {
    session.admin = await isAdmin(user.uid);
    drawHeader();
  }

  session.ready = true;
  route();
});

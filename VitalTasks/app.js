/* =========================================
   VITALTASKS: ROUTER
   The only script index.html loads. It watches the sign-in state and
   the #hash in the address bar, then draws the right page into <main>.

   Each page lives in VitalTasks/<name>.js and exports:
     export async function render(ctx)
   ctx = { app, user, params, query, isAdmin, go(path), isCurrent() }
   render may return a function; it is called when leaving the page.
========================================= */

import { auth, isAdmin, escapeHtml } from "./VitalTasks/helpers.js";
import { spinner, errorBox } from "./VitalTasks/ui.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const app = document.getElementById("app");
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

const session = { user: null, admin: false, ready: false };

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

  const name = user.email || "Signed in";
  userLabel.innerHTML =
    `${escapeHtml(name)} · <button type="button" class="vt-link" id="vt-signout">Sign out</button>`;

  document.getElementById("vt-signout").addEventListener("click", async () => {
    try {
      await signOut(auth);
      location.hash = "#/";
    } catch {
      /* ignore */
    }
  });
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

    const mod = await import(`./VitalTasks/${pageName}.js`);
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

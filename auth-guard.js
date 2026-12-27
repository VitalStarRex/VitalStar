import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  collection, query, where, getDocs, doc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// Who may see a picture
const OWNER_UID = "FvbfTXi65VgpuPtBxr8kGzBRLRr1";

let viewerUid = null;
let viewerInfo = null;

async function loadViewer(uid){

    const exists = name => getDoc(doc(db, name, uid))
        .then(snap => snap.exists())
        .catch(() => false);

    const friends = getDocs(query(
        collection(db, "friends"),
        where("users", "array-contains", uid)
    ))
        .then(snap => new Set(snap.docs.flatMap(d => d.data().users || [])))
        .catch(() => new Set());   // if unsure, keep photos hidden

    const [ids, admin, owner] =
        await Promise.all([friends, exists("admins"), exists("Owner")]);

    return { friends: ids, staff: admin || owner || uid === OWNER_UID };
}

// uid = whose picture it is, data = that person's "users" document
async function canSeePhoto(uid, data){

    if(data?.photoPrivacy !== "friends" && data?.profilePrivacy !== "friends"){
        return true;
    }

    await auth.authStateReady();

    const me = auth.currentUser?.uid;

    if(!me){
        return false;
    }

    if(me === uid){
        return true;
    }

    if(me !== viewerUid){
        viewerUid = me;
        viewerInfo = loadViewer(me);
    }

    const viewer = await viewerInfo;

    return viewer.staff || viewer.friends.has(uid);
}


const AVATAR = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
  '<rect width="100" height="100" fill="#151a2d"/>' +
  '<circle cx="50" cy="39" r="19" fill="#7c35ff"/>' +
  '<path d="M18 90c3-25 17-34 32-34s29 9 32 34z" fill="#00cfff"/></svg>'
);

// Picture links this viewer is not allowed to see
const hidden = new Set();

function check(img) {
  if (hidden.has(img.getAttribute("src"))) {
    img.src = AVATAR;
  }
}

async function loadHidden() {

  // Friends-only pictures, and locked profiles
  const results = await Promise.all(
    ["photoPrivacy", "profilePrivacy"].map((field) =>
      getDocs(query(collection(db, "users"), where(field, "==", "friends"))))
  );

  await Promise.all(results.flatMap((snap) => snap.docs).map(async (user) => {
    const data = user.data();
    const url = data.profilePicture || data.photoURL;
    if (url && !(await canSeePhoto(user.id, data))) {
      hidden.add(url);
    }
  }));

  // Never hide your own picture, even if another record has the same link
  const me = auth.currentUser?.uid;
  if (me) {
    const mine = (await getDoc(doc(db, "users", me))).data();
    hidden.delete(mine?.profilePicture);
    hidden.delete(mine?.photoURL);
  }

  if (!hidden.size) return;

  // Pictures already on the page, then any added or changed later
  document.querySelectorAll("img").forEach(check);

  new MutationObserver((changes) => {
    changes.forEach((change) => {
      if (change.type === "attributes") {
        if (change.target.tagName === "IMG") check(change.target);
        return;
      }
      change.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.tagName === "IMG") check(node);
        node.querySelectorAll("img").forEach(check);
      });
    });
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["src"]
  });
}

let started = false;

onAuthStateChanged(auth, (user) => {

  // Add data-no-redirect to a page's <body> to let visitors stay on it
  if (!user && !document.body.hasAttribute("data-no-redirect")) {
    window.location.href = "login.html";
    return;
  }

  if (!started) {
    started = true;
    loadHidden().catch((error) => console.warn("Photo privacy:", error));
  }

});

// Surprise gift pop-up for home.html. Keep beside home.html and firebase.js.
import { auth, db } from "./firebase.js";
import { collection, query, where, onSnapshot, doc, getDoc, updateDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// The Gift Shop page, opened on its Inventory tab
const GIFTS = "gift/index.html#inventory";

const style = document.createElement("style");
style.textContent = `
#giftpop{margin:auto;width:min(330px,90vw);padding:30px 22px 22px;border:0;border-radius:28px;overflow:hidden;text-align:center;font-family:system-ui,sans-serif;color:#fff;background:radial-gradient(circle at 50% 0,#6a3cff,#14246b 55%,#070d2b);box-shadow:0 0 0 2px #ffc83a99,0 0 45px #6a3cffaa}
#giftpop[open]{animation:gp-in .6s cubic-bezier(.2,1.5,.4,1)}
#giftpop::backdrop{background:#02040fcc;backdrop-filter:blur(6px)}
#giftpop .gp-box{position:relative;z-index:1;display:block;margin:0 auto 10px;border:0;background:none;font-size:86px;line-height:1.2;cursor:pointer;filter:drop-shadow(0 0 18px #ffc83a);animation:gp-bounce 1.6s ease-in-out infinite}
#giftpop .gp-box.shake{animation:gp-shake .6s}
#giftpop h3{margin:0;font-size:27px;color:#ffc83a}
#giftpop p{margin:8px 0 22px;font-size:15px;color:#dbe6ff}
#giftpop .gp-row{position:relative;z-index:1;display:flex;gap:10px}
#giftpop .gp-row>*{flex:1;padding:13px 8px;border:0;border-radius:14px;font:700 14px system-ui,sans-serif;text-decoration:none;cursor:pointer;transition:transform .15s}
#giftpop .gp-row>*:active{transform:scale(.95)}
#giftpop .gp-later{background:#ffffff1f;color:#fff}
#giftpop .gp-go{background:linear-gradient(135deg,#ffd75a,#ff9f1c);color:#1b1200;box-shadow:0 6px 18px #ffb02e66}
#giftpop i{position:absolute;left:50%;top:80px;width:8px;height:13px;border-radius:2px;pointer-events:none}
html[data-theme="light"] #giftpop{color:#101a3d;background:radial-gradient(circle at 50% 0,#d9ccff,#fff 60%)}
html[data-theme="light"] #giftpop h3{color:#a66a00}
html[data-theme="light"] #giftpop p{color:#56658f}
html[data-theme="light"] #giftpop .gp-later{background:#e6eaf7;color:#101a3d}
@keyframes gp-in{from{opacity:0;transform:scale(.4) rotate(-8deg)}}
@keyframes gp-bounce{50%{transform:translateY(-9px) scale(1.05)}}
@keyframes gp-shake{20%{transform:rotate(-18deg)}40%{transform:rotate(16deg)}60%{transform:rotate(-12deg)}80%{transform:rotate(8deg) scale(1.2)}}
@media(prefers-reduced-motion:reduce){#giftpop,#giftpop *{animation:none!important}#giftpop i{display:none}}`;
document.head.append(style);

const pop = document.createElement("dialog");
pop.id = "giftpop";
pop.setAttribute("aria-labelledby", "gp-title");
pop.innerHTML = `<button type="button" class="gp-box" aria-label="Shake the gift">🎁</button>
<h3 id="gp-title">Congratulations</h3><p>Someone sent you a gift</p>
<div class="gp-row"><button type="button" class="gp-later">Not now</button><a class="gp-go" href="${GIFTS}">Check out</a></div>`;
document.body.append(pop);
const box = pop.querySelector(".gp-box");

function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let n = 0; n < 40; n++) {
    const bit = document.createElement("i");
    bit.style.background = ["#ffc83a", "#19c8ff", "#ff3b6b", "#32df72", "#b18cff"][n % 5];
    pop.append(bit);
    const x = (Math.random() - .5) * 320;
    bit.animate([
      { transform: "none", opacity: 1 },
      { transform: `translate(${x}px,${-30 - Math.random() * 60}px) rotate(180deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${x * 1.2}px,${160 + Math.random() * 90}px) rotate(540deg)`, opacity: 0 }
    ], { duration: 1200 + Math.random() * 700, easing: "ease-out" }).onfinish = () => bit.remove();
  }
}

box.onclick = () => {
  box.classList.remove("shake");
  void box.offsetWidth;
  box.classList.add("shake");
  navigator.vibrate?.(60);
  confetti();
};
pop.querySelector(".gp-later").onclick = () => pop.close();
// So Back from the shop does not bring the pop-up up again
pop.querySelector(".gp-go").onclick = () => pop.close();

let stop = null, timer, session = 0;
auth.onAuthStateChanged(async user => {
  const current = ++session;
  stop?.(); clearTimeout(timer); stop = null;
  if (pop.open) pop.close();
  if (!user) return;

  const key = `giftSeen_${user.uid}`;
  const local = () => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } };
  const userRef = doc(db, "users", user.uid);

  // Gifts already announced, saved on the account so it survives logout and new devices
  const done = new Set(local());
  try {
    const profile = await getDoc(userRef);
    (profile.data()?.seenGiftPopups || []).forEach(id => done.add(id));
  } catch (err) {
    console.error("Gift pop-up (load):", err);
  }
  if (current !== session) return;   // logged out or switched while loading

  const q = query(collection(db, "notifications"), where("receiverId", "==", user.uid), where("type", "==", "gift"));
  const waiting = new Map(); // notification id -> gift id
  stop = onSnapshot(q, snap => {
    const weekAgo = Date.now() - 7 * 86400000;
    snap.docs.forEach(d => {
      const n = d.data();
      if (n.giftId && !done.has(d.id) && (n.createdAt?.toMillis() ?? Date.now()) > weekAgo) waiting.set(d.id, n.giftId);
    });
    if (!waiting.size) return;
    clearTimeout(timer);
    // A short pause so it arrives as a surprise; each gift pops up only once.
    timer = setTimeout(async () => {
      let opened;
      try { opened = await openedStatus(user); }
      catch (err) { console.error("Gift pop-up (check):", err); return; }
      if (current !== session) return;
      const known = [...waiting].filter(([id, gift]) => !done.has(id) && opened.has(gift));
      if (!known.length) return;
      const ids = known.map(([id]) => id);
      ids.forEach(id => { done.add(id); waiting.delete(id); });
      try { localStorage.setItem(key, JSON.stringify([...done].slice(-200))); } catch {}
      updateDoc(userRef, { seenGiftPopups: arrayUnion(...ids) })
        .catch(err => console.error("Gift pop-up (save):", err));
      if (known.every(([, gift]) => opened.get(gift))) return; // all opened already
      if (!pop.open) pop.showModal();
      confetti();
    }, 1500);
  }, err => console.error("Gift pop-up:", err));
});

// Gift id -> opened or not, from the same service the shop uses
async function openedStatus(user) {
  const key = "sb_publishable_zhN5XgU9fBK13yIsoEOXhQ_pPTHWyyl";
  const res = await fetch("https://dianyuelopltzxpqhofb.supabase.co/functions/v1/gifts", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}`, "X-Firebase-ID-Token": await user.getIdToken() },
    body: JSON.stringify({ action: "inbox" }),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`Inbox check failed (${res.status})`);
  const { gifts } = await res.json();
  return new Map(gifts.map(g => [g.id, Boolean(g.opened)]));
}

// VitalStar active days: 5 minutes on screen in a day = 1 active day.
// Add to every page:  <script type="module" src="activity.js"></script>
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const NEEDED_SECONDS = 5 * 60;
const STEP = 5; // check every 5 seconds
let timer = null;

// Days change at midnight UTC (1 a.m. in Nigeria), the same as the rules
const dayOf = date => date.toISOString().slice(0, 10);

// Time is kept on the phone so it adds up while moving between pages
function readSeconds(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
}
function saveSeconds(key, seconds) {
    try { localStorage.setItem(key, String(seconds)); } catch {}
}

onAuthStateChanged(auth, async user => {
    clearInterval(timer);
    if (!user) return;

    const record = doc(db, "activity", user.uid);
    const today = dayOf(new Date());

    try {
        const snap = await getDoc(record);
        const data = snap.data() || {};
        const isToday = stamp => !!stamp?.toDate && dayOf(stamp.toDate()) === today;

        if (isToday(data.claimedAt)) return; // already counted today

        // Tell the server when today's visit began
        if (!snap.exists()) await setDoc(record, { days: 0, startedAt: serverTimestamp() });
        else if (!isToday(data.startedAt)) await updateDoc(record, { startedAt: serverTimestamp() });
    } catch (error) {
        console.warn("Activity could not start:", error);
        return;
    }

    const key = `vs-active:${user.uid}:${today}`;
    let seconds = readSeconds(key);
    let busy = false;

    timer = setInterval(async () => {
        if (document.hidden || busy) return; // paused when minimised or screen off

        seconds = Math.max(seconds, readSeconds(key)) + STEP;
        saveSeconds(key, seconds);
        if (seconds < NEEDED_SECONDS || seconds % 30 !== 0) return;

        busy = true;
        try {
            await updateDoc(record, { days: increment(1), claimedAt: serverTimestamp() });
            clearInterval(timer);
        } catch (error) {
            console.warn("Activity not counted yet:", error); // tries again in 30 seconds
        } finally {
            busy = false;
        }
    }, STEP * 1000);
});

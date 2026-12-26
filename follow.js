import { auth, db } from "./firebase.js";

import {
    doc,
    getDoc,
    setDoc,
    onSnapshot,
    increment,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const followBtn = document.getElementById("followBtn");
const followers = document.getElementById("followers");

const params = new URLSearchParams(window.location.search);
const profileUid = params.get("uid") || params.get("id"); // same as profile.js

let saved = null;    // what Firebase has (null = still loading)
let wanted = null;   // what the screen shows after your taps
let saving = false;

function showState(isFollowing) {
    followBtn.textContent = isFollowing ? "✓ Following" : "➕ Follow";
    followBtn.setAttribute("aria-pressed", String(isFollowing));
}

// Add 1 or take away 1 from the number on the screen
function changeCount(step) {
    const now = Number(followers?.textContent);
    if (followers && Number.isInteger(now)) {
        followers.textContent = Math.max(0, now + step);
    }
}

// Show the correct button as soon as the page opens, and keep it current
async function watchFollowState() {

    await auth.authStateReady();

    const user = auth.currentUser;

    if (!user || !profileUid) return;

    if (profileUid === user.uid) {
        followBtn.style.display = "none";
        return;
    }

    onSnapshot(
        doc(db, "users", user.uid, "following", profileUid),
        (snap) => {
            // While saving, don't let older data undo a newer tap
            if (saving) return;
            saved = wanted = snap.exists();
            showState(saved);
        },
        (error) => console.error("Follow state:", error)
    );
}

// One notification per follower, so following again adds no duplicates
async function notifyFollow(user) {

    try {

        const snap = await getDoc(doc(db, "users", user.uid));
        const me = snap.exists() ? snap.data() : {};
        const name = me.fullName || me.username || "Someone";
        const photo = me.profilePicture || "";

        await setDoc(doc(db, "notifications", `follow_${user.uid}_${profileUid}`), {
            receiverId: profileUid,
            recipientId: profileUid,
            senderId: user.uid,
            senderName: name,
            senderPhoto: photo,
            senderPhotoURL: photo,
            text: "started following you.",
            message: `${name} started following you.`,
            type: "follow",
            read: false,
            createdAt: serverTimestamp()
        });

    } catch (error) {
        console.warn("Follow notification:", error);
    }
}

// Save "follow" (true) or "unfollow" (false) to Firebase
function writeFollow(user, follow) {

    const followingRef = doc(db, "users", user.uid, "following", profileUid);
    const followerRef = doc(db, "users", profileUid, "followers", user.uid);
    const myRef = doc(db, "users", user.uid);
    const profileRef = doc(db, "users", profileUid);

    // Both records and both counts change together, or not at all
    return runTransaction(db, async (transaction) => {

        const existing = await transaction.get(followingRef);

        // Already saved that way, so don't count it twice
        if (existing.exists() === follow) return;

        const step = follow ? 1 : -1;

        if (follow) {
            transaction.set(followingRef, { followedAt: serverTimestamp() });
            transaction.set(followerRef, { followedAt: serverTimestamp() });
        } else {
            transaction.delete(followingRef);
            transaction.delete(followerRef);
        }

        transaction.update(myRef, { followingCount: increment(step) });
        transaction.update(profileRef, { followersCount: increment(step) });
    });
}

async function save(user) {

    if (saving) return; // the loop below will pick up the new tap

    saving = true;

    try {

        // Keep saving until Firebase matches the screen
        while (saved !== wanted) {
            const target = wanted;
            await writeFollow(user, target);
            saved = target;
            if (target) notifyFollow(user); // no await: don't make taps wait
        }

    } catch (error) {

        // Saving failed: put the old button and number back
        if (wanted !== saved) changeCount(saved ? 1 : -1);
        wanted = saved;
        showState(saved);
        console.error(error);
        alert(error.message);

    } finally {
        saving = false;
    }

    // Then show the saved total, in case other people followed too
    try {
        const profile = await getDoc(doc(db, "users", profileUid));
        if (followers && profile.exists() && !saving && saved === wanted) {
            followers.textContent = Math.max(0, profile.data().followersCount || 0);
        }
    } catch (error) {
        console.warn("Follower count:", error);
    }
}

followBtn.addEventListener("click", () => {

    const user = auth.currentUser;

    if (!user || !profileUid || profileUid === user.uid || wanted === null) return;

    // Change the screen first, save second
    wanted = !wanted;
    showState(wanted);
    changeCount(wanted ? 1 : -1);

    save(user);
});

watchFollowState();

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

const profileUid = new URLSearchParams(window.location.search).get("uid");

let busy = false;

function showState(isFollowing) {
    followBtn.textContent = isFollowing ? "✓ Following" : "➕ Follow";
    followBtn.setAttribute("aria-pressed", String(isFollowing));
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
        (snap) => showState(snap.exists()),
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

followBtn.addEventListener("click", async () => {

    const user = auth.currentUser;

    if (!user || !profileUid || profileUid === user.uid || busy) return;

    busy = true;
    followBtn.disabled = true;

    try {

        const followingRef = doc(db, "users", user.uid, "following", profileUid);
        const followerRef = doc(db, "users", profileUid, "followers", user.uid);
        const myRef = doc(db, "users", user.uid);
        const profileRef = doc(db, "users", profileUid);

        // Both records and both counts change together, or not at all
        const nowFollowing = await runTransaction(db, async (transaction) => {

            const existing = await transaction.get(followingRef);
            const step = existing.exists() ? -1 : 1;

            if (existing.exists()) {
                transaction.delete(followingRef);
                transaction.delete(followerRef);
            } else {
                transaction.set(followingRef, { followedAt: serverTimestamp() });
                transaction.set(followerRef, { followedAt: serverTimestamp() });
            }

            transaction.update(myRef, { followingCount: increment(step) });
            transaction.update(profileRef, { followersCount: increment(step) });

            return step === 1;
        });

        showState(nowFollowing);

        if (nowFollowing) await notifyFollow(user);

        // Show the saved total rather than guessing from the screen
        const profile = await getDoc(profileRef);

        if (followers && profile.exists()) {
            followers.textContent = Math.max(0, profile.data().followersCount || 0);
        }

    } catch (error) {

        console.error(error);
        alert(error.message);

    } finally {

        busy = false;
        followBtn.disabled = false;
    }
});

watchFollowState();

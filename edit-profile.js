import { auth, db } from "./firebase.js";

import {
doc,
getDoc,
updateDoc,
deleteField
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
onAuthStateChanged,
verifyBeforeUpdateEmail,
updatePassword,
reauthenticateWithCredential,
EmailAuthProvider,
reload
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ============================================================
// VITALSTAR — EDIT PROFILE
// ============================================================
// Theme is controlled entirely by theme.js (data-theme on <html>).
// ============================================================

const NAME_MAX_LENGTH = 20;
const NAME_LOCK_DAYS = 30;
const NAME_LOCK_MS = NAME_LOCK_DAYS * 24 * 60 * 60 * 1000;

const CLOUDINARY_CLOUD_NAME = "oyvocnbo";
const CLOUDINARY_UPLOAD_PRESET = "vitalstar_profile_picture";

const IMAGE_MAX_MB = 4;
const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

// Extra "About" fields: the input id is also the Firestore field name
const ABOUT_FIELDS = ["city", "hometown", "languages", "relationship", "interests", "favMusic", "favMovies", "favSports", "favGames", "website", "instagram", "youtube", "tiktok", "twitter"];

function zodiacSign(dobValue) {
    const [, month, day] = (dobValue || "").split("-").map(Number);
    if (!month || !day) return "";
    const signs = ["Capricorn", "Aquarius", "Pisces", "Aries", "Taurus", "Gemini",
        "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius"];
    const nextStarts = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
    return signs[(day < nextStarts[month - 1] ? month - 1 : month) % 12];
}

// ============================================================
// ELEMENTS
// ============================================================

const profileImage = document.getElementById("profileImage");
const profilePreview = document.getElementById("profilePreview");
const coverImage = document.getElementById("coverImage");
const coverPreview = document.getElementById("coverPreview");

const fullName = document.getElementById("fullName");
const nameHint = document.getElementById("nameHint");
const gender = document.getElementById("gender");
const email = document.getElementById("email");
const dob = document.getElementById("dob");
const country = document.getElementById("country");
const bio = document.getElementById("bio");
const password = document.getElementById("password");
const profilePrivacy = document.getElementById("profilePrivacy");
const sectionPrivacy = ["photoPrivacy", "coverPrivacy", "interestsPrivacy", "contactPrivacy", "birthdayPrivacy"]
    .map((id) => document.getElementById(id));

// Lock Profile turns the other switches on and greys them out.
// Each one remembers your own choice and returns to it on unlock.
function syncLock() {
    sectionPrivacy.forEach((el) => {
        if (profilePrivacy.checked) {
            if (!el.disabled) el.dataset.own = el.checked ? "1" : "";
            el.checked = true;
            el.disabled = true;
        } else if (el.disabled) {
            el.checked = el.dataset.own === "1";
            el.disabled = false;
        }
    });
}
profilePrivacy.addEventListener("change", syncLock);

const form = document.getElementById("editProfileForm");
const submitButton = document.getElementById("saveProfileButton");
const loadStatus = document.getElementById("loadStatus");
const profileLoader = document.getElementById("profileLoader");
const coverLoader = document.getElementById("coverLoader");

// ============================================================
// STATE
// ============================================================

let imageFile = null;
let coverFile = null;

let currentProfileUrl = "";   // saved profile picture URL
let currentCoverUrl = "";     // saved cover photo URL
let originalName = "";        // name loaded from Firestore
let nameLocked = false;       // true while the 30-day rule applies
let savedState = null;        // form as it was loaded

let profileLoaded = false;    // Save is blocked until this is true

// ============================================================
// SMALL LOADING INDICATORS
// ============================================================

function setPageLoading(isLoading) {
if (loadStatus) loadStatus.hidden = !isLoading;
}

function setSubmitting(isSubmitting, label) {

if (!submitButton) return;

if (isSubmitting) {
    submitButton.disabled = true;
    submitButton.classList.add("submitting");
    submitButton.innerHTML =
        '<span class="spinner on-btn"></span>' + (label || "Saving...");
} else {
    submitButton.disabled = false;
    submitButton.classList.remove("submitting");
    submitButton.innerHTML = "<span id=\"saveButtonText\">Save Changes</span>";
    refreshSave();
}

}

// ============================================================
// IMAGE PREVIEWS
// ============================================================

// Returns an error message, or "" if the file is allowed.
function getImageError(file) {

// Some devices give no MIME type, so fall back to the file extension
const typeOk = file.type
    ? IMAGE_TYPES.includes(file.type)
    : IMAGE_EXTENSIONS.test(file.name);

if (!typeOk) return "Only JPG, JPEG, PNG and WebP images are allowed.";

if (file.size > IMAGE_MAX_BYTES) {
    return "Image is too large. Maximum size is " + IMAGE_MAX_MB + "MB.";
}

return "";

}

// Keeps Save disabled while a chosen photo is still being read
let readingCount = 0;

function setReading(change) {
readingCount += change;
const button = document.getElementById("saveProfileButton");
if (button) refreshSave();
}

// Save Changes is only active when something is different
function formState() {
    const values = ["fullName", "gender", "dob", "country", "bio", ...ABOUT_FIELDS]
        .map((id) => document.getElementById(id).value.trim());
    const switches = [profilePrivacy, ...sectionPrivacy].map((el) =>
        el.disabled ? el.dataset.own === "1" : el.checked);
    return JSON.stringify([values, switches]);
}

function refreshSave() {
    if (!submitButton || submitButton.classList.contains("submitting")) return;
    const changed = savedState !== null &&
        (Boolean(imageFile) || Boolean(coverFile) || formState() !== savedState);
    submitButton.disabled = readingCount > 0 || !changed;
}

["input", "change", "click"].forEach((type) =>
    document.addEventListener(type, () => setTimeout(refreshSave, 0)));

function setupImagePicker(input, preview, onPick) {

if (!input) return;

input.accept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

let previousSrc = null;
let latestPick = 0;

input.addEventListener("change", async (e) => {

    const pick = ++latestPick;
    let file = e.target.files[0] || null;
    let error = file ? getImageError(file) : "";

    // Copy the photo into memory now: some phones lose access to it later
    if (file && !error) {
        onPick(null);
        setReading(1);
        try {
            const bytes = await file.arrayBuffer();
            file = new File([bytes], file.name, { type: file.type });
        } catch (readError) {
            console.error("File Read Error:", readError);
            error = "Your phone couldn't open this photo. Try a screenshot of it, or pick it from your Files app.";
        } finally {
            setReading(-1);
        }
        if (pick !== latestPick) return;   // a newer photo was chosen
    }

    if (error) {
        alert(error);
        input.value = "";   // lets the user pick again
        file = null;
    }

    onPick(file);

    if (!preview) return;

    if (file) {
        if (previousSrc === null) previousSrc = preview.getAttribute("src") || "";
        preview.src = URL.createObjectURL(file);
    } else if (previousSrc !== null) {
        preview.setAttribute("src", previousSrc);
        previousSrc = null;
    }

});

}

setupImagePicker(profileImage, profilePreview, (file) => { imageFile = file; refreshSave(); });
setupImagePicker(coverImage, coverPreview, (file) => { coverFile = file; refreshSave(); });

// ============================================================
// DATE OF BIRTH — MODERN CALENDAR
// ============================================================

const MONTHS = [
"January","February","March","April","May","June",
"July","August","September","October","November","December"
];

const calOverlay = document.getElementById("calOverlay");
const calGrid = document.getElementById("calGrid");
const calMonth = document.getElementById("calMonth");
const calYear = document.getElementById("calYear");
const calPrev = document.getElementById("calPrev");
const calNext = document.getElementById("calNext");
const dobButton = document.getElementById("dobButton");
const dobText = document.getElementById("dobText");

const todayDate = new Date();
const TODAY_Y = todayDate.getFullYear();
const TODAY_M = todayDate.getMonth();
const TODAY_D = todayDate.getDate();
const MIN_YEAR = 1920;

let viewY = 2000;
let viewM = 0;

function pad(n) {
return String(n).padStart(2, "0");
}

function parseDob(value) {
const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
if (!m) return null;
return { y: +m[1], m: +m[2] - 1, d: +m[3] };
}

// Updates the hidden #dob (YYYY-MM-DD) and the visible label.
function setDob(value) {

dob.value = value || "";
const p = parseDob(value);

if (p) {
    dobText.textContent = p.d + " " + MONTHS[p.m] + " " + p.y;
    dobText.classList.remove("placeholder");
} else {
    dobText.textContent = "Select date";
    dobText.classList.add("placeholder");
}

}

function buildCalendarSelects() {

calMonth.innerHTML = MONTHS
    .map((name, i) => '<option value="' + i + '">' + name + "</option>")
    .join("");

let years = "";
for (let y = TODAY_Y; y >= MIN_YEAR; y--) {
    years += '<option value="' + y + '">' + y + "</option>";
}
calYear.innerHTML = years;

}

function renderCalendar() {

// never show a future month
if (viewY > TODAY_Y || (viewY === TODAY_Y && viewM > TODAY_M)) {
    viewY = TODAY_Y;
    viewM = TODAY_M;
}

calMonth.value = String(viewM);
calYear.value = String(viewY);

calPrev.disabled = viewY === MIN_YEAR && viewM === 0;
calNext.disabled = viewY === TODAY_Y && viewM === TODAY_M;

const selected = parseDob(dob.value);
const firstDay = new Date(viewY, viewM, 1).getDay();
const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();

let html = "";

for (let i = 0; i < firstDay; i++) {
    html += '<button type="button" class="blank" tabindex="-1" aria-hidden="true"></button>';
}

for (let d = 1; d <= daysInMonth; d++) {

    const isFuture =
        viewY === TODAY_Y && viewM === TODAY_M && d > TODAY_D;
    const isToday =
        viewY === TODAY_Y && viewM === TODAY_M && d === TODAY_D;
    const isSelected =
        selected && selected.y === viewY && selected.m === viewM && selected.d === d;

    html +=
        '<button type="button" data-day="' + d + '"' +
        ' class="' + (isToday ? "today " : "") + (isSelected ? "selected" : "") + '"' +
        (isFuture ? " disabled" : "") + ">" + d + "</button>";
}

calGrid.innerHTML = html;

}

function openCalendar() {

const p = parseDob(dob.value);

if (p) {
    viewY = p.y;
    viewM = p.m;
} else {
    viewY = 2000;
    viewM = 0;
}

renderCalendar();
calOverlay.hidden = false;

}

function closeCalendar() {
calOverlay.hidden = true;
}

if (calOverlay && dobButton) {

buildCalendarSelects();

dobButton.addEventListener("click", openCalendar);

calPrev.addEventListener("click", () => {
    viewM--;
    if (viewM < 0) { viewM = 11; viewY--; }
    renderCalendar();
});

calNext.addEventListener("click", () => {
    viewM++;
    if (viewM > 11) { viewM = 0; viewY++; }
    renderCalendar();
});

calMonth.addEventListener("change", () => {
    viewM = +calMonth.value;
    renderCalendar();
});

calYear.addEventListener("change", () => {
    viewY = +calYear.value;
    renderCalendar();
});

calGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-day]");
    if (!btn || btn.disabled) return;
    setDob(viewY + "-" + pad(viewM + 1) + "-" + pad(+btn.dataset.day));
    closeCalendar();
});

document.getElementById("calClear").addEventListener("click", () => {
    setDob("");
    closeCalendar();
});

document.getElementById("calClose").addEventListener("click", closeCalendar);

calOverlay.addEventListener("click", (e) => {
    if (e.target === calOverlay) closeCalendar();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !calOverlay.hidden) closeCalendar();
});

}

// ============================================================
// NICK NAME — ONCE EVERY 30 DAYS
// ============================================================

function formatDate(ms) {
const d = new Date(ms);
return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
}

function applyNameRule(changedAt) {

nameLocked = false;
fullName.disabled = false;
nameHint.className = "hint";

if (changedAt) {
    const unlockAt = Number(changedAt) + NAME_LOCK_MS;

    if (Date.now() < unlockAt) {
        nameLocked = true;
        fullName.disabled = true;
        nameHint.classList.add("locked");
        nameHint.textContent =
            "You changed your nick name recently. You can change it again on " +
            formatDate(unlockAt) + ".";
        return;
    }
}

nameHint.classList.add("free");
nameHint.textContent =
    "You can change your nick name once every " + NAME_LOCK_DAYS + " days. Maximum " + NAME_MAX_LENGTH + " characters.";

}

// ============================================================
// LOAD USER PROFILE + SYNCHRONIZE EMAIL
// ============================================================

setPageLoading(true);

onAuthStateChanged(auth, async (user) => {

if (!user) {
    window.location.href = "login.html";
    return;
}

try {

    await reload(user);

    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
        alert("Profile not found.");
        return;
    }

    const data = snap.data();

    // Automatic email synchronization
    if (user.email && data.email !== user.email) {
        await updateDoc(userRef, {
            email: user.email,
            pendingEmail: deleteField()
        });
    }

    // Basic information
    originalName = data.fullName || "";
    fullName.value = originalName;
    applyNameRule(data.nameChangedAt);

    // Gender: normalise old free-text values to Male / Female
    const g = (data.gender || "").trim().toLowerCase();
    gender.value = g === "male" ? "Male" : g === "female" ? "Female" : "";

    document.getElementById("currentEmail").textContent = user.email || "";
    setDob(data.dob || "");
    country.value = data.country || "";
    bio.value = data.bio || "";

    // Profile privacy
    profilePrivacy.checked = data.profilePrivacy === "friends";
    sectionPrivacy.forEach((el) => { el.checked = data[el.id] === "friends"; });
    syncLock();

    ABOUT_FIELDS.forEach((id) => {
        const value = data[id] || "";
        document.getElementById(id).value = Array.isArray(value) ? value.join(", ") : value;
    });

    // Images
    if (data.profilePicture) {
        currentProfileUrl = data.profilePicture;
        profilePreview.src = data.profilePicture;
    }

    if (data.coverPhoto) {
        currentCoverUrl = data.coverPhoto;
        coverPreview.src = data.coverPhoto;
    }

    profileLoaded = true;
    savedState = formState();
    refreshSave();

} catch (err) {

    console.error("Load Profile Error:", err);
    alert("Failed to load profile.");

} finally {

    setPageLoading(false);

}

});

// ============================================================
// UPLOAD IMAGE TO CLOUDINARY
// ============================================================

async function uploadImage(file, loaderEl) {

const fileError = getImageError(file);
if (fileError) throw new Error(fileError);

if (loaderEl) loaderEl.hidden = false;

try {

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    // Make sure the phone can actually read the chosen file
    try {
        await file.arrayBuffer();
    } catch (readError) {
        console.error("File Read Error:", readError);
        throw new Error("Your phone couldn't read this image. Save it to your device and choose it again.");
    }

    let response;

    try {
        response = await fetch(
            "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/image/upload",
            { method: "POST", body: formData }
        );
    } catch (networkError) {
        console.error("Upload Network Error:", networkError);
        throw new Error(
            "Couldn't reach Cloudinary while uploading (" +
            Math.ceil(file.size / 1024) + " KB). Check your connection and try again."
        );
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error?.message || "Image upload failed.");
    }

    return result.secure_url;

} finally {

    if (loaderEl) loaderEl.hidden = true;

}

}

// ============================================================
// SAVE PROFILE
// ============================================================

if (form) {

form.addEventListener("submit", async (e) => {

    e.preventDefault();

    // Never save over a profile that hasn't loaded
    if (!profileLoaded) {
        alert("Your profile hasn't loaded yet. Please wait or refresh.");
        return;
    }

    const user = auth.currentUser;

    if (!user) {
        alert("Please log in first.");
        return;
    }

    if (submitButton.disabled) return;

    setSubmitting(true, "Saving...");

    let emailVerificationSent = false;
    let passwordFailed = false;

    try {

        await reload(user);

        // Current image URLs
        let profilePicture = currentProfileUrl;
        let coverPhoto = currentCoverUrl;

        // Upload new images (small badge on each image while uploading)
        if (imageFile || coverFile) {
            setSubmitting(true, "Uploading...");
        }

        if (imageFile) {
            profilePicture = await uploadImage(imageFile, profileLoader);
        }

        if (coverFile) {
            coverPhoto = await uploadImage(coverFile, coverLoader);
        }

        setSubmitting(true, "Saving...");

        // Profile privacy
        const profilePrivacyValue =
            profilePrivacy?.checked ? "friends" : "public";

        // Build the update
        const updates = {
            gender: gender?.value || "",
            dob: dob?.value || "",
            country: country?.value.trim() || "",
            bio: bio?.value.trim() || "",
            profilePrivacy: profilePrivacyValue
        };

        sectionPrivacy.forEach((el) => {
            const on = el.disabled ? el.dataset.own === "1" : el.checked;
            updates[el.id] = on ? "friends" : "public";
        });

        ABOUT_FIELDS.forEach((id) => {
            updates[id] = document.getElementById(id).value.trim();
        });
        updates.interests = updates.interests.split(",").map((t) => t.trim()).filter(Boolean);
        updates.zodiac = zodiacSign(updates.dob);

        // Only write image fields when there is a real image
        if (profilePicture) updates.profilePicture = profilePicture;
        if (coverPhoto) updates.coverPhoto = coverPhoto;

        // Nick name: only when changed AND not locked (once per 30 days)
        const newName = fullName?.value.trim() || "";

        if (!newName && originalName) {
            throw new Error("Nick name can't be empty.");
        }

        if (newName.length > NAME_MAX_LENGTH) {
            throw new Error("Nick name can't be more than " + NAME_MAX_LENGTH + " characters.");
        }

        if (newName !== originalName) {

            if (nameLocked) {
                alert("You can't change your nick name yet. Your other changes will still be saved.");
            } else {
                updates.fullName = newName;
                updates.nameChangedAt = Date.now();
            }

        }

        const userRef = doc(db, "users", user.uid);

        await updateDoc(userRef, updates);

        // Remember what was saved, in case the user stays on this page and retries
        currentProfileUrl = profilePicture;
        currentCoverUrl = coverPhoto;
        imageFile = null;
        coverFile = null;

        if (updates.nameChangedAt) {
            originalName = updates.fullName;
            applyNameRule(updates.nameChangedAt);
        }

        await showToast("Profile updated");
        window.location.href = "profile.html";

    } catch (err) {

        console.error("Profile Update Error:", err);
        alert(err.message || "Failed to update profile.");

    } finally {

        setSubmitting(false);

    }

});

}

// ============================================================
// ACCOUNT BUTTONS — each one saves by itself
// ============================================================

function accountError(err) {
    const messages = {
        "auth/wrong-password": "That password is incorrect.",
        "auth/invalid-credential": "That password is incorrect.",
        "auth/invalid-email": "That email address is invalid.",
        "auth/email-already-in-use": "That email is already used by another account.",
        "auth/weak-password": "Your new password is too weak.",
        "auth/too-many-requests": "Too many tries. Please wait and try again."
    };
    return messages[err.code] || err.message || "Something went wrong.";
}

function accountAction(buttonId, inputIds, work) {
    const button = document.getElementById(buttonId);
    const inputs = inputIds.map((id) => document.getElementById(id));

    async function run() {
        if (button.disabled) return;
        const user = auth.currentUser;
        if (!user) return alert("Please log in first.");
        const [first, second] = inputs.map((el) => el.value);
        if (!first || !second) return alert("Please fill in both boxes.");

        const label = button.textContent;
        button.disabled = true;
        button.textContent = "Please wait...";
        try {
            await work(user, first, second);
            inputs.forEach((el) => { el.value = ""; });
        } catch (err) {
            console.error("Account Error:", err);
            alert(accountError(err));
        } finally {
            button.disabled = false;
            button.textContent = label;
        }
    }

    button.addEventListener("click", run);
    // Enter should not submit the profile form
    inputs.forEach((el) => el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); run(); }
    }));
}

function confirmPassword(user, currentPassword) {
    return reauthenticateWithCredential(
        user, EmailAuthProvider.credential(user.email, currentPassword));
}

accountAction("changeEmailBtn", ["email", "emailPassword"], async (user, newEmail, currentPassword) => {
    const userRef = doc(db, "users", user.uid);
    await confirmPassword(user, currentPassword);
    await updateDoc(userRef, { pendingEmail: newEmail.trim() });
    try {
        await verifyBeforeUpdateEmail(user, newEmail.trim());
    } catch (err) {
        await updateDoc(userRef, { pendingEmail: deleteField() }).catch(console.error);
        throw err;
    }
    showToast("Link sent. Check your new email to finish.", 3500);
});

accountAction("changePasswordBtn", ["oldPassword", "password"], async (user, oldPassword, newPassword) => {
    await confirmPassword(user, oldPassword);
    await updatePassword(user, newPassword);
    showToast("Password changed");
});

// ============================================================
// SUCCESS TOAST — a small pop-up that closes by itself
// ============================================================

function showToast(message, duration = 1600) {
    document.getElementById("vsToast")?.remove();

    const toast = document.createElement("div");
    toast.id = "vsToast";
    toast.setAttribute("role", "status");
    toast.style.cssText =
        "position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));z-index:6000;" +
        "display:flex;align-items:center;gap:10px;width:max-content;max-width:calc(100% - 32px);" +
        "padding:9px 16px 9px 9px;border-radius:999px;background:var(--card);color:var(--text);" +
        "border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.28);" +
        "font-size:14px;font-weight:600;line-height:1.35;transform:translateX(-50%)";

    toast.innerHTML =
        '<span style="flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--ok);color:#fff">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></span>';
    toast.append(message);
    document.body.appendChild(toast);

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        toast.animate(
            [{ opacity: 0, transform: "translate(-50%, -14px) scale(.94)" },
             { opacity: 1, transform: "translate(-50%, 0) scale(1)" }],
            { duration: 220, easing: "ease-out" });
    }

    return new Promise((resolve) => setTimeout(() => {
        toast.remove();
        resolve();
    }, duration));
}

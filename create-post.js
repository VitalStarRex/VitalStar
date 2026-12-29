// ============================================================
// VITALSTAR — create-post.js
// Handles:
// - Authentication
// - Image preview
// - Video preview
// - Cloudinary uploads
// - Posting state
// - Firestore post creation
// - Redirect to home after successful posting
// ============================================================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    addDoc,
    collection,
    serverTimestamp,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// Load the editor separately: if it is broken, photo and video posting still work
let editor = {
    hasEdits: () => false,
    makeVideo: async () => null,
    stopPreview() {},
    showProgress() {},
    hideProgress() {},
    ready: async () => {},
    serverEdit: async () => null
};

try {
    editor = await import("./post-editor.js");
} catch (error) {
    console.error("post-editor.js failed to load:", error);
    alert("Editor error (post-editor.js): " + error.message);
}

const { hasEdits, makeVideo, stopPreview, showProgress, hideProgress, ready, serverEdit } = editor;


// Show the person's name at the top of the card
async function showUserName(user) {

    try {

        const snap = await getDoc(doc(db, "users", user.uid));
        const name = snap.exists() && snap.data().fullName;

        if (name) {
            document.getElementById("userName").textContent = name;
            document.getElementById("userInitial").textContent =
                name.charAt(0).toUpperCase();
        }

    } catch (error) {
        console.error("Could not load name:", error);
    }

}


// ============================================================
// AUTHENTICATION
// ============================================================

onAuthStateChanged(auth, (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    showUserName(user);

});


// ============================================================
// ELEMENTS
// ============================================================

const imageInput =
    document.getElementById("postImage");

const videoInput =
    document.getElementById("postVideo");

const imagePreview =
    document.getElementById("imagePreview");

const videoPreview =
    document.getElementById("videoPreview");

const postButton =
    document.getElementById("postButton");


// ============================================================
// POSTING STATE
// ============================================================

function setPostingState(isPosting) {

    if (!postButton) {
        return;
    }

    postButton.disabled = isPosting;

    // Shows the thin progress line under the header
    document.body.classList.toggle("posting", isPosting);

    postButton.innerHTML = isPosting
        ? '<span class="spinner"></span>Posting...'
        : "Post";

}


// ============================================================
// IMAGE PREVIEW
// ============================================================

if (imageInput) {

    imageInput.addEventListener("change", () => {

        const file =
            imageInput.files[0];

        if (!file) {
            return;
        }


        // Clear video selection
        if (videoInput) {
            videoInput.value = "";
        }


        // Hide video preview
        if (videoPreview) {

            videoPreview.pause();

            videoPreview.removeAttribute(
                "src"
            );

            videoPreview.load();

            videoPreview.style.display =
                "none";
        }


        // Show image preview
        if (imagePreview) {

            imagePreview.src =
                URL.createObjectURL(file);

            imagePreview.style.display =
                "block";

            // EXACT PREVIEW SIZE
            imagePreview.style.width =
                "100px";

            imagePreview.style.height =
                "120px";

            imagePreview.style.objectFit =
                "cover";

            imagePreview.style.margin =
                "10px auto";

            imagePreview.style.borderRadius =
                "10px";

        }

    });

}


// ============================================================
// VIDEO PREVIEW
// ============================================================

if (videoInput) {

    videoInput.addEventListener("change", () => {

        const file =
            videoInput.files[0];

        if (!file) {
            return;
        }


        // Clear image selection
        if (imageInput) {
            imageInput.value = "";
        }


        // Hide image preview
        if (imagePreview) {

            imagePreview.removeAttribute(
                "src"
            );

            imagePreview.style.display =
                "none";
        }


        // Show video preview
        if (videoPreview) {

            videoPreview.src =
                URL.createObjectURL(file);

            videoPreview.controls =
                true;

            videoPreview.style.display =
                "block";

            // EXACT PREVIEW SIZE
            videoPreview.style.width =
                "100px";

            videoPreview.style.height =
                "120px";

            videoPreview.style.objectFit =
                "cover";

            videoPreview.style.margin =
                "10px auto";

            videoPreview.style.borderRadius =
                "10px";

        }

    });

}


// ============================================================
// CLOUDINARY UPLOAD
// ============================================================

let uploadDone = 0, uploadTotal = 0;


// Ask Cloudinary for the edited video, and wait until it is ready.
// HEAD makes it start working without downloading the video.
async function waitForVideo(url) {
    showProgress("Applying your edits...");
    for (let attempt = 0; attempt < 30; attempt++) {
        let status;
        try {
            status = (await fetch(url, { method: "HEAD" })).status;
        } catch (error) {
            status = 0;
        }
        if (status === 200) return;
        if (status >= 400 && status !== 420 && status !== 423) {
            throw new Error(`Cloudinary could not apply these edits (error ${status}). Your post was not saved.`);
        }
        await new Promise((done) => setTimeout(done, 3000));
    }
    throw new Error("Your video is taking too long to prepare. Please try again with a shorter one.");
}


// The copy made when the file was picked, or the file itself if there is none
function keptFile(input, file) {
    return input.copy ? input.copy.catch(() => file) : file;
}


// Weak networks drop uploads, so try up to 3 times before giving up
async function uploadToCloudinary(picked) {

    // Copy the file into memory first. Android can lose access to a picked
    // file, which looks exactly like a network error during upload.
    let file;
    try {
        file = new File([await picked.arrayBuffer()], picked.name, { type: picked.type });
    } catch (error) {
        throw new Error("Your phone could not read this file. Pick it again, from your Gallery or Files app.");
    }

    for (let attempt = 1; ; attempt++) {
        try {
            return await sendToCloudinary(file);
        } catch (error) {
            if (!error.network || attempt === 3) throw error;
            showProgress(`Connection lost. Trying again (${attempt + 1} of 3)...`);
            await new Promise((done) => setTimeout(done, 3000));
        }
    }
}


async function sendToCloudinary(file) {

    // Cloudinary stores sound under "video"
    const type =
        file.type.startsWith("video") || file.type.startsWith("audio")
            ? "video"
            : "image";


    // Last check before uploading: images 4 MB, videos 40 MB
    const limit = type === "video" ? 40 : 4;

    if (file.size > limit * 1024 * 1024) {
        throw new Error(`This ${type} is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${limit} MB.`);
    }


    const formData =
        new FormData();


    formData.append(
        "file",
        file
    );


    formData.append(
        "upload_preset",
        "Vitalstar-post"
    );


    // XMLHttpRequest (not fetch) because it reports upload progress
    const report = (loaded) => showProgress("Uploading...", (uploadDone + loaded) / uploadTotal * 100);
    report(0);

    return new Promise((resolve, reject) => {

        const request = new XMLHttpRequest();

        request.open("POST", `https://api.cloudinary.com/v1_1/xwsjw3eb/${type}/upload`);

        request.responseType = "json";

        let sent = 0;

        request.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                sent = Math.round(event.loaded / event.total * 100);
                report(file.size * event.loaded / event.total);
            }
        };

        request.onload = () => {
            const data = request.response;
            if (request.status === 200 && data?.secure_url) {
                uploadDone += file.size;
                resolve(data.secure_url);
            } else {
                console.error("Cloudinary upload error:", data);
                reject(new Error(data?.error?.message || "Media upload failed."));
            }
        };

        request.onerror = () => reject(Object.assign(
            new Error("The upload was blocked before it reached the server. (" + file.type + ", " + (file.size / 1048576).toFixed(1) + " MB, sent " + sent + "%)"),
            { network: true }
        ));

        request.send(formData);

    });

}


// ============================================================
// CREATE POST
// ============================================================

window.createPost = async function () {

    const textElement =
        document.getElementById("postText");


    const text =
        textElement
            ? textElement.value.trim()
            : "";


    const imageFile =
        imageInput?.files[0];


    const videoFile =
        videoInput?.files[0];


    // --------------------------------------------------------
    // CHECK CONTENT
    // --------------------------------------------------------

    if (
        !imageFile &&
        !videoFile &&
        !text
    ) {

        alert(
            "Write something, or choose an image or video first."
        );

        return;
    }


    // --------------------------------------------------------
    // CHECK LOGIN
    // --------------------------------------------------------

    const user =
        auth.currentUser;


    if (!user) {

        alert(
            "Please login first."
        );

        return;
    }


    // --------------------------------------------------------
    // START POSTING STATE
    // --------------------------------------------------------

    setPostingState(true);
    stopPreview();


    try {

        // Make the edited video first (needs the tap for sound)
        await ready();

        const changes =
            videoFile && hasEdits() ? await serverEdit() : null;

        const edited =
            !changes && (imageFile || videoFile) && hasEdits()
                ? await makeVideo()
                : null;

        // ====================================================
        // GET USER PROFILE
        // ====================================================

        const userRef =
            doc(
                db,
                "users",
                user.uid
            );


        const userSnap =
            await getDoc(userRef);


        let fullName =
            "VitalStar User";


        if (userSnap.exists()) {

            fullName =
                userSnap.data().fullName ||
                "VitalStar User";

        }


        // ====================================================
        // UPLOAD MEDIA
        // ====================================================

        // One percentage for everything that has to be uploaded
        const extras = changes ? changes.files : [];
        uploadDone = 0;
        uploadTotal = [edited || imageFile || videoFile, ...extras]
            .filter(Boolean)
            .reduce((sum, file) => sum + file.size, 0);

        let imageUrl = "";

        let videoUrl = "";


        if (edited && edited.type.startsWith("image")) {

            imageUrl =
                await uploadToCloudinary(edited);

        } else if (edited) {

            // Cloudinary serves it as MP4 so every phone can play it
            videoUrl =
                (await uploadToCloudinary(edited))
                    .replace(/\.\w+$/, ".mp4");

        }


        if (imageFile && !edited) {

            imageUrl =
                await uploadToCloudinary(
                    await keptFile(imageInput, imageFile)
                );

        }


        if (videoFile && !edited) {

            videoUrl =
                await uploadToCloudinary(
                    await keptFile(videoInput, videoFile)
                );

            if (changes) {

                const ids = [];

                for (const extra of extras) {
                    const url = await uploadToCloudinary(extra);
                    // ".../upload/v123/folder/name.png" becomes "folder:name"
                    ids.push(url.split("/upload/")[1].replace(/^v\d+\//, "").replace(/\.\w+$/, "").replace(/\//g, ":"));
                }

                videoUrl = videoUrl
                    .replace("/upload/", `/upload/${changes.build(ids)}/`)
                    .replace(/\.\w+$/, ".mp4");

                await waitForVideo(videoUrl);

            }

        }


        // ====================================================
        // SAVE POST TO FIRESTORE
        // ====================================================

        showProgress("Saving your post...");

        await addDoc(
            collection(
                db,
                "posts"
            ),
            {

                uid:
                    user.uid,

                fullName:
                    fullName,

                text:
                    text,

                image:
                    imageUrl,

                video:
                    videoUrl,

                likes:
                    0,

                comments:
                    0,

                shares:
                    0,

                reposts:
                    0,

                createdAt:
                    serverTimestamp()

            }
        );


        // ====================================================
        // CLEAR FORM
        // ====================================================

        if (textElement) {

            textElement.value =
                "";

        }


        if (imageInput) {

            imageInput.value =
                "";

        }


        if (videoInput) {

            videoInput.value =
                "";

        }


        // Clear image preview
        if (imagePreview) {

            imagePreview.removeAttribute(
                "src"
            );

            imagePreview.style.display =
                "none";

        }


        // Clear video preview
        if (videoPreview) {

            videoPreview.pause();

            videoPreview.removeAttribute(
                "src"
            );

            videoPreview.load();

            videoPreview.style.display =
                "none";

        }


        // ====================================================
        // SUCCESS
        // ====================================================

        hideProgress();

        alert(
            "Post created successfully!"
        );


        // Redirect to home
        window.location.replace("home.html");


    } catch (error) {

        console.error(
            "createPost error:",
            error
        );


        alert(
            error.message ||
            "Something went wrong. Please try again."
        );

        // Turn the button back on only if posting failed
        hideProgress();
        setPostingState(false);

    }

};
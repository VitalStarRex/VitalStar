// VITALSTAR - post-editor.js
// Video editor, "photo + song = video", and the progress bar.

const MAX_SECONDS = 60;

const imageInput = document.getElementById("postImage");
const videoInput = document.getElementById("postVideo");

// ---------- Panel ----------
document.head.insertAdjacentHTML("beforeend", `<style>
.ed{margin-top:14px;padding:12px;border:1px solid var(--field-border);border-radius:14px;display:grid;gap:10px}
.ed[hidden],.ed [hidden],.bar[hidden]{display:none}
.ed label{display:grid;gap:4px;font-size:13px;font-weight:bold}
.ed input,.ed select,.ed button{width:100%;min-height:40px;padding:8px;border-radius:10px;border:1px solid var(--field-border);background:var(--field);color:var(--text)}
.ed input[type=range]{padding:0}
.ed .check{display:flex;align-items:center;gap:8px}
.ed .check input{width:20px;min-height:20px}
.ed canvas{max-width:100%;max-height:320px;margin:auto;border-radius:12px}
.bar{margin-top:14px;font-size:13px;text-align:center}
.bar progress{width:100%;height:12px;accent-color:#a23bff}
</style>`);

document.querySelector(".upload-buttons").insertAdjacentHTML("afterend", `
<div class="ed" id="editor" hidden>
  <label>🎵 Add a song (from your phone)<input type="file" id="edSong" accept="audio/*"></label>
  <label id="edSongStartRow" hidden>Start the song at (seconds)<input type="number" id="edSongStart" min="0" value="0"></label>
  <label id="edLengthRow">Video length
    <select id="edLength"><option value="10">10 seconds</option><option value="15" selected>15 seconds</option><option value="30">30 seconds</option><option value="60">60 seconds</option></select></label>
  <div id="edVideoTools" class="ed">
    <label>✂️ Start: <span id="edStartText">0s</span><input type="range" id="edStart" min="0" step="0.5" value="0"></label>
    <label>✂️ End: <span id="edEndText">0s</span><input type="range" id="edEnd" min="0" step="0.5" value="0"></label>
    <label class="check"><input type="checkbox" id="edMute">Remove the video's own sound</label>
  </div>
  <label>Filter
    <select id="edFilter"><option value="none">None</option><option value="grayscale(1)">Black and white</option><option value="sepia(.7)">Warm vintage</option><option value="saturate(1.7) contrast(1.1)">Vivid</option><option value="brightness(1.25)">Brighter</option></select></label>
  <label>Text on screen<input type="text" id="edText" maxlength="60" placeholder="Optional"></label>
  <canvas id="edCanvas" hidden></canvas>
  <button type="button" id="edPreview">▶ Preview</button>
</div>
<div class="bar" id="bar" hidden><span id="barText"></span><progress id="barFill" max="100" value="0"></progress></div>`);

const $ = (id) => document.getElementById(id);
let duration = 0;
let previewStop = null;

export function showProgress(text, percent) {
    $("bar").hidden = false;
    $("barText").textContent = `${text} ${Math.round(percent)}%`;
    $("barFill").value = percent;
}

export function hideProgress() {
    $("bar").hidden = true;
}

export function stopPreview() {
    previewStop?.abort();
}

function showTrim() {
    $("edStartText").textContent = $("edStart").value + "s";
    $("edEndText").textContent = $("edEnd").value + "s";
}

function openEditor(isVideo) {
    stopPreview();
    $("editor").hidden = false;
    $("edVideoTools").hidden = !isVideo;
    $("edLengthRow").hidden = isVideo;
    $("edSong").value = $("edText").value = "";
    $("edSongStart").value = 0;
    $("edFilter").value = "none";
    $("edMute").checked = false;
    $("edSongStartRow").hidden = true;
}

// Refuse files that are too big, as soon as they are picked
function tooBig(input, limit, name) {
    const file = input.files[0];
    if (!file || file.size <= limit * 1024 * 1024) return false;
    alert(`That ${name} is too big. The maximum is ${limit} MB.`);
    input.value = "";
    stopPreview();
    $("editor").hidden = true;
    for (const id of ["imagePreview", "videoPreview"]) {
        $(id).removeAttribute("src");
        $(id).style.display = "none";
    }
    return true;
}

imageInput.addEventListener("change", () => {
    if (tooBig(imageInput, 4, "image")) return;
    if (imageInput.files[0]) openEditor(false);
});

videoInput.addEventListener("change", () => {
    if (tooBig(videoInput, 20, "video")) return;
    const file = videoInput.files[0];
    if (!file) return;
    openEditor(true);
    duration = 0;
    const probe = document.createElement("video");
    probe.preload = "metadata";
    const ready = () => {
        if (!Number.isFinite(probe.duration)) return;
        probe.onloadedmetadata = probe.ondurationchange = null;
        duration = Math.floor(probe.duration * 2) / 2;
        $("edStart").max = $("edEnd").max = duration;
        $("edStart").value = 0;
        // Long videos start already trimmed to the limit
        $("edEnd").value = Math.min(duration, MAX_SECONDS);
        showTrim();
        URL.revokeObjectURL(probe.src);
    };
    probe.ondurationchange = ready;
    probe.onloadedmetadata = () => {
        // Some recorded videos hide their length until we jump to the end
        if (!Number.isFinite(probe.duration)) probe.currentTime = 1e7;
        ready();
    };
    probe.src = URL.createObjectURL(file);
});

$("edStart").addEventListener("input", showTrim);
$("edEnd").addEventListener("input", showTrim);
$("edSong").addEventListener("change", () => {
    $("edSongStartRow").hidden = !$("edSong").files[0];
});

// Did the user change anything? If not, the original file is uploaded.
export function hasEdits() {
    const isVideo = Boolean(videoInput.files[0]);
    if ($("edSong").files[0] || $("edText").value.trim() || $("edFilter").value !== "none") return true;
    return isVideo && duration > 0 &&
        ($("edMute").checked || Number($("edStart").value) > 0 || Number($("edEnd").value) < duration);
}

// ---------- Draw (and record) the new video ----------
function loadVideo(url) {
    return new Promise((resolve, reject) => {
        const video = document.createElement("video");
        video.playsInline = true;
        video.preload = "auto";
        video.onloadeddata = () => resolve(video);
        video.onerror = () => reject(new Error("This phone cannot open that video."));
        video.src = url;
    });
}

export async function makeVideo({ record = true, signal } = {}) {
    // Must be created straight after the tap, or the phone blocks sound.
    const audio = new AudioContext();
    audio.resume();

    const videoFile = videoInput.files[0];
    const imageFile = imageInput.files[0];
    const songFile = $("edSong").files[0];
    const url = videoFile ? URL.createObjectURL(videoFile) : "";
    let video = null;
    let stream = null;

    try {
        if (record && !window.MediaRecorder) throw new Error("This browser cannot edit videos. Try Chrome.");

        let source;
        if (videoFile) source = video = await loadVideo(url);
        else source = await createImageBitmap(imageFile);

        const start = video ? Number($("edStart").value) : 0;
        const end = video ? Number($("edEnd").value) || video.duration : Number($("edLength").value);
        const length = end - start;
        if (!(length > 0)) throw new Error("The end must be after the start.");
        if (length > MAX_SECONDS) throw new Error(`Please trim the video to ${MAX_SECONDS} seconds or less.`);

        const width = video ? video.videoWidth : source.width;
        const height = video ? video.videoHeight : source.height;
        const scale = Math.min(1, 720 / Math.max(width, height));
        const canvas = $("edCanvas");
        canvas.width = Math.round(width * scale / 2) * 2;
        canvas.height = Math.round(height * scale / 2) * 2;
        canvas.hidden = false;
        const pen = canvas.getContext("2d");

        const output = record ? audio.createMediaStreamDestination() : audio.destination;
        let song = null;
        if (songFile) {
            const buffer = await audio.decodeAudioData(await songFile.arrayBuffer());
            song = audio.createBufferSource();
            song.buffer = buffer;
            song.loop = true;
            song.connect(output);
        }

        let hasSound = Boolean(song);
        if (video) {
            // Sound goes only where we connect it
            const sound = audio.createMediaElementSource(video);
            if (!$("edMute").checked) {
                sound.connect(output);
                hasSound = true;
            }
            if (start > 0) {
                await new Promise((done) => { video.onseeked = done; video.currentTime = start; });
            }
        }

        const filter = $("edFilter").value;
        const words = $("edText").value.trim();
        const draw = () => {
            pen.filter = filter;
            pen.drawImage(source, 0, 0, canvas.width, canvas.height);
            pen.filter = "none";
            if (!words) return;
            const size = Math.round(canvas.width / 14);
            pen.font = `bold ${size}px Arial`;
            pen.textAlign = "center";
            pen.lineWidth = size / 6;
            pen.strokeStyle = "#000";
            pen.fillStyle = "#fff";
            pen.strokeText(words, canvas.width / 2, canvas.height - size, canvas.width * 0.94);
            pen.fillText(words, canvas.width / 2, canvas.height - size, canvas.width * 0.94);
        };
        draw();

        let recorder = null;
        const chunks = [];
        if (record) {
            stream = canvas.captureStream(30);
            if (hasSound) stream.addTrack(output.stream.getAudioTracks()[0]);
            const type = ["video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm"]
                .find((t) => MediaRecorder.isTypeSupported(t));
            recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2000000 });
            recorder.ondataavailable = (e) => chunks.push(e.data);
        }

        if (video) await video.play();
        const began = audio.currentTime;
        song?.start(0, (Number($("edSongStart").value) || 0) % song.buffer.duration);
        recorder?.start(1000);

        await new Promise((resolve, reject) => {
            const timer = setInterval(() => {
                const done = video ? video.currentTime - start : audio.currentTime - began;
                let error = null;
                if (signal?.aborted) error = new DOMException("Stopped", "AbortError");
                else if (record && document.hidden) error = new Error("Keep VitalStar open while your video is being made.");
                if (error) { clearInterval(timer); reject(error); return; }
                draw();
                if (record) showProgress("Making your video...", Math.min(100, done / length * 100));
                if (done >= length || video?.ended) { clearInterval(timer); resolve(); }
            }, 1000 / 30);
        });

        if (!record) return null;
        await new Promise((resolve) => { recorder.onstop = resolve; recorder.stop(); });
        const type = recorder.mimeType.split(";")[0];
        return new File(chunks, type === "video/mp4" ? "post.mp4" : "post.webm", { type });
    } finally {
        video?.pause();
        stream?.getTracks().forEach((track) => track.stop());
        audio.close();
        if (url) URL.revokeObjectURL(url);
        $("edCanvas").hidden = true;
    }
}

$("edPreview").addEventListener("click", async () => {
    if (previewStop) { stopPreview(); return; }
    previewStop = new AbortController();
    $("edPreview").textContent = "⏹ Stop preview";
    try {
        await makeVideo({ record: false, signal: previewStop.signal });
    } catch (error) {
        if (error.name !== "AbortError") alert(error.message);
    }
    previewStop = null;
    $("edPreview").textContent = "▶ Preview";
});

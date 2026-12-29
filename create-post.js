// VITALSTAR - post-editor.js
// Full-screen video editor. No libraries. Used by create-post.js.

const MAX_SECONDS = 60;
const imageInput = document.getElementById("postImage");
const videoInput = document.getElementById("postVideo");

const FONTS = ["Arial", "Georgia", "Courier New", "Impact", "Trebuchet MS", "cursive"];
const EMOJIS = "😀 😂 😍 😎 🥳 😭 😡 🤔 👍 👏 🙏 💪 🔥 ✨ ⭐ ❤️ 💔 💯 🎉 🎵 📍 👑 💰 🚀".split(" ");
const FILTERS = {
    None: () => "",
    "B & W": (k) => `grayscale(${k})`,
    Warm: (k) => `sepia(${0.7 * k})`,
    Cool: (k) => `hue-rotate(${25 * k}deg) saturate(${1 - 0.2 * k})`,
    Vivid: (k) => `saturate(${1 + k}) contrast(${1 + 0.15 * k})`,
    Fade: (k) => `contrast(${1 - 0.3 * k}) brightness(${1 + 0.15 * k})`,
    Retro: (k) => `sepia(${0.5 * k}) contrast(${1 + 0.3 * k}) saturate(${1 + 0.4 * k})`,
    Invert: (k) => `invert(${k})`
};
const TRANSITIONS = ["None", "Fade", "Dissolve", "Slide", "Push", "Swipe", "Zoom", "Spin", "Blur", "Flash"];
const EFFECTS = ["None", "Glitch", "Shake", "Pulse", "Blur", "Mirror", "Vignette"];
const RATIOS = { "9:16": 9 / 16, "1:1": 1, "16:9": 16 / 9, Original: 0 };

let P = null;            // the project
let pristine = null;     // signature of an untouched project
let history = [], step = 0;
let playhead = 0, selClip = null, selLayer = null, tool = "Clip";
let playing = null;      // AbortController while playing
let loading = Promise.resolve();
let audio = null, master = null;
let restoring = null, micRecorder = null;
const media = new Map(); // clip or layer id -> loaded element
const buffers = new WeakMap();

const uid = () => Math.random().toString(36).slice(2, 9);
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Icons drawn in code (no emojis) ----------
const PATHS = {
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8 20 19M8.5 16 20 5"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    spark: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
    filter: '<circle cx="9" cy="9" r="6"/><circle cx="15" cy="15" r="6"/>',
    swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    caption: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 11h4M13 11h4M7 15h10"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    frame: '<path d="M7 3v14h14M3 7h14v14"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',
    video: '<rect x="2" y="6" width="14" height="12" rx="3"/><path d="m16 10 6-3v10l-6-3"/>',
    folder: '<path d="M3 6h6l2 3h10v11H3z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    rotate: '<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>',
    left: '<path d="m14 6-6 6 6 6"/>',
    right: '<path d="m10 6 6 6-6 6"/>',
    undo: '<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12"/>',
    redo: '<path d="m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
const icon = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:middle">${PATHS[name]}</svg>`;

// ---------- Page ----------
document.head.insertAdjacentHTML("beforeend", `<style>
.bar{margin-top:14px;font-size:13px;text-align:center}.bar[hidden],.vx[hidden],.vx-open[hidden]{display:none}
.bar progress{width:100%;height:12px;accent-color:#a23bff}
.vx-open{width:100%;margin-top:14px;min-height:44px;border:0;border-radius:30px;font-weight:800;color:#fff;background:linear-gradient(135deg,#ff3ec9,#6a3cff)}
#postText{width:100%;margin-top:12px;padding:10px;border-radius:14px;border:1px solid var(--field-border);background:var(--field);color:var(--text);font-size:15px}
.vx{position:fixed;inset:0;z-index:2000;background:#000;color:#fff;display:flex;flex-direction:column;height:100dvh}
.vx button{border:0;border-radius:10px;background:#242424;color:#fff;padding:8px 12px;font-size:13px;font-weight:700;cursor:pointer;flex:none}
.vx button.on{background:#fe2c55}
.vx-top{display:flex;gap:8px;padding:8px;align-items:center}.vx-top span{flex:1}
.vx-stage{flex:1;min-height:0;display:flex;gap:6px;padding:0 6px}
.vx-view{flex:1;min-width:0;display:flex;align-items:center;justify-content:center}
.vx canvas{max-width:100%;max-height:100%;touch-action:none;background:#111;border-radius:12px}
.vx-rail{width:62px;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.vx .vx-rail button{padding:6px 0;font-size:10px}.vx-rail b{display:block;font-size:18px}
.vx-time{display:flex;gap:8px;align-items:center;padding:6px 8px;font-size:12px}.vx-time input{flex:1;min-width:0}
.vx-strip{display:none!important}.vx-strip{display:flex;gap:3px;overflow-x:auto;padding:0 8px 6px;min-height:46px}
.vx .vx-strip button{height:40px;min-width:76px;overflow:hidden;white-space:nowrap;border:2px solid transparent}
.vx .vx-strip button.on{border-color:#fff}
.vx-panel{height:28dvh;overflow-y:auto;padding:8px;background:#111;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start}
.vx-panel label{width:100%;display:flex;gap:8px;align-items:center;font-size:13px}
.vx-panel label input[type=range]{flex:1;min-width:0}
.vx-panel input[type=text],.vx-panel textarea{width:100%;padding:8px;border-radius:8px;border:1px solid #444;background:#1c1c1c;color:#fff;font-size:15px}
.vx-panel small{width:100%;color:#aaa}
.vx-msg{position:absolute;left:0;right:0;top:52px;text-align:center;pointer-events:none;font-size:13px;text-shadow:0 0 4px #000}
.vx-load{position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7)}
.vx-load[hidden]{display:none}
.vx-card{width:210px;padding:24px 16px;border-radius:24px;background:#16161c;border:1px solid #2c2c38;color:#fff;text-align:center;font-weight:700;font-size:14px}
.vx-ring{position:relative;width:96px;height:96px;margin:0 auto 14px}
.vx-ring i{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#19c8ff,#a23bff calc(var(--p)*1%),#2c2c38 0);-webkit-mask:radial-gradient(farthest-side,transparent 80%,#000 81%);mask:radial-gradient(farthest-side,transparent 80%,#000 81%)}
.vx-ring b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px}
.spin-only .vx-ring i{animation:vxspin .9s linear infinite}
@keyframes vxspin{to{transform:rotate(360deg)}}
.vx-stage{flex-direction:column;padding:0 10px}
.vx-view{min-height:0}
.vx .vx-rail{width:100%;flex-direction:row;order:2;justify-content:space-around;padding:8px 0}
.vx .vx-rail button{min-width:58px;background:transparent}
.vx .vx-rail button.on{background:#242424;color:#19c8ff}
.vx-panel{height:22dvh;border-radius:22px 22px 0 0;padding:14px}
.vx button{border-radius:14px}
.vx #vxDone{background:linear-gradient(135deg,#1a5dff,#7a3cff);padding:8px 20px}
.vx input[type=range]{accent-color:#19c8ff}
</style>`);

document.querySelector(".upload-buttons").insertAdjacentHTML("afterend", `
<p class="bar" id="vxNote" hidden>Preview of your edits (still picture). Tap Edit to play it.</p>
<button type="button" class="vx-open" id="vxOpen" hidden>${icon("scissors")} Edit</button>`);

document.body.insertAdjacentHTML("beforeend", `
<div class="vx-load" id="vxLoad" hidden role="status"><div class="vx-card"><div class="vx-ring"><i></i><b id="vxPercent"></b></div><span id="vxLabel"></span></div></div>
<div class="vx" id="vx" hidden>
  <div class="vx-top"><button id="vxClose">Don't edit</button><button id="vxUndo" aria-label="Undo">${icon("undo")}</button><button id="vxRedo" aria-label="Redo">${icon("redo")}</button><span></span>
    <button id="vxDone" class="on">Done</button></div>
  <div class="vx-msg" id="vxMsg"></div>
  <div class="vx-stage"><div class="vx-view"><canvas id="vxCanvas" width="720" height="1280"></canvas></div><div class="vx-rail" id="vxRail"></div></div>
  <div class="vx-time"><button id="vxPlay" aria-label="Play">${icon("play")}</button><input type="range" id="vxSeek" min="0" max="1" step="0.01" value="0"><span id="vxClock"></span></div>
  <div class="vx-strip" id="vxStrip"></div>
  <div class="vx-panel" id="vxPanel"></div>
</div>`);

const canvas = $("vxCanvas");
const pen = canvas.getContext("2d");
const scene = document.createElement("canvas");  // current clip only
const last = document.createElement("canvas");   // last frame drawn
const prev = document.createElement("canvas");   // end of the previous clip
const soft = document.createElement("canvas");  // blurred background
let lastId = null, prevId = null;
let previewing = false, playingId = null;

// percent = null means the step cannot be measured, so the ring just spins
export function showProgress(text, percent = null) {
    const box = $("vxLoad"), known = percent !== null;
    const value = known ? Math.round(clamp(percent, 0, 100)) : 0;
    box.hidden = false;
    box.classList.toggle("spin-only", !known);
    box.style.setProperty("--p", known ? value : 25);
    $("vxPercent").textContent = known ? `${value}%` : "";
    $("vxLabel").textContent = text;
}
export function hideProgress() {
    $("vxLoad").hidden = true;
}

// Reads the file piece by piece so there is a real percentage to show
async function readFile(file, label) {
    showProgress(label, 0);
    if (!file.stream) return;
    const reader = file.stream().getReader();
    let done = 0;
    for (;;) {
        const part = await reader.read();
        if (part.done) return;
        done += part.value.length;
        showProgress(label, done / file.size * 100);
    }
}
export function stopPreview() {
    playing?.abort();
}

// ---------- Project ----------
const clipLength = (c) => (c.end - c.start) / c.speed;
const total = () => P.clips.reduce((sum, c) => sum + clipLength(c), 0);

function clipAt(t) {
    let from = 0;
    for (let i = 0; i < P.clips.length; i++) {
        const length = clipLength(P.clips[i]);
        if (t < from + length || i === P.clips.length - 1) return { c: P.clips[i], i, local: clamp(t - from, 0, length), from };
        from += length;
    }
}
const current = () => P.clips.find((c) => c.id === selClip) || clipAt(playhead).c;

const copy = (p) => ({
    ...p,
    clips: p.clips.map((c) => ({ ...c })),
    layers: p.layers.map((l) => ({ ...l })),
    voices: p.voices.map((v) => ({ ...v })),
    song: p.song && { ...p.song }
});
const signature = () => JSON.stringify(P, (key, v) => (v instanceof Blob ? v.size : v));

export function hasEdits() {
    return Boolean(P) && signature() !== pristine;
}

function newClip(file, type, length) {
    return {
        id: uid(), type, file, start: 0, end: length, dur: length, speed: 1, volume: 1,
        rotate: 0, zoom: 1, x: 0, y: 0, fit: "Fit", filter: "None", strength: 1,
        bright: 1, contrast: 1, sat: 1, warm: 0, trans: "None", transTime: 0.5, fx: "None"
    };
}

// ---------- Loading files ----------
function loadVideo(file) {
    return new Promise((resolve, reject) => {
        const el = document.createElement("video");
        el.playsInline = true;
        el.preload = "auto";
        const fail = () => reject(new Error("The editor could not open this video. You can still tap Post to share it without edits."));
        const timer = setTimeout(fail, 45000);
        const ready = () => {
            if (!Number.isFinite(el.duration) || el.readyState < 2) return;
            clearTimeout(timer);
            el.muted = false;
            el.onloadeddata = el.ondurationchange = el.onseeked = null;
            el.currentTime = 0;
            resolve(el);
        };
        // Some recorded videos hide their length until we jump to the end
        el.onloadedmetadata = () => { if (!Number.isFinite(el.duration)) el.currentTime = 1e7; };
        el.onloadeddata = el.ondurationchange = el.onseeked = ready;
        el.onerror = () => { clearTimeout(timer); fail(); };
        el.muted = true;
        el.src = URL.createObjectURL(file);
        el.load();
    });
}

// Full-size phone photos use a lot of memory, so keep a smaller copy
async function loadPhoto(file) {
    const full = await createImageBitmap(file);
    const scale = 1600 / Math.max(full.width, full.height);
    if (scale >= 1) return full;
    const small = await createImageBitmap(full, {
        resizeWidth: Math.round(full.width * scale),
        resizeHeight: Math.round(full.height * scale),
        resizeQuality: "high"
    });
    full.close();
    return small;
}

async function load(item, type) {
    if (media.has(item.id)) return media.get(item.id);
    const el = type === "video" ? await loadVideo(item.file) : await loadPhoto(item.file);
    if (type === "video") el.onseeked = () => { if (!playing) draw(); };
    media.set(item.id, { el, gain: null });
    return media.get(item.id);
}

async function loadAll() {
    for (const c of P.clips) await load(c, c.type);
    for (const l of P.layers) if (l.kind === "image") await load(l, "photo");
}

async function addClips(files) {
    for (const file of files) {
        const type = file.type.startsWith("video") ? "video" : "photo";
        if (file.size > 200 * 1024 * 1024) { alert("Each file must be under 200 MB."); continue; }
        const clip = newClip(file, type, 5);
        try {
            await readFile(file, type === "video" ? "Loading video..." : "Loading photo...");
            showProgress("Preparing...");
            const item = await load(clip, type);
            if (type === "video") {
                clip.dur = item.el.duration;
                clip.end = Math.min(clip.dur, MAX_SECONDS);
            } else clip.dur = MAX_SECONDS;
            P.clips.push(clip);
            selClip = clip.id;
        } catch (error) {
            alert(error.message);
        }
    }
}

// ---------- Drawing ----------
function setSize() {
    const first = media.get(P.clips[0].id)?.el;
    const ratio = RATIOS[P.ratio] ||
        (first ? (first.videoWidth || first.width) / (first.videoHeight || first.height) : 9 / 16);
    const turned = !RATIOS[P.ratio] && P.clips[0].rotate % 180 !== 0;
    const shape = turned ? 1 / ratio : ratio;
    const long = (previewing ? 360 : P.quality) * 16 / 9;
    const w = Math.round((shape >= 1 ? long : long * shape) / 2) * 2;
    const h = Math.round((shape >= 1 ? long / shape : long) / 2) * 2;
    if (canvas.width === w && canvas.height === h && scene.width === w && scene.height === h) return;
    for (const target of [canvas, scene, last, prev]) { target.width = w; target.height = h; }
    lastId = prevId = null;
}

function drawClip(ctx, c, local) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const el = media.get(c.id)?.el;
    if (!el) return;
    const sw = el.videoWidth || el.width, sh = el.videoHeight || el.height;
    const turned = c.rotate % 180 !== 0;
    const rw = turned ? sh : sw, rh = turned ? sw : sh;
    const cover = Math.max(w / rw, h / rh), contain = Math.min(w / rw, h / rh);

    const paint = (scale, dx, dy) => {
        ctx.save();
        ctx.translate(w / 2 + dx, h / 2 + dy);
        ctx.rotate(c.rotate * Math.PI / 180);
        ctx.drawImage(el, -sw * scale / 2, -sh * scale / 2, sw * scale, sh * scale);
        ctx.restore();
    };

    // Soft background behind videos that do not fill the screen
    if (c.fit === "Fit" && cover - contain > 0.001) {
        // Shrinking then stretching blurs it, much faster than a blur filter
        const k = 24, tiny = soft.getContext("2d");
        soft.width = Math.ceil(w / k);
        soft.height = Math.ceil(h / k);
        tiny.translate(soft.width / 2, soft.height / 2);
        tiny.rotate(c.rotate * Math.PI / 180);
        tiny.drawImage(el, -sw * cover / k / 2, -sh * cover / k / 2, sw * cover / k, sh * cover / k);
        ctx.drawImage(soft, 0, 0, w, h);
        ctx.fillStyle = "rgba(0,0,0,.5)";
        ctx.fillRect(0, 0, w, h);
    }

    let zoom = c.zoom, dx = c.x * w, dy = c.y * h;
    if (c.fx === "Pulse") zoom *= 1 + 0.06 * Math.abs(Math.sin(local * 5));
    if (c.fx === "Shake") { dx += Math.sin(local * 47) * w * 0.012; dy += Math.cos(local * 39) * h * 0.008; }

    ctx.save();
    const warm = c.warm > 0 ? `sepia(${c.warm * 0.5})` : c.warm < 0 ? `hue-rotate(${-c.warm * 30}deg)` : "";
    const video = c.type === "video" ? VIDEO_FILTERS[c.filter] : null;
    const look = video ? video.css || "" : FILTERS[c.filter](c.strength);
    const plain = !look && c.bright === 1 && c.contrast === 1 && c.sat === 1 && !warm && c.fx !== "Blur";
    if (!plain) ctx.filter = `${look} brightness(${c.bright}) contrast(${c.contrast}) saturate(${c.sat}) ${warm} ${c.fx === "Blur" ? "blur(6px)" : ""}`;
    paint((c.fit === "Fill" ? cover : contain) * zoom, dx, dy);
    ctx.restore();
    if (video?.tint) {
        ctx.fillStyle = video.tint;
        ctx.fillRect(0, 0, w, h);
    }

    if (c.fx === "Mirror") {
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(ctx.canvas, 0, 0, w / 2, h, 0, 0, w / 2, h);
        ctx.restore();
    }
    if (c.fx === "Glitch" && Math.floor(local * 12) % 3 === 0) {
        for (let i = 0; i < 6; i++) {
            const y = (Math.sin(local * 91 + i * 17) * 0.5 + 0.5) * h * 0.95;
            ctx.drawImage(ctx.canvas, 0, y, w, h * 0.04, Math.sin(local * 53 + i) * w * 0.08, y, w, h * 0.04);
        }
    }
    if (c.fx === "Vignette") {
        const shade = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
        shade.addColorStop(0, "transparent");
        shade.addColorStop(1, "rgba(0,0,0,.8)");
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, w, h);
    }
}

function drawTransition(name, p) {
    const w = canvas.width, h = canvas.height;
    pen.save();
    if (name === "Fade") {
        pen.drawImage(p < 0.5 ? prev : scene, 0, 0);
        pen.fillStyle = `rgba(0,0,0,${1 - Math.abs(p - 0.5) * 2})`;
        pen.fillRect(0, 0, w, h);
    } else if (name === "Flash") {
        pen.drawImage(scene, 0, 0);
        pen.fillStyle = `rgba(255,255,255,${1 - p})`;
        pen.fillRect(0, 0, w, h);
    } else {
        pen.drawImage(prev, name === "Push" ? -w * p : 0, 0);
        if (name === "Dissolve") pen.globalAlpha = p;
        if (name === "Slide") pen.translate(0, h * (1 - p));
        if (name === "Push") pen.translate(w * (1 - p), 0);
        if (name === "Swipe") { pen.beginPath(); pen.rect(0, 0, w * p, h); pen.clip(); }
        if (name === "Zoom" || name === "Spin") {
            pen.translate(w / 2, h / 2);
            if (name === "Spin") pen.rotate((1 - p) * Math.PI);
            pen.scale(Math.max(p, 0.01), Math.max(p, 0.01));
            pen.translate(-w / 2, -h / 2);
        }
        if (name === "Blur") { pen.filter = `blur(${(1 - p) * 30}px)`; pen.globalAlpha = p; }
        pen.drawImage(scene, 0, 0);
    }
    pen.restore();
}

function drawLayer(l, t) {
    if (t < l.from || t > l.to) return;
    const w = canvas.width, h = canvas.height;
    const inTime = clamp((t - l.from) / 0.4, 0, 1), outTime = clamp((l.to - t) / 0.4, 0, 1);
    const size = l.size * w;
    pen.save();
    pen.globalAlpha = l.opacity * (l.anim === "Fade" ? Math.min(inTime, outTime) : 1);
    pen.translate(l.x * w, l.y * h + (l.anim === "Rise" ? (1 - inTime) * h * 0.1 : 0));
    pen.rotate(l.rot * Math.PI / 180);
    if (l.anim === "Pop") pen.scale(0.3 + 0.7 * inTime, 0.3 + 0.7 * inTime);

    if (l.kind === "image") {
        const el = media.get(l.id)?.el;
        if (el) {
            const width = size * 4, height = width * el.height / el.width;
            pen.drawImage(el, -width / 2, -height / 2, width, height);
            l.box = [width / 2, height / 2];
        }
    } else {
        pen.font = `${l.bold ? "bold " : ""}${size}px "${l.font}", sans-serif`;
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        let lines = l.text.split("\n");
        if (l.anim === "Typing") {
            let left = Math.floor((t - l.from) * 15);
            lines = lines.map((line) => { const part = line.slice(0, Math.max(0, left)); left -= line.length; return part; });
        }
        const wide = Math.min(w * 0.94, Math.max(...l.text.split("\n").map((s) => pen.measureText(s).width)));
        const tall = size * 1.2 * lines.length;
        l.box = [wide / 2 + size * 0.3, tall / 2];
        if (l.bg) { pen.fillStyle = l.bgColor; pen.fillRect(-l.box[0], -l.box[1], l.box[0] * 2, l.box[1] * 2); }
        if (l.shadow) { pen.shadowColor = "#000"; pen.shadowBlur = size / 4; pen.shadowOffsetY = size / 12; }
        lines.forEach((line, i) => {
            const y = (i - (lines.length - 1) / 2) * size * 1.2;
            if (l.outline) { pen.strokeStyle = "#000"; pen.lineWidth = size / 7; pen.lineJoin = "round"; pen.strokeText(line, 0, y, w * 0.94); }
            pen.fillStyle = l.color;
            pen.fillText(line, 0, y, w * 0.94);
        });
    }
    pen.restore();
}

function draw() {
    if (!P?.clips.length) return;
    setSize();
    const { c, i, local } = clipAt(playhead);
    if (lastId && lastId !== c.id) {
        prev.getContext("2d").drawImage(last, 0, 0);
        prevId = lastId;
    }
    drawClip(scene.getContext("2d"), c, local);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    const time = Math.min(c.transTime, clipLength(c));
    if (i > 0 && c.trans !== "None" && local < time && prevId === P.clips[i - 1].id) drawTransition(c.trans, local / time);
    else pen.drawImage(scene, 0, 0);
    last.getContext("2d").drawImage(scene, 0, 0);
    lastId = c.id;
    for (const l of P.layers) drawLayer(l, playhead);
    $("vxSeek").max = total();
    $("vxSeek").value = playhead;
    $("vxClock").textContent = `${playhead.toFixed(1)} / ${total().toFixed(1)}s`;
}

function seek(t) {
    playhead = clamp(t, 0, total());
    const { c, local } = clipAt(playhead);
    const el = media.get(c.id)?.el;
    if (c.type === "video" && el) el.currentTime = c.start + local * c.speed;
    draw();
}

// ---------- Playing and recording ----------
function unlockAudio() {
    if (!audio) {
        audio = new AudioContext();
        master = audio.createGain();
    }
    audio.resume();
}

async function decode(blob) {
    if (!buffers.has(blob)) buffers.set(blob, await audio.decodeAudioData(await blob.arrayBuffer()));
    return buffers.get(blob);
}

async function play({ record = false } = {}) {
    stopPreview();
    unlockAudio();
    const control = playing = new AbortController();
    const nodes = [], videos = [], chunks = [];
    let timer = null, stream = null, recorder = null;
    $("vxPlay").innerHTML = icon("pause");
    try {
        await loading;
        await loadAll();
        previewing = !record;
        playingId = null;
        setSize();
        const length = total();
        if (record && !window.MediaRecorder) throw new Error("This browser cannot export videos. Try Chrome.");
        if (record && length > MAX_SECONDS + 0.1) throw new Error(`Your video is ${Math.round(length)} seconds. Please cut it to ${MAX_SECONDS} or less.`);
        const t0 = record || playhead >= length - 0.05 ? 0 : playhead;
        const output = record ? audio.createMediaStreamDestination() : audio.destination;
        master.disconnect();
        master.connect(output);
        master.gain.value = micRecorder ? 0 : 1;

        for (const c of P.clips) {
            if (c.type !== "video") continue;
            const item = media.get(c.id);
            if (!item.gain) {
                item.gain = audio.createGain();
                audio.createMediaElementSource(item.el).connect(item.gain).connect(master);
            }
            item.gain.gain.value = c.volume;
            videos.push(item.el);
            item.el.play().catch(() => {});
            item.el.pause();
            if (Math.abs(item.el.currentTime - c.start) > 0.05) {
                await new Promise((done) => { item.el.addEventListener("seeked", done, { once: true }); item.el.currentTime = c.start; setTimeout(done, 3000); });
            }
        }

        const tracks = [...(P.song ? [{ ...P.song, loop: true }] : []), ...P.voices.map((v) => ({ ...v }))];
        for (const track of tracks) track.buffer = await decode(track.file);
        if (control.signal.aborted) return null;

        playhead = t0;
        lastId = prevId = null;
        if (t0 > 0) seek(t0); else draw();

        if (record) {
            stream = canvas.captureStream(30);
            stream.addTrack(output.stream.getAudioTracks()[0]);
            const type = ["video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm"]
                .find((x) => MediaRecorder.isTypeSupported(x));
            // Keeps made videos well under the upload limit
            const bits = Math.floor(Math.min(P.quality > 480 ? 2500000 : 1200000, 17 * 8e6 / length - 128000));
            recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bits, audioBitsPerSecond: 128000 });
            recorder.ondataavailable = (e) => chunks.push(e.data);
            recorder.start(1000);
        }

        const now = audio.currentTime;
        for (const track of tracks) {
            const at = track.at || 0;
            if (!track.loop && at + track.buffer.duration <= t0) continue;
            if (at >= length) continue;
            const source = audio.createBufferSource();
            const gain = audio.createGain();
            source.buffer = track.buffer;
            source.loop = Boolean(track.loop);
            source.connect(gain).connect(master);
            const begin = now + Math.max(0, at - t0);
            const skip = (track.offset || 0) + Math.max(0, t0 - at);
            const end = now + length - t0;
            gain.gain.setValueAtTime(track.volume, now);
            if (track.fadeIn && t0 <= at) { gain.gain.setValueAtTime(0, begin); gain.gain.linearRampToValueAtTime(track.volume, begin + 1.5); }
            if (track.fadeOut && end - 1.5 > begin + 1.5) { gain.gain.setValueAtTime(track.volume, end - 1.5); gain.gain.linearRampToValueAtTime(0, end); }
            source.start(begin, skip % track.buffer.duration);
            nodes.push(source);
        }

        let clock = audio.currentTime;
        await new Promise((resolve, reject) => {
            timer = setInterval(() => {
                try {
                    if (control.signal.aborted) throw new DOMException("Stopped", "AbortError");
                    if (record && document.hidden) throw new Error("Keep VitalStar open while your video is being made.");
                    const tick = audio.currentTime - clock;
                    clock += tick;
                    const { c, local, from } = clipAt(playhead);
                    const el = media.get(c.id).el;
                    for (const other of videos) if (other !== el && !other.paused) other.pause();
                    if (c.type === "video") {
                        el.playbackRate = c.speed;
                        if (playingId !== c.id) el.currentTime = c.start + local * c.speed;
                        if (el.paused && !el.ended) el.play().catch(() => {});
                        // A slow phone just plays slower, without jumping around
                        if (!el.seeking) {
                            const at = el.ended ? c.end : el.currentTime;
                            const done = at >= c.end - 0.05;
                            const next = done ? from + clipLength(c) : from + (at - c.start) / c.speed;
                            playhead = Math.min(length, Math.max(playhead, next));
                        }
                    } else playhead = Math.min(length, playhead + tick);
                    playingId = c.id;
                    draw();
                    if (record) showProgress("Step 1 of 2: Making video...", playhead / length * 100);
                    if (playhead >= length) resolve();
                } catch (error) {
                    reject(error);
                }
            }, 1000 / 30);
        });

        if (!record) return null;
        await new Promise((resolve) => { recorder.onstop = resolve; recorder.stop(); });
        const type = recorder.mimeType.split(";")[0];
        return new File(chunks, type === "video/mp4" ? "post.mp4" : "post.webm", { type });
    } finally {
        clearInterval(timer);
        if (recorder?.state === "recording") recorder.stop();
        nodes.forEach((n) => n.stop());
        videos.forEach((v) => v.pause());
        stream?.getVideoTracks().forEach((t) => t.stop());
        if (playing === control) {
            playing = null;
            previewing = false;
            $("vxPlay").innerHTML = icon("play");
        }
    }
}

// A photo stays a photo unless it has sound or a moving effect
const isStill = () => P?.clips.length === 1 && P.clips[0].type === "photo" && !P.song && !P.voices.length &&
    !["Pulse", "Shake", "Glitch"].includes(P.clips[0].fx);

async function makePhoto() {
    await loadAll();
    const layers = P.layers, at = playhead;
    // Show every text and sticker fully, without its animation
    P.layers = layers.map((l) => ({ ...l, anim: "None", from: 0, to: Infinity }));
    playhead = 0;
    lastId = prevId = null;
    draw();
    const blob = new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    P.layers = layers;
    playhead = at;
    const result = await blob;
    if (!result) throw new Error("Could not save the edited photo.");
    return new File([result], "post.jpg", { type: "image/jpeg" });
}

export const ready = () => loading;

// Video filters that Cloudinary can also apply
const VIDEO_FILTERS = {
    None: {},
    "B & W": { css: "grayscale(1)", cloud: "e_saturation:-100" },
    Warm: { tint: "rgba(255,140,0,.14)" },
    Cool: { tint: "rgba(0,120,255,.14)" },
    Vivid: { css: "saturate(1.4) contrast(1.15)", cloud: "e_saturation:40/e_contrast:15" },
    Fade: { css: "contrast(.7) brightness(1.15)", cloud: "e_contrast:-30/e_brightness:15" }
};

// Text, stickers and tint go into one see-through picture to lay on the video
async function makeOverlay(c) {
    const tint = VIDEO_FILTERS[c.filter].tint;
    if (!P.layers.length && !tint) return null;
    setSize();
    pen.clearRect(0, 0, canvas.width, canvas.height);
    if (tint) {
        pen.fillStyle = tint;
        pen.fillRect(0, 0, canvas.width, canvas.height);
    }
    for (const l of P.layers) drawLayer({ ...l, anim: "None", from: 0, to: Infinity }, 0);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    draw();
    if (!blob) throw new Error("Could not prepare your text and stickers.");
    return new File([blob], "overlay.png", { type: "image/png" });
}

// Videos are never recorded on the phone: Cloudinary applies the edits
export async function serverEdit() {
    const c = P?.clips[0];
    if (!c || c.type !== "video") return null;
    await loadAll();
    const overlay = await makeOverlay(c);
    const song = P.song;
    const length = (c.end - c.start).toFixed(1);
    return {
        files: [overlay, song?.file].filter(Boolean),
        // ids are the Cloudinary names of those files, in the same order
        build(ids) {
            const list = [...ids];
            const parts = [`so_${c.start.toFixed(1)},eo_${c.end.toFixed(1)}`, "c_limit,w_1280,h_1280"];
            if (c.rotate) parts.push(`a_${c.rotate}`);
            if (VIDEO_FILTERS[c.filter].cloud) parts.push(VIDEO_FILTERS[c.filter].cloud);
            if (overlay) parts.push(`l_${list.shift()}/c_scale,fl_relative,w_1.0,h_1.0/fl_layer_apply`);
            if (song) {
                const volume = song.volume < 1 ? `/e_volume:${Math.round((song.volume - 1) * 100)}` : "";
                parts.push(`l_video:${list.shift()},du_${length}${volume}/fl_layer_apply`);
            }
            return parts.join("/");
        }
    };
}

export async function makeVideo() {
    await loading;
    if (isStill()) return makePhoto();
    const file = await play({ record: true });
    if (!file) throw new Error("Video export was stopped.");
    return file;
}

// ---------- Editing controls ----------
function commit() {
    history = history.slice(0, step + 1);
    history.push(copy(P));
    if (history.length > 50) history.shift();
    step = history.length - 1;
}

async function restore(to) {
    if (to < 0 || to >= history.length) return;
    stopPreview();
    step = to;
    P = copy(history[step]);
    await loadAll();
    refresh();
}

function change(fn) {
    stopPreview();
    fn();
    commit();
    refresh();
}

function el(tag, props = {}, parent = $("vxPanel")) {
    const node = Object.assign(document.createElement(tag), props);
    parent.appendChild(node);
    return node;
}
const button = (label, fn, on = false, mark = "") => {
    const node = el("button", { type: "button", textContent: label, className: on ? "on" : "", onclick: fn });
    if (mark) node.insertAdjacentHTML("afterbegin", icon(mark, 16) + " ");
    return node;
};
const note = (text) => el("small", { textContent: text });
const chips = (list, value, pick) => list.forEach((name) => button(name, () => change(() => pick(name)), name === value));
const toggle = (label, target, key) => button(label, () => change(() => { target[key] = !target[key]; }), target[key]);

function slider(label, target, key, min, max, stepSize = 0.05, after) {
    const row = el("label", {});
    el("span", { textContent: label }, row);
    const input = el("input", { type: "range", min, max, step: stepSize }, row);
    input.value = target[key];
    const shown = el("span", { textContent: Number(target[key]).toFixed(1) }, row);
    input.oninput = () => {
        stopPreview();
        target[key] = Number(input.value);
        shown.textContent = target[key].toFixed(1);
        after ? after() : draw();
    };
    input.onchange = () => { commit(); strip(); };
}

function pickSound() {
    stopPreview();
    unlockAudio();
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "audio/*" });
    input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        try {
            await readFile(file, "Adding sound...");
            showProgress("Preparing sound...");
            await decode(file);
            P.song = { file, name: file.name, offset: 0, at: 0, volume: 1, fadeIn: false, fadeOut: true };
            const only = P.clips[0];
            if (only.type === "photo" && only.end === 5) only.end = 15;
            commit();
        } catch (error) {
            alert("Could not add that sound. " + error.message);
        }
        hideProgress();
        refresh();
    };
    input.click();
}

function addLayer(more) {
    const layer = {
        id: uid(), kind: "text", text: "Your text", x: 0.5, y: 0.5, size: 0.08, rot: 0, color: "#ffffff",
        bg: false, bgColor: "#fe2c55", font: "Arial", bold: true, outline: true, shadow: false,
        opacity: 1, anim: "None", from: 0, to: total(), ...more
    };
    P.layers.push(layer);
    selLayer = layer.id;
}

function layerControls(l) {
    const box = el("textarea", { rows: 2, value: l.text });
    box.oninput = () => { l.text = box.value; draw(); };
    box.onchange = commit;
    const row = el("label", { textContent: "Text colour " });
    const input = el("input", { type: "color", value: l.color }, row);
    input.oninput = () => { l.color = input.value; draw(); };
    input.onchange = commit;
    toggle("Background", l, "bg");
    slider("Size", l, "size", 0.03, 0.4, 0.005);
    button("Delete", () => change(() => { P.layers = P.layers.filter((x) => x !== l); selLayer = null; }), false, "trash");
    note("Drag it on the picture to move it.");
}

function layerList(kind) {
    P.layers.filter((l) => l.kind === kind).forEach((l, i) =>
        button(l.kind === "image" ? `Image ${i + 1}` : l.text.slice(0, 14) || "(empty)",
            () => { selLayer = l.id; seek(l.from + 0.5); panel(); }, l.id === selLayer));
    const chosen = P.layers.find((l) => l.id === selLayer && l.kind === kind);
    if (chosen) layerControls(chosen);
}

const PANELS = {
    Clip() {
        const c = current();
        if (c.type === "video") {
            slider("Start", c, "start", 0, c.dur, 0.1, () => { c.start = Math.min(c.start, c.end - 0.2); seekClip(c, false); });
            slider("End", c, "end", 0, c.dur, 0.1, () => { c.end = Math.max(c.end, c.start + 0.2); seekClip(c, true); });
        }
        button("Rotate", () => change(() => { c.rotate = (c.rotate + 90) % 360; }), false, "rotate");
    },
    Sound() {
        button(P.song ? "Change music" : "Add music", pickSound, false, "music");
        if (!P.song) return note("Pick a song saved on your phone. Use music you have the right to post.");
        note(P.song.name || "Music");
        slider("Music volume", P.song, "volume", 0, 1);
        button("Remove music", () => change(() => { P.song = null; }), false, "trash");
    },
    Text() {
        button("Add text", () => change(() => addLayer({ y: 0.3 })), false, "plus");
        layerList("text");
    },
    Stickers() {
        EMOJIS.forEach((e) => button(e, () => change(() => addLayer({ text: e, y: 0.68, size: 0.18, outline: false }))));
        layerList("text");
    },
    Filters() {
        const c = current();
        chips(Object.keys(c.type === "video" ? VIDEO_FILTERS : FILTERS), c.filter, (v) => { c.filter = v; });
        if (!("filter" in pen)) note("This browser cannot show filters. Use Chrome.");
    }
};

function seekClip(c, atEnd) {
    let from = 0;
    for (const other of P.clips) { if (other === c) break; from += clipLength(other); }
    seek(from + (atEnd ? Math.max(0, clipLength(c) - 0.05) : 0));
}

function panel() {
    const box = $("vxPanel");
    const top = box.dataset.tool === tool ? box.scrollTop : 0;
    box.textContent = "";
    box.dataset.tool = tool;
    PANELS[tool]();
    box.scrollTop = top;
}

function strip() {
    const box = $("vxStrip");
    box.textContent = "";
    const chosen = current();
    P.clips.forEach((c, i) => {
        const b = el("button", { type: "button", textContent: ` ${i + 1} · ${clipLength(c).toFixed(1)}s`, className: c === chosen ? "on" : "" }, box);
        b.insertAdjacentHTML("afterbegin", icon(c.type === "video" ? "video" : "image", 14));
        b.style.width = `${Math.max(76, clipLength(c) * 14)}px`;
        b.onclick = () => { stopPreview(); selClip = c.id; seekClip(c, false); strip(); panel(); };
    });
}

function refresh() {
    if (!P.clips.some((c) => c.id === selClip)) selClip = null;
    playhead = Math.min(playhead, total());
    strip();
    panel();
    seek(playhead);
}

[["scissors", "Clip"], ["music", "Sound"], ["text", "Text"], ["smile", "Stickers"], ["filter", "Filters"]].forEach(([mark, name]) => {
    const b = el("button", { type: "button" }, $("vxRail"));
    b.dataset.tool = name;
    el("b", { innerHTML: icon(mark, 22) }, b);
    b.append(name);
    b.onclick = () => openTool(name);
});

function openTool(name) {
    tool = name;
    for (const b of $("vxRail").children) b.className = b.dataset.tool === name ? "on" : "";
    panel();
}

async function openEditor() {
    await loading;
    if (!P) return;
    $("vx").hidden = false;
    openTool(tool);
    refresh();
}

function closeEditor() {
    stopPreview();
    micRecorder?.stop();
    $("vx").hidden = true;
}

$("vxOpen").onclick = openEditor;
// Throw away any changes and keep the file as it was picked
$("vxClose").onclick = async () => {
    if (history.length > 1 && !confirm("Remove your edits and keep the original?")) return;
    await restore(0);
    history = history.slice(0, 1);
    closeEditor();
    showOriginal();
};
$("vxDone").onclick = async () => {
    closeEditor();
    const video = P?.clips[0].type === "video";
    if (!hasEdits()) return showOriginal();
    showProgress("Preparing preview...");
    try {
        if (video) {
            seek(0);
            await new Promise((done) => setTimeout(done, 700));
        }
        const file = await makePhoto();
        $("imagePreview").src = URL.createObjectURL(file);
        $("imagePreview").style.display = "block";
        $("videoPreview").pause();
        $("videoPreview").style.display = "none";
        $("vxNote").hidden = !video && isStill();
    } catch (error) {
        alert("Your edits are kept, but the preview could not be shown. " + error.message);
    }
    hideProgress();
};
function showOriginal() {
    $("vxNote").hidden = true;
    if (P?.clips[0].type !== "video") {
        if (P) $("imagePreview").src = URL.createObjectURL(P.clips[0].file);
        return;
    }
    $("imagePreview").style.display = "none";
    $("videoPreview").style.display = "block";
}
$("vxUndo").onclick = () => restore(step - 1);
$("vxRedo").onclick = () => restore(step + 1);
$("vxPlay").onclick = () => playing ? stopPreview() : play().catch((e) => { if (e.name !== "AbortError") alert(e.message); });
$("vxSeek").oninput = () => { const t = Number($("vxSeek").value); stopPreview(); selClip = null; seek(t); };
$("vxSeek").onchange = () => { strip(); panel(); };

// Drag text, stickers and overlay photos on the video
let drag = null;
const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
};
canvas.onpointerdown = (e) => {
    const [x, y] = point(e);
    const hit = [...P.layers].reverse().find((l) => l.box && playhead >= l.from && playhead <= l.to &&
        Math.abs(x - l.x) * canvas.width <= l.box[0] && Math.abs(y - l.y) * canvas.height <= l.box[1]);
    if (!hit) return;
    stopPreview();
    selLayer = hit.id;
    drag = { layer: hit, dx: hit.x - x, dy: hit.y - y };
    canvas.setPointerCapture(e.pointerId);
    if (!["Text", "Stickers"].includes(tool)) openTool("Text");
    else panel();
};
canvas.onpointermove = (e) => {
    if (!drag) return;
    const [x, y] = point(e);
    drag.layer.x = clamp(x + drag.dx, 0, 1);
    drag.layer.y = clamp(y + drag.dy, 0, 1);
    draw();
};
canvas.onpointerup = canvas.onpointercancel = () => { if (drag) { drag = null; commit(); } };

// ---------- Picking a file on the page ----------
function reset() {
    stopPreview();
    P = null;
    // Phones can only hold a few videos open, so release the old ones
    for (const { el } of media.values()) {
        if (el instanceof HTMLVideoElement) {
            el.onseeked = el.onerror = null;
            el.pause();
            URL.revokeObjectURL(el.src);
            el.removeAttribute("src");
            el.load();
        }
    }
    media.clear();
    history = []; step = 0; playhead = 0;
    selClip = selLayer = lastId = prevId = null;
    $("vxOpen").hidden = true;
    $("vxNote").hidden = true;
}

function picked(input, limit, name) {
    const file = input.files[0];
    const draft = restoring;
    restoring = null;
    reset();
    input.copy = null;
    if (!file) return;
    if (!draft && file.size > limit * 1024 * 1024) {
        alert(`This ${name} is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${limit} MB. Please choose a ${name === "video" ? "shorter" : "smaller"} one.`);
        input.value = "";
        // Let create-post.js finish first, then clear its preview
        setTimeout(() => ["imagePreview", "videoPreview"].forEach((id) => {
            $(id).removeAttribute("src");
            $(id).style.display = "none";
        }));
        return;
    }
    // Copy the file now, while the phone still lets us read it
    input.copy = file.arrayBuffer().then((data) => new File([data], file.name, { type: file.type }));
    input.copy.catch(() => {});

    loading = (async () => {
        showProgress("Reading your file...");
        const kept = await input.copy.catch(() => {
            throw new Error("Your phone could not read this file. If it is stored online, download it first, then pick it again.");
        });
        P = { ratio: "Original", quality: navigator.deviceMemory <= 4 ? 480 : 720, clips: [], layers: [], voices: [], song: null };
        if (draft) {
            P = copy(draft);
            await loadAll();
            unlockAudio();
            if (P.song) await decode(P.song.file);
            pristine = null;
        } else {
            await addClips([kept]);
            if (!P.clips.length) { P = null; return; }
            // A long video is trimmed to the limit, so it must be re-made
            pristine = P.clips[0].dur > MAX_SECONDS + 0.5 && P.clips[0].type === "video" ? null : signature();
        }
        selClip = null;
        commit();
        $("vxOpen").hidden = false;
    })().catch((error) => { P = null; alert("Editor: " + error.message); }).finally(hideProgress);
    loading.then(openEditor);
}

imageInput.addEventListener("change", () => picked(imageInput, 4, "image"));
videoInput.addEventListener("change", () => picked(videoInput, 40, "video"));

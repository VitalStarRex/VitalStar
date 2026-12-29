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
.vx-strip{display:flex;gap:3px;overflow-x:auto;padding:0 8px 6px;min-height:46px}
.vx .vx-strip button{height:40px;min-width:76px;overflow:hidden;white-space:nowrap;border:2px solid transparent}
.vx .vx-strip button.on{border-color:#fff}
.vx-panel{height:28dvh;overflow-y:auto;padding:8px;background:#111;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start}
.vx-panel label{width:100%;display:flex;gap:8px;align-items:center;font-size:13px}
.vx-panel label input[type=range]{flex:1;min-width:0}
.vx-panel input[type=text],.vx-panel textarea{width:100%;padding:8px;border-radius:8px;border:1px solid #444;background:#1c1c1c;color:#fff;font-size:15px}
.vx-panel small{width:100%;color:#aaa}
.vx-msg{position:absolute;left:0;right:0;top:52px;text-align:center;pointer-events:none;font-size:13px;text-shadow:0 0 4px #000}
</style>`);

document.querySelector(".upload-buttons").insertAdjacentHTML("afterend", `
<button type="button" class="vx-open" id="vxOpen" hidden>${icon("scissors")} Edit</button>
<button type="button" class="vx-open" id="vxDraft" hidden>${icon("folder")} Open saved draft</button>
<div class="bar" id="bar" hidden><span id="barText"></span><progress id="barFill" max="100" value="0"></progress></div>`);

document.body.insertAdjacentHTML("beforeend", `
<div class="vx" id="vx" hidden>
  <div class="vx-top"><button id="vxClose">Don't edit</button><button id="vxUndo" aria-label="Undo">${icon("undo")}</button><button id="vxRedo" aria-label="Redo">${icon("redo")}</button><span></span>
    <button id="vxSave">Save draft</button><button id="vxDone" class="on">Done</button></div>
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

export function showProgress(text, percent) {
    const label = `${text} ${Math.round(percent)}%`;
    $("bar").hidden = false;
    $("barText").textContent = label;
    $("barFill").value = percent;
    $("vxMsg").textContent = label;
}
export function hideProgress() {
    $("bar").hidden = true;
    $("vxMsg").textContent = "";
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
        const fail = () => reject(new Error("This phone cannot open that video."));
        const timer = setTimeout(fail, 20000);
        const ready = () => {
            if (!Number.isFinite(el.duration) || el.readyState < 2) return;
            clearTimeout(timer);
            el.onloadeddata = el.ondurationchange = el.onseeked = null;
            el.currentTime = 0;
            resolve(el);
        };
        // Some recorded videos hide their length until we jump to the end
        el.onloadedmetadata = () => { if (!Number.isFinite(el.duration)) el.currentTime = 1e7; };
        el.onloadeddata = el.ondurationchange = el.onseeked = ready;
        el.onerror = () => { clearTimeout(timer); fail(); };
        el.src = URL.createObjectURL(file);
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
    const long = P.quality * 16 / 9;
    const w = Math.round((ratio >= 1 ? long : long * ratio) / 2) * 2;
    const h = Math.round((ratio >= 1 ? long / ratio : long) / 2) * 2;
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
    const plain = c.filter === "None" && c.bright === 1 && c.contrast === 1 && c.sat === 1 && !warm && c.fx !== "Blur";
    if (!plain) ctx.filter = `${FILTERS[c.filter](c.strength)} brightness(${c.bright}) contrast(${c.contrast}) saturate(${c.sat}) ${warm} ${c.fx === "Blur" ? "blur(6px)" : ""}`;
    paint((c.fit === "Fill" ? cover : contain) * zoom, dx, dy);
    ctx.restore();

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
            // Keep the file under the 20 MB upload limit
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
                    const { c, local } = clipAt(playhead);
                    const el = media.get(c.id).el;
                    let waiting = false;
                    for (const other of videos) if (other !== el && !other.paused) other.pause();
                    if (c.type === "video") {
                        el.playbackRate = c.speed;
                        const want = c.start + local * c.speed;
                        if (!el.seeking && Math.abs(el.currentTime - want) > 0.4 && want < el.duration - 0.1) el.currentTime = want;
                        if (el.paused && !el.ended) el.play().catch(() => {});
                        waiting = el.seeking;
                    }
                    if (!waiting) playhead = Math.min(length, playhead + tick);
                    draw();
                    if (record) showProgress("Making your video...", playhead / length * 100);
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
        if (playing === control) { playing = null; $("vxPlay").innerHTML = icon("play"); }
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

function picker(mark, label, accept, fn, extra = {}) {
    button(label, () => {
        stopPreview();
        const input = Object.assign(document.createElement("input"), { type: "file", accept, ...extra });
        input.onchange = async () => {
            if (!input.files.length) return;
            $("vxMsg").textContent = "Loading...";
            try {
                await fn([...input.files]);
                commit();
            } catch (error) {
                alert("Could not add that file. " + error.message);
            }
            $("vxMsg").textContent = "";
            refresh();
        };
        input.click();
    }, false, mark);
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
    if (l.kind === "text") {
        const box = el("textarea", { rows: 2, value: l.text });
        box.oninput = () => { l.text = box.value; draw(); };
        box.onchange = commit;
        chips(FONTS, l.font, (v) => { l.font = v; });
        for (const key of ["color", "bgColor"]) {
            const row = el("label", { textContent: key === "color" ? "Text colour " : "Background colour " });
            const input = el("input", { type: "color", value: l[key] }, row);
            input.oninput = () => { l[key] = input.value; draw(); };
            input.onchange = commit;
        }
        toggle("Bold", l, "bold"); toggle("Outline", l, "outline"); toggle("Shadow", l, "shadow"); toggle("Background", l, "bg");
    }
    note("Animation (drag the item on the video to move it)");
    chips(l.kind === "text" ? ["None", "Fade", "Pop", "Rise", "Typing"] : ["None", "Fade", "Pop", "Rise"], l.anim, (v) => { l.anim = v; });
    slider("Size", l, "size", 0.03, 0.4, 0.005);
    slider("Rotate", l, "rot", -180, 180, 1);
    slider("See-through", l, "opacity", 0.1, 1);
    slider("Shows at", l, "from", 0, total(), 0.1);
    slider("Hides at", l, "to", 0, total(), 0.1);
    button("Duplicate", () => change(() => {
        const twin = { ...l, id: uid(), y: Math.min(0.9, l.y + 0.08) };
        if (l.kind === "image") media.set(twin.id, media.get(l.id));
        P.layers.push(twin);
        selLayer = twin.id;
    }));
    button("Delete", () => change(() => { P.layers = P.layers.filter((x) => x !== l); selLayer = null; }), false, "trash");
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
        const i = P.clips.indexOf(c);
        const move = (by) => change(() => { P.clips.splice(i, 1); P.clips.splice(clamp(i + by, 0, P.clips.length), 0, c); });
        picker("plus", "Add media", "image/*,video/*", addClips, { multiple: true });
        picker("video", "Record", "video/*", addClips, { capture: "environment" });
        picker("camera", "Selfie", "video/*", addClips, { capture: "user" });
        button("Split here", async () => {
            const at = clipAt(playhead);
            const cut = at.c.start + at.local * at.c.speed;
            if (cut - at.c.start < 0.2 || at.c.end - cut < 0.2) return alert("Move the time bar to the middle of a clip first.");
            stopPreview();
            const second = { ...at.c, id: uid(), start: cut, trans: "None" };
            await load(second, second.type);
            change(() => { at.c.end = cut; P.clips.splice(at.i + 1, 0, second); });
        }, false, "scissors");
        button("Duplicate", async () => {
            const twin = { ...c, id: uid() };
            await load(twin, twin.type);
            change(() => P.clips.splice(i + 1, 0, twin));
        });
        button("Move", () => move(-1), false, "left");
        button("Move", () => move(1)).insertAdjacentHTML("beforeend", " " + icon("right", 16));
        button("Rotate", () => change(() => { c.rotate = (c.rotate + 90) % 360; }), false, "rotate");
        button("Delete", () => {
            if (P.clips.length === 1) return alert("A video needs at least one clip.");
            change(() => { P.clips.splice(i, 1); selClip = null; playhead = 0; });
        }, false, "trash");
        if (c.type === "video") {
            slider("Start", c, "start", 0, c.dur, 0.1, () => { c.start = Math.min(c.start, c.end - 0.2); seekClip(c, false); });
            slider("End", c, "end", 0, c.dur, 0.1, () => { c.end = Math.max(c.end, c.start + 0.2); seekClip(c, true); });
            slider("Speed", c, "speed", 0.25, 3, 0.25);
            slider("Clip sound", c, "volume", 0, 1);
        } else slider("Seconds", c, "end", 1, 30, 0.5);
        slider("Zoom", c, "zoom", 0.5, 3);
        slider("Left / right", c, "x", -0.5, 0.5, 0.01);
        slider("Up / down", c, "y", -0.5, 0.5, 0.01);
    },
    Sound() {
        picker("music", P.song ? "Change music" : "Add music from phone", "audio/*,video/*", async ([file]) => {
            unlockAudio();
            await decode(file);
            P.song = { file, name: file.name, offset: 0, at: 0, volume: 1, fadeIn: false, fadeOut: true };
            const only = P.clips[0];
            if (P.clips.length === 1 && only.type === "photo" && only.end === 5) only.end = 15;
        });
        if (!P.song) return note("Pick a song saved on your phone. Use music you have the right to post.");
        note(P.song.name || "Music");
        slider("Start song from (s)", P.song, "offset", 0, buffers.get(P.song.file)?.duration || 180, 0.5);
        slider("Comes in at (s)", P.song, "at", 0, total(), 0.1);
        slider("Music volume", P.song, "volume", 0, 1);
        toggle("Fade in", P.song, "fadeIn");
        toggle("Fade out", P.song, "fadeOut");
        button("Remove music", () => change(() => { P.song = null; }));
        note("The video's own sound volume is under Clip.");
    },
    Text() {
        button("Add text", () => change(() => addLayer({ y: 0.3 })), false, "plus");
        layerList("text");
    },
    Captions() {
        button("Caption at this time", () => change(() => addLayer({
            text: "Caption", y: 0.82, size: 0.055, bg: true, bgColor: "#000000", outline: false,
            from: playhead, to: Math.min(total(), playhead + 3)
        })), false, "plus");
        note("Type captions yourself. Automatic captions are not included.");
        layerList("text");
    },
    Stickers() {
        EMOJIS.forEach((e) => button(e, () => change(() => addLayer({ text: e, y: 0.68, size: 0.18, outline: false, anim: "Pop" }))));
        layerList("text");
    },
    Overlay() {
        picker("plus", "Add photo on top", "image/*", async ([file]) => {
            const id = uid();
            await load({ id, file }, "photo");
            addLayer({ id, kind: "image", file, text: "", x: 0.75, y: 0.15, size: 0.1 });
        });
        layerList("image");
    },
    Effects() {
        const c = current();
        chips(EFFECTS, c.fx, (v) => { c.fx = v; });
        note("Applies to the selected clip. Split a clip to use an effect on one part.");
    },
    Filters() {
        const c = current();
        chips(Object.keys(FILTERS), c.filter, (v) => { c.filter = v; });
        slider("Strength", c, "strength", 0, 1);
        slider("Brightness", c, "bright", 0.5, 1.5);
        slider("Contrast", c, "contrast", 0.5, 1.5);
        slider("Saturation", c, "sat", 0, 2);
        slider("Warmth", c, "warm", -1, 1);
        if (!("filter" in pen)) note("This browser cannot show filters. Use Chrome on Android or a computer.");
    },
    Transitions() {
        const c = current();
        if (P.clips.indexOf(c) === 0) return note("Add or split a clip, then tap the second clip to choose how it comes in.");
        chips(TRANSITIONS, c.trans, (v) => { c.trans = v; });
        slider("Seconds", c, "transTime", 0.2, 1.5, 0.1);
    },
    Voice() {
        button(micRecorder ? "Stop recording" : "Record from this time", record, Boolean(micRecorder), micRecorder ? "stop" : "mic");
        P.voices.forEach((v, i) => {
            note(`Voiceover ${i + 1}`);
            slider("Starts at", v, "at", 0, total(), 0.1);
            slider("Volume", v, "volume", 0, 1);
            button("Delete voiceover", () => change(() => P.voices.splice(i, 1)), false, "trash");
        });
    },
    Format() {
        note("Screen shape");
        chips(Object.keys(RATIOS), P.ratio, (v) => { P.ratio = v; });
        note("Selected clip");
        chips(["Fit", "Fill"], current().fit, (v) => { current().fit = v; });
        note("Quality");
        chips(["480p", "720p"], `${P.quality}p`, (v) => { P.quality = parseInt(v); });
    },
    Export() {
        button("Save video to phone", async () => {
            try {
                save(await makeVideo());
            } catch (error) {
                if (error.name !== "AbortError") alert(error.message);
            }
            hideProgress();
        }, false, "download");
        button("Save this frame as cover", () => canvas.toBlob((b) => save(new File([b], "cover.png", { type: "image/png" }))), false, "image");
        note("Exporting takes as long as the video. Keep this screen open. The pause button stops it.");
    }
};

function seekClip(c, atEnd) {
    let from = 0;
    for (const other of P.clips) { if (other === c) break; from += clipLength(other); }
    seek(from + (atEnd ? Math.max(0, clipLength(c) - 0.05) : 0));
}

function save(file) {
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement("a"), { href: url, download: "vitalstar-" + file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function record() {
    if (micRecorder) { micRecorder.stop(); stopPreview(); return; }
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [], at = playhead >= total() - 0.1 ? 0 : playhead;
        micRecorder = new MediaRecorder(stream);
        micRecorder.ondataavailable = (e) => chunks.push(e.data);
        micRecorder.onstop = () => {
            stream.getTracks().forEach((t) => t.stop());
            const file = new Blob(chunks, { type: micRecorder.mimeType });
            micRecorder = null;
            change(() => P.voices.push({ file, at, volume: 1 }));
        };
        playhead = at;
        micRecorder.start();
        panel();
        await play();
        if (micRecorder?.state === "recording") micRecorder.stop();
    } catch (error) {
        if (error.name === "AbortError") return;
        micRecorder = null;
        alert("Microphone not available: " + error.message);
    }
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

[["scissors", "Clip"], ["music", "Sound"], ["text", "Text"], ["smile", "Stickers"], ["spark", "Effects"], ["filter", "Filters"],
 ["swap", "Transitions"], ["caption", "Captions"], ["mic", "Voice"], ["image", "Overlay"], ["frame", "Format"], ["download", "Export"]].forEach(([mark, name]) => {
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
};
$("vxDone").onclick = async () => {
    closeEditor();
    if (!isStill() || !hasEdits()) return;
    const file = await makePhoto();
    $("imagePreview").src = URL.createObjectURL(file);
};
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
    if (hit.kind === "image") openTool("Overlay");
    else if (!["Text", "Captions", "Stickers"].includes(tool)) openTool("Text");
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

// ---------- Drafts (kept on this phone) ----------
function store(mode, fn) {
    return new Promise((resolve, reject) => {
        const open = indexedDB.open("vitalstar-editor", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("drafts");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
            const tx = open.result.transaction("drafts", mode);
            const request = fn(tx.objectStore("drafts"));
            tx.oncomplete = () => { open.result.close(); resolve(request.result); };
            tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
        };
    });
}

$("vxSave").onclick = async () => {
    try {
        await store("readwrite", (s) => s.put({ project: copy(P), text: $("postText")?.value || "" }, "one"));
        $("vxDraft").hidden = false;
        alert("Draft saved on this phone. It replaces any older draft.");
    } catch (error) {
        alert("Could not save the draft: " + (error?.message || "not enough space"));
    }
};

$("vxDraft").onclick = async () => {
    try {
        const draft = await store("readonly", (s) => s.get("one"));
        if (!draft) return;
        restoring = draft.project;
        if ($("postText")) $("postText").value = draft.text;
        const first = draft.project.clips[0];
        const input = first.type === "video" ? videoInput : imageInput;
        const data = new DataTransfer();
        data.items.add(new File([first.file], first.file.name || "draft", { type: first.file.type }));
        input.files = data.files;
        input.dispatchEvent(new Event("change"));
    } catch (error) {
        alert("Could not open the draft: " + error.message);
    }
};
store("readonly", (s) => s.get("one")).then((d) => { $("vxDraft").hidden = !d; }).catch(() => {});

// ---------- Picking a file on the page ----------
function reset() {
    stopPreview();
    P = null;
    media.clear();
    history = []; step = 0; playhead = 0;
    selClip = selLayer = lastId = prevId = null;
    $("vxOpen").hidden = true;
}

function picked(input, limit, name) {
    const file = input.files[0];
    const draft = restoring;
    restoring = null;
    reset();
    if (!file) return;
    if (!draft && file.size > limit * 1024 * 1024) {
        alert(`That ${name} is too big. The maximum is ${limit} MB.`);
        input.value = "";
        // Let create-post.js finish first, then clear its preview
        setTimeout(() => ["imagePreview", "videoPreview"].forEach((id) => {
            $(id).removeAttribute("src");
            $(id).style.display = "none";
        }));
        return;
    }
    loading = (async () => {
        P = { ratio: file.type.startsWith("image") ? "Original" : "9:16", quality: navigator.deviceMemory <= 4 ? 480 : 720, clips: [], layers: [], voices: [], song: null };
        if (draft) {
            P = copy(draft);
            await loadAll();
            unlockAudio();
            if (P.song) await decode(P.song.file);
            pristine = null;
        } else {
            await addClips([file]);
            if (!P.clips.length) { P = null; return; }
            // A long video is trimmed to the limit, so it must be re-made
            pristine = P.clips[0].dur > MAX_SECONDS + 0.5 && P.clips[0].type === "video" ? null : signature();
        }
        selClip = null;
        commit();
        $("vxOpen").hidden = false;
    })().catch((error) => { P = null; alert("Editor: " + error.message); });
    loading.then(openEditor);
}

imageInput.addEventListener("change", () => picked(imageInput, 4, "image"));
videoInput.addEventListener("change", () => picked(videoInput, 20, "video"));

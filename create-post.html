<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create Post - VitalStar</title>

    <!-- theme.js first: applies the theme saved from Edit Profile before paint -->
    <script src="theme.js"></script>
    <style>
/* Colors follow data-theme, which theme.js sets (Edit Profile -> Theme) */
:root{--bg:#0a0b24;--text:#fff;--muted:#dfe3ff;--glass:rgba(255,255,255,.12);--edge:rgba(255,255,255,.3);--field:#1c1e45;--field-border:#444a86;--head:transparent;--post-bg:#fff;--post-text:#14183a;--b1:rgba(25,200,255,.85);--b2:rgba(255,62,201,.75);--b3:rgba(106,60,255,.8);color-scheme:dark}
:root[data-theme="light"]{--bg:#f4f6ff;--text:#14183a;--muted:#4a5178;--glass:rgba(255,255,255,.7);--edge:rgba(90,100,200,.28);--field:#fff;--field-border:#cdd5f3;--post-bg:#14183a;--post-text:#fff;--b1:rgba(25,200,255,.3);--b2:rgba(255,62,201,.24);--b3:rgba(106,60,255,.22);color-scheme:light}
.vs-theming,.vs-theming *{transition:background-color .3s,color .3s,border-color .3s!important}
*{margin:0;padding:0;box-sizing:border-box;font-family:system-ui,-apple-system,Roboto,Arial,sans-serif}
body{min-height:100vh;color:var(--text);background:radial-gradient(circle at 10% 12%,var(--b1),transparent 40%),radial-gradient(circle at 95% 45%,var(--b2),transparent 45%),radial-gradient(circle at 20% 92%,var(--b3),transparent 45%),var(--bg);background-attachment:fixed;padding-bottom:calc(100px + env(safe-area-inset-bottom))}

.header{position:relative;display:flex;align-items:center;gap:10px;max-width:520px;margin:auto;padding:14px}
.header a{color:var(--text);text-decoration:none;font-size:32px;line-height:1;padding:0 6px}
.header h2{flex:1;font-size:21px}
.post-btn{min-width:92px;min-height:40px;padding:8px 22px;border:0;border-radius:30px;background:var(--post-bg);color:var(--post-text);font-size:15px;font-weight:800;cursor:pointer}
.post-btn:disabled{opacity:.75}
.spinner{display:inline-block;width:14px;height:14px;margin-right:6px;vertical-align:-2px;border:2px solid rgba(128,128,128,.4);border-top-color:currentColor;border-radius:50%;animation:spin .7s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.progress-line{position:absolute;left:14px;right:14px;bottom:2px;height:3px;overflow:hidden;opacity:0}
.progress-line::after{content:"";position:absolute;left:-40%;width:40%;height:100%;background:#19c8ff;animation:slide 1s ease-in-out infinite}
body.posting .progress-line{opacity:1}
@keyframes slide{to{left:100%}}

.container{max-width:520px;margin:auto;padding:0 14px}
.post-card{padding:16px;border-radius:24px;background:var(--glass);border:1px solid var(--edge)}
.who{display:flex;align-items:center;gap:10px;font-weight:800}
.who span{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(135deg,#19c8ff,#a23bff)}
.stage{margin-top:14px;min-height:200px;display:flex;align-items:center;justify-content:center;border:2px dashed var(--edge);border-radius:18px;overflow:hidden}
.ph{padding:20px;text-align:center;font-weight:700}
.ph small{display:block;margin-top:6px;color:var(--muted);font-weight:500}
.preview{width:100%!important;height:auto!important;max-height:320px;object-fit:contain!important;margin:0!important;border-radius:16px!important}
.stage:has(.preview[style*="block"]) .ph{display:none}

.upload-buttons{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}
.tile{height:108px;padding:14px;border-radius:22px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;font-size:15px;font-weight:800;cursor:pointer}
.tile b{font-size:32px}
.tile:active{transform:scale(.96)}
.t1{background:linear-gradient(135deg,#0aa7d8,#2456d6)}
.t2{background:linear-gradient(135deg,#ff3ec9,#a11fb0)}
.t3{background:linear-gradient(135deg,#22c55e,#0f7a55)}
.t4{background:linear-gradient(135deg,#ff9d1e,#e8541a)}

/* ---------- BOTTOM NAV (same as Home) ---------- */
.bottom-nav{
    --vs-nav-bg:rgba(7,16,46,.93);--vs-card-border:rgba(70,130,255,.55);
    --vs-dim:#8396c4;--vs-text:#fff;--vs-cyan:#19c8ff;--vs-ring:#050b1f;
    position:fixed;left:0;right:0;bottom:0;z-index:1000;
    width:100%;height:calc(72px + env(safe-area-inset-bottom));
    padding:5px 8px env(safe-area-inset-bottom);
    display:flex;align-items:center;justify-content:space-around;
    background:var(--vs-nav-bg);
    backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
    border-top:1px solid var(--vs-card-border);
}
:root[data-theme="light"] .bottom-nav{
    --vs-nav-bg:rgba(255,255,255,.97);--vs-card-border:#cdd5f3;
    --vs-dim:#6b7298;--vs-text:#14183a;--vs-cyan:#1565d8;--vs-ring:#fff;
}
.bottom-nav a{flex:1;min-width:0;padding:5px 2px;text-align:center;text-decoration:none;color:var(--vs-dim);transition:.2s}
.bottom-nav a:hover{color:var(--vs-text)}
.bottom-nav small{display:block;margin-top:3px;font-size:11px;font-weight:700}
.bottom-nav .ic{display:block;width:31px;height:31px;margin:0 auto;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.plus{position:relative;width:24px;height:24px;display:block;transform:scale(.85)}
.plus::before,.plus::after{content:"";position:absolute;left:50%;top:50%;background:#fff;border-radius:3px;transform:translate(-50%,-50%)}
.plus::before{width:24px;height:3.5px}
.plus::after{width:3.5px;height:24px}
.bottom-nav a.create-btn{
    flex:0 0 56px;width:56px;height:56px;margin-top:-34px;padding:0;
    display:flex;align-items:center;justify-content:center;
    border-radius:50%;border:4px solid var(--vs-ring);
    background:linear-gradient(135deg,#1a5dff,#7a3cff);
}

</style>
</head>
<body>

<header class="header">
    <a href="home.html" aria-label="Back to Home">‹</a>
    <h2>New post</h2>
    <button id="postButton" class="post-btn" onclick="createPost()">Post</button>
    <div class="progress-line"></div>
</header>

<main class="container">

    <div class="post-card">
        <div class="who"><span id="userInitial">V</span><b id="userName">VitalStar User</b></div>
        <div class="stage">
            <div class="ph">🖼️ Your photo or video shows here<small>Photo up to 4 MB · Video up to 20 MB</small></div>
            <img id="imagePreview" class="preview" style="display:none;" alt="Selected photo">
            <video id="videoPreview" class="preview" controls playsinline style="display:none;"></video>
        </div>
    </div>

    <div class="upload-buttons">
        <label for="postImage" class="tile t1"><b>📷</b>Photo</label>
        <label for="postVideo" class="tile t2"><b>🎥</b>Video</label>
        <label for="postImage" class="tile t3" data-go="edSong"><b>🎵</b>Photo + Song</label>
        <label for="postVideo" class="tile t4" data-go="edVideoTools"><b>✂️</b>Video editor</label>
    </div>
    <input type="file" id="postImage" accept="image/*" hidden>
    <input type="file" id="postVideo" accept="video/*" hidden>

</main>

<!-- Bottom Navigation -->
<nav class="bottom-nav" aria-label="Main">

    <a href="home.html">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg>
        <small>Home</small>
    </a>

    <a href="users.html">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>
        <small>Explore</small>
    </a>

    <!-- Create Post (+) -->
    <a href="create-post.html" class="create-btn" aria-label="Create Post"><span class="plus" aria-hidden="true"></span></a>

    <!-- Coins (same route as before: wallet.html) -->
    <a href="wallet.html" class="coin-link">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 7V5.5A1.5 1.5 0 0 0 15.200 4L5 5.800A2.500 2.500 0 0 0 3 8.200"/><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M21 11h-4.500a2.500 2.500 0 0 0 0 5H21"/><path d="M16.8 13.500h.01"/></svg>
        <small>Wallet</small>
    </a>

    <a href="profile.html">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/></svg>
        <small>Profile</small>
    </a>

</nav>

<!-- "Photo + Song" and "Video editor" jump to their tools -->
<script>
(function(){
    var target = "";

    document.querySelectorAll(".tile").forEach(function(tile){
        tile.addEventListener("click", function(){ target = tile.dataset.go || ""; });
    });

    ["postImage", "postVideo"].forEach(function(id){
        document.getElementById(id).addEventListener("change", function(){
            setTimeout(function(){
                var tool = document.getElementById(target);
                if (tool) tool.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 200);
        });
    });
})();
</script>

<!-- Just before </body> -->
<script type="module" src="create-post.js"></script>
<script type="module" src="auth-guard.js"></script>
<script type="module" src="presence.js"></script>
<script type="module" src="activity.js"></script>
<script type="module" src="gift-popup.js"></script>
<script type="module" src="call.js"></script>

</body>
</html>

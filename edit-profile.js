<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Edit Profile - VitalStar</title>

<!-- theme.js: normal script, loaded first so the saved theme applies before paint -->
<script src="theme.js"></script>

<style>
:root{--page:#0c0e1a;--card:#151829;--line:#262a42;--field:#1e2238;--accent:#6c63ff;--text:#f2f3fa;--muted:#9aa0b8;
    --danger:#ff6b81;--ok:#4ddc9a;--overlay:rgba(2,3,12,.72);--glow:rgba(108,99,255,.25);color-scheme:dark}
:root[data-theme="light"]{--page:#f5f6fa;--card:#fff;--line:#e3e6ef;--field:#eef0f6;--accent:#4f46e5;--text:#14183a;--muted:#667085;
    --danger:#d6304f;--ok:#12a066;--overlay:rgba(20,28,60,.45);--glow:rgba(79,70,229,.18);color-scheme:light}
.vs-theming,.vs-theming *{transition:background-color .3s,color .3s,border-color .3s!important}
*{margin:0;padding:0;box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
[hidden]{display:none!important}
body{min-height:100dvh;background:var(--page);color:var(--text);padding-bottom:calc(90px + env(safe-area-inset-bottom))}
button,label,summary{-webkit-tap-highlight-color:transparent}
button{cursor:pointer}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.container{max-width:560px;margin:0 auto;padding:0 16px}

.top-bar{display:flex;align-items:center;gap:8px;height:58px}
.top-bar a{width:40px;height:40px;display:grid;place-items:center;margin-left:-10px;color:var(--text);text-decoration:none;font-size:32px}
h1{font-size:21px}
.load-status{display:flex;justify-content:center;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;color:var(--muted)}
.spinner{display:inline-block;width:16px;height:16px;border:2px solid var(--glow);border-top-color:var(--accent);border-radius:50%;animation:spin .7s linear infinite;flex:none}
.spinner.on-btn{border-color:rgba(255,255,255,.4);border-top-color:#fff}
@keyframes spin{to{transform:rotate(360deg)}}

.settings-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:5px;margin-bottom:16px;background:var(--card);border:1px solid var(--line);border-radius:18px}
.settings-tabs button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:11px 2px;border:0;border-radius:13px;background:none;color:var(--muted);font-size:12.5px;font-weight:600}
.settings-tabs button[aria-selected="true"]{background:var(--accent);color:#fff}

.profile-section{position:relative;margin-bottom:64px}
.img-wrap{position:relative}
#coverPreview{display:block;width:100%;height:155px;object-fit:cover;border-radius:18px;background:var(--field)}
.avatar-wrap{position:absolute;left:14px;bottom:-48px}
#profilePreview{display:block;width:100px;height:100px;object-fit:cover;border-radius:50%;border:4px solid var(--page);background:var(--field)}
.profile-section input[type="file"]{display:none}
.pick-btn{position:absolute;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--card);border:1px solid var(--line);box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer}
.pick-btn svg{width:24px;height:24px}
.cover-pick{right:10px;bottom:10px}
.avatar-pick{right:-6px;bottom:0}
.mini-loader{position:absolute;right:62px;bottom:12px;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:rgba(8,10,30,.82);color:#fff;font-size:12px}
.avatar-wrap .mini-loader{right:auto;left:36px;bottom:36px;padding:6px}

#editProfileForm{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;align-content:start}
#editProfileForm>*{grid-column:1/-1}
#editProfileForm>.half{grid-column:span 1}
.form-group{margin-bottom:16px}
.form-group>label{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:13.5px;font-weight:600}
.form-group input,.form-group textarea,.form-group select,.dob-button,.acc-box input{width:100%;height:50px;padding:0 14px;border:1px solid var(--line);border-radius:13px;background-color:var(--card);color:var(--text);font-size:16px}
.form-group textarea{height:auto;min-height:96px;padding:13px 14px;resize:vertical}
.form-group input:disabled{opacity:.6}
input::placeholder,textarea::placeholder,.placeholder{color:var(--muted)}
.dob-button{display:flex;align-items:center;justify-content:space-between;gap:8px;white-space:nowrap;text-align:left}
.dob-button svg{width:24px;height:24px;flex:none}
.hint{margin-top:6px;font-size:12.5px;line-height:1.45;color:var(--muted)}
.hint.locked{color:var(--danger)}
.hint.free{color:var(--ok)}

.more-group{margin-bottom:10px;padding:0 14px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.more-group summary{display:flex;align-items:center;gap:12px;padding:16px 0;font-weight:700;list-style:none;cursor:pointer}
.more-group summary::-webkit-details-marker{display:none}
.more-group .form-group input,.more-group select{background-color:var(--field)}

.switch-row{display:flex;align-items:center;gap:13px;padding:15px;background:var(--card);border:1px solid var(--line);border-bottom-width:0;cursor:pointer}
.switch-row>span{flex:1}
.switch-row b{display:block;font-size:15px}
.switch-row small{display:block;margin-top:3px;font-size:12.5px;line-height:1.4;color:var(--muted)}
.lock-card{margin-bottom:22px;border:1.5px solid var(--accent);border-radius:16px}
.group-title{margin:0 0 8px 4px;font-size:14px;color:var(--muted)}
.group-title+.switch-row{border-radius:16px 16px 0 0}
.switch-row:has(#birthdayPrivacy){border-bottom-width:1px;border-radius:0 0 16px 16px}
.switch-row input{appearance:none;-webkit-appearance:none;flex:none;position:relative;width:46px;height:28px;border-radius:999px;background:#8a90a8;cursor:pointer;transition:background .2s}
.switch-row input::before{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}
.switch-row input:checked{background:var(--accent)}
.switch-row input:checked::before{transform:translateX(18px)}
.switch-row:has(input:disabled){cursor:not-allowed}
.switch-row input:disabled,.switch-row:has(input:disabled)>span{opacity:.45}
.state::after{content:"Everyone"}
.switch-row:has(input:checked) .state::after{content:"Friends only"}

.acc-btn{display:flex;align-items:center;gap:14px;width:100%;margin-bottom:10px;padding:13px 16px 13px 13px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--text);font-size:16px;font-weight:700;text-align:left}
.acc-btn .ic{display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:var(--field);color:var(--accent)}
.acc-btn::after{content:"";margin-left:auto;width:9px;height:9px;border:solid var(--muted);border-width:2px 2px 0 0;transform:rotate(45deg)}
.acc-btn[aria-expanded="true"]{border-color:var(--accent)}
.acc-btn[aria-expanded="true"]::after{transform:rotate(135deg)}
.acc-box{display:grid;gap:10px;margin-bottom:16px}
.acc-box input{padding-left:46px;background-repeat:no-repeat;background-position:13px center;background-size:22px}
.acc-go,button[type="submit"]{display:flex;align-items:center;justify-content:center;gap:9px;height:50px;border:0;border-radius:999px;background:var(--accent);color:#fff;font-size:16px;font-weight:700}
button[type="submit"]{position:fixed;z-index:900;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:calc(100% - 32px);max-width:528px}
button:disabled{cursor:not-allowed}
.acc-go:disabled{opacity:.6}
button[type="submit"]:disabled{background:var(--field);color:var(--muted)}
button[type="submit"].submitting{background:var(--accent);color:#fff}
button[type="submit"].submitting::before{display:none}

.cal-overlay,.vs-theme-overlay{position:fixed;inset:0;z-index:3000;display:flex;align-items:flex-end;justify-content:center;background:var(--overlay)}
.vs-theme-overlay{z-index:5000;align-items:center;padding:20px}
.cal-sheet,.vs-theme-modal{width:100%;max-width:420px;padding:18px;background:var(--card);border:1px solid var(--line);border-radius:22px 22px 0 0}
.vs-theme-modal{max-width:360px;border-radius:20px}
.cal-title{margin-bottom:12px;text-align:center;font-weight:700}
.cal-head{display:grid;grid-template-columns:42px 1fr 1fr 42px;gap:8px;margin-bottom:12px}
.cal-head select,.cal-nav{height:42px;border:1px solid var(--line);border-radius:11px;background:var(--field);color:var(--text);font-size:15px;font-weight:700}
.cal-nav{font-size:22px}
.cal-week,.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.cal-week span{padding:4px 0;font-size:12px;color:var(--muted)}
.cal-grid button{aspect-ratio:1;border:0;border-radius:50%;background:none;color:var(--text);font-size:15px}
.cal-grid button.today{box-shadow:inset 0 0 0 1.5px var(--accent)}
.cal-grid button.selected{background:var(--accent);color:#fff}
.cal-grid button:disabled,.cal-nav:disabled{opacity:.3}
.cal-grid .blank{pointer-events:none}
.cal-foot{display:flex;justify-content:space-between;margin-top:14px}
.cal-foot button{padding:8px 10px;border:0;background:none;color:var(--accent);font-size:15px;font-weight:700}
.vs-theme-head{display:flex;justify-content:space-between;align-items:center}
.vs-theme-head h2{font-size:19px}
.vs-theme-x{padding:4px 8px;border:0;background:none;color:var(--muted);font-size:18px}
.vs-theme-sub{margin:6px 0 16px;font-size:13px;color:var(--muted)}
.vs-theme-options{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.vs-theme-opt{padding:10px;border:2px solid var(--line);border-radius:14px;background:var(--field);color:var(--text);font-size:14px}
.vs-theme-opt.is-active{border-color:var(--accent)}
.vs-theme-prev{height:60px;margin-bottom:8px;border:1px solid var(--line);border-radius:9px}
.vs-theme-prev.dark{background:#0c0e1a}
.vs-theme-prev.light{background:#fff}
@media(min-width:521px){.cal-overlay{align-items:center}.cal-sheet{border-radius:22px}}
@media(prefers-reduced-motion:reduce){.spinner{animation-duration:1.6s}.switch-row input,.switch-row input::before{transition:none}}

/* ===== ICONS (one shared rule, one line per icon) ===== */
.settings-tabs button::before,.form-group>label::before,.more-group summary::before,.switch-row::before,.acc-btn .ic::before,.acc-go::before,button[type="submit"]::before{
    content:"";flex:none;width:22px;height:22px;background:currentColor;-webkit-mask:var(--i) center/contain no-repeat;mask:var(--i) center/contain no-repeat}
.settings-tabs button::before,.acc-btn .ic::before{width:30px;height:30px}
.form-group>label::before,.more-group summary::before,.switch-row::before{color:var(--accent)}
.more-group summary::before,.switch-row::before{width:28px;height:28px}
[data-tab="profile"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2012a4%204%200%201%200%200-8%204%204%200%200%200%200%208zM4%2021c0-4%203.6-6%208-6s8%202%208%206%27/%3E%3C/svg%3E")}
[data-tab="privacy"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203l7%203v5c0%205-3%208-7%2010-4-2-7-5-7-10V6zM9%2012l2%202%204-4%27/%3E%3C/svg%3E")}
[data-tab="account"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%207h9M17%207h3M4%2017h3M11%2017h9M15%205v4M9%2015v4%27/%3E%3C/svg%3E")}
[for="fullName"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2012a4%204%200%201%200%200-8%204%204%200%200%200%200%208zM4%2021c0-4%203.6-6%208-6s8%202%208%206%27/%3E%3C/svg%3E")}
[for="bio"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M5%204h14v16H5zM8%208h8M8%2012h8M8%2016h4%27/%3E%3C/svg%3E")}
[for="gender"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M10%2019a5%205%200%201%200%200-10%205%205%200%200%200%200%2010zM14%2010l6-6M15%204h5v5%27/%3E%3C/svg%3E")}
[for="dobButton"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2021h16M5%2021v-8h14v8M5%2016c3%202%204-2%207%200s4-2%207%200M12%2013V8M12%205v.1%27/%3E%3C/svg%3E")}
[for="country"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203a9%209%200%201%200%200%2018%209%209%200%200%200%200-18zM3%2012h18M12%203c3%203%203%2015%200%2018M12%203c-3%203-3%2015%200%2018%27/%3E%3C/svg%3E")}
[for="city"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2021V8h7v13M11%2021V3h9v18M3%2021h18M14%207h3M14%2011h3M14%2015h3%27/%3E%3C/svg%3E")}
[for="hometown"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2011l8-7%208%207M6%2010v10h12V10%27/%3E%3C/svg%3E")}
[for="languages"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%205h16v11H10l-6%204zM8%209h8M8%2012h5%27/%3E%3C/svg%3E")}
[for="relationship"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2020s-8-5-8-11a4%204%200%200%201%208-2%204%204%200%200%201%208%202c0%206-8%2011-8%2011z%27/%3E%3C/svg%3E")}
[for="interests"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203l3%206%206%201-4%204%201%207-6-3-6%203%201-7-4-4%206-1z%27/%3E%3C/svg%3E")}
[for="favMusic"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M9%2018V5l11-2v13M6%2021a3%203%200%201%200%200-6%203%203%200%200%200%200%206zM17%2019a3%203%200%201%200%200-6%203%203%200%200%200%200%206z%27/%3E%3C/svg%3E")}
[for="favMovies"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%209h16v11H4zM4%209l1-4%2015%201-1%203M9%205l2%204M14%206l2%203%27/%3E%3C/svg%3E")}
[for="favSports"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M7%204h10v5a5%205%200%200%201-10%200zM7%206H4c0%204%202%205%204%205M17%206h3c0%204-2%205-4%205M12%2014v4M8%2021h8%27/%3E%3C/svg%3E")}
[for="favGames"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M7%208h10a5%205%200%200%201%204%209c-2%202-4-2-5-2H8c-1%200-3%204-5%202a5%205%200%200%201%204-9zM8%2010v4M6%2012h4M16%2012v.1%27/%3E%3C/svg%3E")}
[for="website"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M10%2014a4%204%200%200%200%206%200l3-3a4%204%200%200%200-6-6l-1%201M14%2010a4%204%200%200%200-6%200l-3%203a4%204%200%200%200%206%206l1-1%27/%3E%3C/svg%3E")}
[for="instagram"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M7%203h10a4%204%200%200%201%204%204v10a4%204%200%200%201-4%204H7a4%204%200%200%201-4-4V7a4%204%200%200%201%204-4zM12%208a4%204%200%201%200%200%208%204%204%200%200%200%200-8zM17%207v.1%27/%3E%3C/svg%3E")}
[for="youtube"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%206h18v12H3zM10%209l5%203-5%203z%27/%3E%3C/svg%3E")}
[for="tiktok"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M14%203v12a4%204%200%201%201-4-4M14%203c0%203%203%205%206%205%27/%3E%3C/svg%3E")}
[for="twitter"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%204l16%2016M20%204L4%2020%27/%3E%3C/svg%3E")}
.more-group:nth-of-type(1) summary{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203a9%209%200%201%200%200%2018%209%209%200%200%200%200-18zM12%2011v6M12%207v.1%27/%3E%3C/svg%3E")}
.more-group:nth-of-type(2) summary{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2020s-8-5-8-11a4%204%200%200%201%208-2%204%204%200%200%201%208%202c0%206-8%2011-8%2011z%27/%3E%3C/svg%3E")}
.more-group:nth-of-type(3) summary{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M10%2014a4%204%200%200%200%206%200l3-3a4%204%200%200%200-6-6l-1%201M14%2010a4%204%200%200%200-6%200l-3%203a4%204%200%200%200%206%206l1-1%27/%3E%3C/svg%3E")}
.switch-row:has(#profilePrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M6%2011h12v10H6zM8%2011V7a4%204%200%200%201%208%200v4%27/%3E%3C/svg%3E")}
.switch-row:has(#interestsPrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%2020s-8-5-8-11a4%204%200%200%201%208-2%204%204%200%200%201%208%202c0%206-8%2011-8%2011z%27/%3E%3C/svg%3E")}
.switch-row:has(#contactPrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M10%2014a4%204%200%200%200%206%200l3-3a4%204%200%200%200-6-6l-1%201M14%2010a4%204%200%200%200-6%200l-3%203a4%204%200%200%200%206%206l1-1%27/%3E%3C/svg%3E")}
.switch-row:has(#birthdayPrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M4%2021h16M5%2021v-8h14v8M5%2016c3%202%204-2%207%200s4-2%207%200M12%2013V8M12%205v.1%27/%3E%3C/svg%3E")}
[data-box="emailBox"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%206h18v12H3zM3%207l9%207%209-7%27/%3E%3C/svg%3E")}
[data-box="passwordBox"]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M6%2011h12v10H6zM8%2011V7a4%204%200%200%201%208%200v4%27/%3E%3C/svg%3E")}
[data-open-theme]{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203a9%209%200%201%200%200%2018zM12%203a9%209%200%200%201%200%2018%27/%3E%3C/svg%3E")}
#changeEmailBtn{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%2011l18-8-8%2018-2-8z%27/%3E%3C/svg%3E")}
#changePasswordBtn{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M5%2012l5%205%209-10%27/%3E%3C/svg%3E")}
#saveProfileButton{--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M5%204h11l3%203v13H5zM8%204v5h7V4M8%2020v-6h8v6%27/%3E%3C/svg%3E")}
#email{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%238a90a8%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%206h18v12H3zM3%207l9%207%209-7%27/%3E%3C/svg%3E")}
#emailPassword{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%238a90a8%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M14%2010a5%205%200%201%200-4%204l1-1h2v-2h2v-2zM7%208v.1%27/%3E%3C/svg%3E")}
#oldPassword{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%238a90a8%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M6%2011h12v10H6zM8%2011V7a4%204%200%200%201%208%200v4%27/%3E%3C/svg%3E")}
#password{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%238a90a8%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M14%2010a5%205%200%201%200-4%204l1-1h2v-2h2v-2zM7%208v.1%27/%3E%3C/svg%3E")}
.switch-row:has(#photoPrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M12%203a9%209%200%201%200%200%2018%209%209%200%200%200%200-18zM12%2013a3.5%203.5%200%201%200%200-7%203.5%203.5%200%200%200%200%207zM6%2018c1-2%203-3%206-3s5%201%206%203%27/%3E%3C/svg%3E")}
.switch-row:has(#coverPrivacy){--i:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27black%27%20stroke-width%3D%271.8%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M3%205h18v14H3zM3%2016l5-5%204%204%203-3%206%206M15%209v.1%27/%3E%3C/svg%3E")}
</style>
</head>
<body>

<div class="container">

    <header class="top-bar"><a href="profile.html" aria-label="Back to profile">‹</a><h1>Edit Profile</h1></header>

    <!-- small loading line (hidden by edit-profile.js when ready) -->
    <div class="load-status" id="loadStatus">
        <span class="spinner"></span> Loading your profile…
    </div>

    <div class="settings-tabs" role="tablist">
        <button type="button" role="tab" data-tab="profile" aria-selected="true">Profile Settings</button>
        <button type="button" role="tab" data-tab="privacy" aria-selected="false">Privacy Settings</button>
        <button type="button" role="tab" data-tab="account" aria-selected="false">Account Settings</button>
    </div>

    <!-- ================= PROFILE IMAGES ================= -->
    <div class="profile-section" data-panel="profile">
        <div class="img-wrap cover">
            <img id="coverPreview" alt="Cover Photo"
                 src="data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='220'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%23246bff'/%3E%3Cstop offset='1' stop-color='%237b35ff'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='220' fill='url(%23g)'/%3E%3C/svg%3E">
            <div class="mini-loader" id="coverLoader" hidden><span class="spinner"></span> Uploading</div>
            <input type="file" id="coverImage" accept="image/*">
            <label for="coverImage" class="pick-btn cover-pick" aria-label="Change cover photo"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></label>
        </div>
        <div class="img-wrap avatar-wrap">
            <img id="profilePreview" src="default-avatar.png" alt="Profile Picture">
            <div class="mini-loader" id="profileLoader" hidden><span class="spinner"></span></div>
            <input type="file" id="profileImage" accept="image/*">
            <label for="profileImage" class="pick-btn avatar-pick" aria-label="Change profile picture"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></label>
        </div>
    </div>


    <!-- ================= PROFILE FORM ================= -->
    <form id="editProfileForm">

        <!-- Nick Name (editable once every 30 days) -->
        <div class="form-group" data-panel="profile">
            <label for="fullName">Nick Name</label>
            <input type="text" id="fullName" placeholder="Enter your nick name"
                   maxlength="20" autocomplete="nickname">
            <div class="hint" id="nameHint">You can change your nick name once every 30 days. Maximum 20 characters.</div>
        </div>

        <!-- Bio -->
        <div class="form-group" data-panel="profile">
            <label for="bio">Bio</label>
            <textarea id="bio" placeholder="Tell people about yourself"></textarea>
        </div>

        <!-- Gender -->
        <div class="form-group half" data-panel="profile">
            <label for="gender">Gender</label>
            <select id="gender">
                <option value="" disabled selected>Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
            </select>
        </div>

        <!-- Date of Birth (custom calendar; value stays YYYY-MM-DD in #dob) -->
        <div class="form-group half" data-panel="profile">
            <label for="dobButton">Date of Birth</label>
            <input type="hidden" id="dob">
            <button type="button" class="dob-button" id="dobButton" aria-haspopup="dialog">
                <span id="dobText" class="placeholder">Select date</span>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/></svg>
            </button>
        </div>

        <!-- Country -->
        <div class="form-group" data-panel="profile">
            <label for="country">Country</label>
            <input type="text" id="country" placeholder="Enter your country">
        </div>

        <details class="more-group" data-panel="profile">
            <summary>Basic info</summary>
            <div class="form-group">
                <label for="city">City</label>
                <input type="text" id="city" maxlength="150" placeholder="e.g. Lagos">
            </div>
            <div class="form-group">
                <label for="hometown">Hometown</label>
                <input type="text" id="hometown" maxlength="150" placeholder="e.g. Enugu">
            </div>
            <div class="form-group">
                <label for="languages">Languages</label>
                <input type="text" id="languages" maxlength="150" placeholder="e.g. English, Yoruba">
            </div>
            <div class="form-group">
                <label for="relationship">Relationship status</label>
                <select id="relationship"><option value="">Select relationship status</option><option>Single</option><option>In a relationship</option><option>Engaged</option><option>Married</option><option>Prefer not to say</option></select>
            </div>
        </details>

        <details class="more-group" data-panel="profile">
            <summary>Interests and favorites</summary>
            <div class="form-group">
                <label for="interests">Interests (separate with commas)</label>
                <input type="text" id="interests" maxlength="150" placeholder="e.g. Music, Football, Coding">
            </div>
            <div class="form-group">
                <label for="favMusic">Music</label>
                <input type="text" id="favMusic" maxlength="150" placeholder="e.g. Afrobeats, Gospel">
            </div>
            <div class="form-group">
                <label for="favMovies">Movies and shows</label>
                <input type="text" id="favMovies" maxlength="150" placeholder="e.g. your favorite film or series">
            </div>
            <div class="form-group">
                <label for="favSports">Sports and teams</label>
                <input type="text" id="favSports" maxlength="150" placeholder="e.g. Football, Arsenal">
            </div>
            <div class="form-group">
                <label for="favGames">Games</label>
                <input type="text" id="favGames" maxlength="150" placeholder="e.g. Chess, Mech Warrior">
            </div>
        </details>

        <details class="more-group" data-panel="profile">
            <summary>Contact and links</summary>
            <div class="form-group">
                <label for="website">Website</label>
                <input type="text" id="website" maxlength="150" placeholder="e.g. https://yoursite.com">
            </div>
            <div class="form-group">
                <label for="instagram">Instagram</label>
                <input type="text" id="instagram" maxlength="150" placeholder="Your Instagram username">
            </div>
            <div class="form-group">
                <label for="youtube">YouTube</label>
                <input type="text" id="youtube" maxlength="150" placeholder="Your YouTube channel name">
            </div>
            <div class="form-group">
                <label for="tiktok">TikTok</label>
                <input type="text" id="tiktok" maxlength="150" placeholder="Your TikTok username">
            </div>
            <div class="form-group">
                <label for="twitter">X (Twitter)</label>
                <input type="text" id="twitter" maxlength="150" placeholder="Your X username">
            </div>
        </details>

        <!-- Privacy switches: on = friends only, off = everyone -->
        <label class="panel switch-row lock-card" data-panel="privacy" hidden>
            <span><b>Lock Profile</b><small>Only friends can see your whole profile. Admins can still view it.</small></span>
            <input type="checkbox" role="switch" id="profilePrivacy">
        </label>
        <h2 class="group-title" data-panel="privacy" hidden>Who can see your details</h2>
        <label class="panel switch-row" data-panel="privacy" hidden>
            <span><b>Profile picture</b><small class="state"></small></span>
            <input type="checkbox" role="switch" id="photoPrivacy">
        </label>
        <label class="panel switch-row" data-panel="privacy" hidden>
            <span><b>Cover photo</b><small class="state"></small></span>
            <input type="checkbox" role="switch" id="coverPrivacy">
        </label>
        <label class="panel switch-row" data-panel="privacy" hidden>
            <span><b>Interests</b><small class="state"></small></span>
            <input type="checkbox" role="switch" id="interestsPrivacy">
        </label>
        <label class="panel switch-row" data-panel="privacy" hidden>
            <span><b>Contact and links</b><small class="state"></small></span>
            <input type="checkbox" role="switch" id="contactPrivacy">
        </label>
        <label class="panel switch-row" data-panel="privacy" hidden>
            <span><b>Birthday</b><small class="state"></small></span>
            <input type="checkbox" role="switch" id="birthdayPrivacy">
        </label>

        <!-- Account: three buttons -->
        <div data-panel="account" hidden>
            <button type="button" class="acc-btn" data-box="emailBox" aria-expanded="false"><span class="ic" aria-hidden="true"></span>Change Email Address</button>
            <div class="acc-box" id="emailBox" hidden>
                <p class="hint">Current: <b id="currentEmail"></b></p>
                <input type="email" id="email" placeholder="New email address" autocomplete="off">
                <input type="password" id="emailPassword" placeholder="Your password" autocomplete="current-password">
                <button type="button" class="acc-go" id="changeEmailBtn">Send verification link</button>
            </div>

            <button type="button" class="acc-btn" data-box="passwordBox" aria-expanded="false"><span class="ic" aria-hidden="true"></span>Change Password</button>
            <div class="acc-box" id="passwordBox" hidden>
                <input type="password" id="oldPassword" placeholder="Old password" autocomplete="current-password">
                <input type="password" id="password" placeholder="New password (6 or more characters)" autocomplete="new-password">
                <button type="button" class="acc-go" id="changePasswordBtn">Update password</button>
            </div>

            <button type="button" class="acc-btn" data-open-theme><span class="ic" aria-hidden="true"></span>Change Theme</button>
        </div>

        <button type="submit" id="saveProfileButton" disabled>
            <span id="saveButtonText">Save Changes</span>
        </button>

    </form>

</div>


<!-- ================= CALENDAR SHEET ================= -->
<div class="cal-overlay" id="calOverlay" hidden>
    <div class="cal-sheet" role="dialog" aria-modal="true" aria-label="Choose date of birth">

        <div class="cal-title">Date of Birth</div>

        <div class="cal-head">
            <button type="button" class="cal-nav" id="calPrev" aria-label="Previous month">‹</button>
            <select id="calMonth" aria-label="Month"></select>
            <select id="calYear" aria-label="Year"></select>
            <button type="button" class="cal-nav" id="calNext" aria-label="Next month">›</button>
        </div>

        <div class="cal-week">
            <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
        </div>
        <div class="cal-grid" id="calGrid"></div>

        <div class="cal-foot">
            <button type="button" id="calClear">Clear</button>
            <button type="button" id="calClose">Close</button>
        </div>

    </div>
</div>


<!-- ================= SCRIPTS ================= -->
<script>
/* Account buttons open their fields at once */
document.querySelectorAll('.acc-btn[data-box]').forEach(function(btn){
    btn.addEventListener('click',function(){
        var box=document.getElementById(btn.dataset.box);
        box.hidden=!box.hidden;
        btn.setAttribute('aria-expanded',String(!box.hidden));
    });
});

/* Settings tabs: all fields stay in one form, so Save Changes saves every tab */
document.querySelectorAll('.settings-tabs button').forEach(function(btn){
    btn.addEventListener('click',function(){
        document.querySelectorAll('.settings-tabs button').forEach(function(b){
            b.setAttribute('aria-selected',b===btn);
        });
        document.querySelectorAll('[data-panel]').forEach(function(el){
            el.hidden=el.dataset.panel!==btn.dataset.tab;
        });
        document.getElementById('saveProfileButton').hidden=btn.dataset.tab==='account';
    });
});
</script>
<script type="module" src="edit-profile.js"></script>
<script type="module" src="auth-guard.js"></script>

</body>
</html>

/* ui8: live 3D preview inside the real Create Player screen (ui3 step 2).
   Shows the game's own rigged footballer, reacts to the existing appearance controls,
   adds a face close-up, and collects personality traits / play style / background.
   Every new save field is optional and guarded. */
(function(){
const css=document.createElement('style');css.textContent=`
:root{--fc-player:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28205%2C455%29%27%20fill%3D%27%2304140b%27%20opacity%3D%27.72%27%3E%3Cellipse%20cx%3D%278%27%20cy%3D%27218%27%20rx%3D%27105%27%20ry%3D%2717%27%2F%3E%3Ccircle%20cx%3D%270%27%20cy%3D%27-118%27%20r%3D%2727%27%2F%3E%3Cpath%20d%3D%27M-22-92h46l12%2096-24%204-4%2092-30%204-8-88-38%2076-28-12%2044-86-14-92-58-58%2020-22%2052%2048%2022-8%2024%206%2050-52%2022%2020-56%2060Z%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28318%2C650%29%27%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27%23fff%27%2F%3E%3Cpath%20d%3D%27M0-13%2013-4%208%2011-8%2011-13-4Z%27%20fill%3D%27%23071633%27%2F%3E%3Ccircle%20r%3D%2734%27%20fill%3D%27none%27%20stroke%3D%27%23ffd23f%27%20stroke-width%3D%273%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");--fc-trophy:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%201200%20700%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23071633%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%230b2a4a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3CradialGradient%20id%3D%27g%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23ffffff%27%20stop-opacity%3D%27.95%27%2F%3E%3Cstop%20offset%3D%27.35%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%27.45%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23ffe98a%27%20stop-opacity%3D%270%27%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%27p%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%231b8244%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%230e5c36%27%2F%3E%3C%2FlinearGradient%3E%3Cpattern%20id%3D%27c%27%20width%3D%2716%27%20height%3D%2712%27%20patternUnits%3D%27userSpaceOnUse%27%3E%3Ccircle%20cx%3D%274%27%20cy%3D%274%27%20r%3D%272.6%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.55%27%2F%3E%3Ccircle%20cx%3D%2712%27%20cy%3D%279%27%20r%3D%272.6%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.5%27%2F%3E%3C%2Fpattern%3E%3C%2Fdefs%3E%3Crect%20width%3D%271200%27%20height%3D%27700%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cpolygon%20points%3D%27110%2C105%20430%2C360%2040%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Cpolygon%20points%3D%271090%2C105%201160%2C360%20770%2C360%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%27100%27%20r%3D%27120%27%20fill%3D%27url%28%23g%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%3E%3Crect%20x%3D%2772%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%271052%27%20y%3D%2766%27%20width%3D%2776%27%20height%3D%2734%27%20rx%3D%276%27%20fill%3D%27%230b1e3f%27%20stroke%3D%27%23ffd23f%27%2F%3E%3Ccircle%20cx%3D%2792%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27110%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%27128%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271072%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271090%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3Ccircle%20cx%3D%271108%27%20cy%3D%2783%27%20r%3D%277%27%2F%3E%3C%2Fg%3E%3Crect%20x%3D%270%27%20y%3D%27168%27%20width%3D%271200%27%20height%3D%27168%27%20fill%3D%27%230b1e3f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27178%27%20width%3D%271200%27%20height%3D%27142%27%20fill%3D%27url%28%23c%29%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27164%27%20width%3D%271200%27%20height%3D%278%27%20fill%3D%27%23ffd23f%27%2F%3E%3Crect%20x%3D%270%27%20y%3D%27322%27%20width%3D%271200%27%20height%3D%2718%27%20fill%3D%27%230e5c36%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffd23f%27%20opacity%3D%27.85%27%2F%3E%3Crect%20x%3D%27810%27%20y%3D%27300%27%20width%3D%27240%27%20height%3D%2722%27%20fill%3D%27%23ffffff%27%20opacity%3D%27.85%27%2F%3E%3Cpolygon%20points%3D%270%2C700%20190%2C340%201010%2C340%201200%2C700%27%20fill%3D%27url%28%23p%29%27%2F%3E%3Cg%20fill%3D%27%23ffffff%27%20opacity%3D%27.07%27%3E%3Cpolygon%20points%3D%27190%2C340%20330%2C340%20250%2C700%200%2C700%27%2F%3E%3Cpolygon%20points%3D%27470%2C340%20610%2C340%20610%2C700%20430%2C700%27%2F%3E%3Cpolygon%20points%3D%27750%2C340%20890%2C340%20970%2C700%20790%2C700%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27none%27%20stroke%3D%27%23ffffff%27%20stroke-opacity%3D%27.55%27%20stroke-width%3D%274%27%3E%3Cpolygon%20points%3D%2770%2C682%20225%2C362%20975%2C362%201130%2C682%27%2F%3E%3Cline%20x1%3D%27600%27%20y1%3D%27362%27%20x2%3D%27600%27%20y2%3D%27682%27%2F%3E%3Cellipse%20cx%3D%27600%27%20cy%3D%27520%27%20rx%3D%27150%27%20ry%3D%2752%27%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%27translate%28600%2C300%29%27%3E%3Cellipse%20cx%3D%270%27%20cy%3D%27190%27%20rx%3D%27150%27%20ry%3D%2722%27%20fill%3D%27%2304140b%27%20opacity%3D%27.4%27%2F%3E%3Cpath%20d%3D%27M-82-120h164v34c0%2072-34%20118-82%20118s-82-46-82-118Z%27%20fill%3D%27%23ffd23f%27%2F%3E%3Cpath%20d%3D%27M-82-104c-62-8-74%2062-18%2088l10-26c-32-16-28-44%208-40ZM82-104c62-8%2074%2062%2018%2088l-10-26c32-16%2028-44-8-40Z%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-16%27%20y%3D%2730%27%20width%3D%2732%27%20height%3D%2762%27%20fill%3D%27%23e8b91f%27%2F%3E%3Crect%20x%3D%27-62%27%20y%3D%2792%27%20width%3D%27124%27%20height%3D%2726%27%20rx%3D%276%27%20fill%3D%27%23071633%27%2F%3E%3Cpath%20d%3D%27M0-92l13%2027%2030%204-22%2021%205%2030-26-14-26%2014%205-30-22-21%2030-4Z%27%20fill%3D%27%23ffffff%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E");}#cp8stage{position:relative;height:300px;border-radius:14px;overflow:hidden;background:linear-gradient(180deg,rgba(7,22,51,.18),rgba(4,20,11,.42)),var(--fc-player);background-size:cover;background-position:center 62%;margin:8px 0 12px;border:1px solid rgba(255,210,63,.5);box-shadow:0 14px 34px #0008}
#cp8stage canvas{display:block;width:100%;height:100%;touch-action:none}
#cp8stage .cp8ld{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:800;text-shadow:0 2px 10px #000;background:linear-gradient(180deg,rgba(7,22,51,.25),rgba(4,20,11,.55))}
#cp8stage .cp8f{position:absolute;top:8px;inset-inline-start:8px;background:linear-gradient(145deg,rgba(11,30,63,.9),#0e5c36e6);border:1px solid #ffffff2e;color:#fff;border-radius:9px;padding:6px 10px;font-family:inherit;font-size:12px}
#cp8stage .cp8n{position:absolute;bottom:6px;inset-inline-end:10px;font-size:12px;color:#fff;background:rgba(7,22,51,.78);border:1px solid rgba(255,210,63,.4);border-radius:999px;padding:3px 10px;text-shadow:0 2px 6px #000}
.cp8box{border:1px solid rgba(255,210,63,.35);border-top:3px solid #ffd23f;border-radius:12px;padding:10px;margin:10px 0;background:radial-gradient(380px 150px at 90% -30px,rgba(255,210,63,.14),transparent 65%),linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88))}
.cp8box h4{margin:0 0 6px;font-size:13px;color:#ffd23f}
.cp8box .c8t{display:flex;gap:8px;align-items:flex-start;background:linear-gradient(145deg,rgba(18,49,94,.92),rgba(11,61,39,.9));border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:8px 10px;margin:6px 0;cursor:pointer}
.cp8box .c8t.on{border-color:#ffd23f;background:linear-gradient(145deg,rgba(14,92,54,.95),rgba(7,22,51,.95));box-shadow:0 0 0 1px rgba(255,210,63,.45)}
.cp8box .c8t b{font-size:13px}
.cp8box .c8t small{display:block;color:#93a8bf;font-size:11px;line-height:1.45}
.cp8box .c8cnt{font-size:11px;color:#9fb4cc;margin-bottom:4px}
.cp8box label{display:block;font-size:12px;color:#cfe0f5;margin:8px 0 4px}
.cp8box label b{color:#ffd23f}
#cp8id .chips{display:flex;flex-wrap:wrap;gap:6px}
.s8m{position:fixed;inset:0;z-index:9999;background:rgba(2,6,16,.9);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:12px}
.s8c{background:radial-gradient(420px 190px at 50% -50px,rgba(255,210,63,.2),transparent 65%),linear-gradient(160deg,rgba(11,30,63,.94),rgba(7,22,51,.92) 55%,rgba(14,92,54,.88));border:1px solid #ffd23f;border-radius:14px;width:min(94vw,520px);max-height:88vh;overflow:auto;padding:14px 16px;box-shadow:0 20px 60px #000a}
.s8c h3{margin:0 0 10px;color:#ffd23f;font-size:16px;text-align:center}
.s8r{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #ffffff14;padding:6px 0;font-size:13px}
.s8r span{color:#93a8bf}.s8r b{color:#fff;font-weight:700;text-align:left}
.s8c .bt8{display:flex;gap:8px;margin-top:12px;position:sticky;bottom:-14px;background:linear-gradient(180deg,rgba(9,22,44,0),#0a1630 26%);padding:14px 0 10px;z-index:2}
.s8c .bt8 button{flex:1;border:0;border-radius:10px;padding:12px 8px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer}
.s8c .bt8 #s8ok{background:linear-gradient(180deg,#3ee089,#159c4f);color:#04160b;font-size:18px;font-weight:900;padding:18px 10px;border-radius:14px;box-shadow:0 8px 24px #26c06a55}
.s8c .bt8 #s8ed{background:#16233d;color:#cfe0ff;border:1px solid #2a4a8f}
.s8c .bt8 .ok{background:linear-gradient(135deg,#ffe98a,#ffd23f 45%,#1b8244);color:#071633}
.s8c .bt8 .ed{background:linear-gradient(145deg,#12315e,#0b3d27);color:#fff;border:1px solid rgba(255,210,63,.4)}
#cp8id .chip{background:linear-gradient(145deg,#12315e,#0b3d27);color:#fff;border:1px solid rgba(255,255,255,.2)}
#cp8id .chip.on{background:linear-gradient(135deg,#ffe98a,#ffd23f);color:#071633;border-color:#ffd23f}
.cp8box input[type=range]{accent-color:#ffd23f}
.s8bg{margin-top:10px;font-size:12.5px;line-height:1.8;color:#d9f2e2;background:linear-gradient(145deg,rgba(14,92,54,.55),rgba(7,22,51,.7));border:1px solid rgba(255,210,63,.35);border-radius:10px;padding:9px 11px}
`;document.head.appendChild(css);
const SKIN=[['#ffffff','طبيعي'],['#f3dcc6','فاتح'],['#e5bd97','قمحي'],['#cf9a68','زيتوني'],['#ad7245','أسمر'],['#82502e','داكن']];
const HAIR=[['#ffffff','طبيعي'],['#d8b073','أشقر'],['#9a6437','بني'],['#3a2a1c','أسود'],['#8a8a8a','رمادي']];
const TR=[['conf','واثق','بتتكلم بثقة وبتثبت نفسك'],['hum','متواضع','بتنسب النجاح للفريق'],['hot','حاد المزاج','بتنفعل بسرعة وبترد بصراحة'],['lead','قيادي','بتاخد المسؤولية وبتوجّه زمايلك'],['media','إعلامي','بتحب الأضواء والكاميرا'],['calm','هادي','بتفكر قبل ما ترد'],['amb','طموح','بتطلب دايمًا أكتر'],['cont','مثير للجدل','بتقول اللي في دماغك وبتقسم الآراء حواليك']];
const STY=[['speed','سريع','بتسبق الدفاع بالكرة ومن غيرها وبتهرب في المساحات'],
['trick','مهاراتي','بتعدّي بالمراوغة والأشطة وتخلق فرصة من لا شيء'],
['finish','هدّاف المنطقة','بتخلص الفرص بأقل لمسة وقليل ما بتضيّع'],
['maker','صانع ألعاب','بتبني اللعب وبتوصّل التمريرة الأخيرة في الوقت الصح'],
['engine','ماكينة الوسط','بتبذل أكتر من الكل وبتضغط من أول دقيقة لآخرها'],
['wall','مدافع صلب','بتقطع الهجمات وبتقرا تحركات المهاجم قبل ما تبدأ']];
const POSL=[['GK','حارس مرمى'],['CB','قلب دفاع'],['RB','ظهير أيمن'],['LB','ظهير أيسر'],['DM','ارتكاز'],['CM','محور'],['CAM','صانع ألعاب'],['RW','جناح أيمن'],['LW','جناح أيسر'],['ST','رأس حربة']];
const BGS=[['academy','أكاديمية الناشئين','طلعت من أكاديمية النادي: منضبط تكتيكياً وجاهز بدنياً، والنادي عارفك من صغير — بس اسمك لسه مش معروف برّه.'],
 ['street','شوارع الحي','كبرت في شوارع الحي: مرواغة ومهارة من غير مدرب، بس الانضباط هو اللي هيتحاسب عليه أول ما تدخل الاحتراف.'],
 ['family','عيلة رياضية','أبوك كان لاعب: دخلت الاحتراف بدري وعندك خبرة البيت، والجمهور مستني منك أكتر من أي ناشئ تاني.'],
 ['abroad','احتراف مبكر','سافرت برّه بدري: خبرة وعلاقات أوسع وفلوس أكتر، بس الغربة هتحسب على مزاجك في أول موسم.']];
// ما تعنيه كل خلفية في المسيرة: راتب أول عقد، فلوس البداية، الشهرة، والمزاج
const BGX={academy:{wage:200,money:0,fame:2,morale:6},
 street:{wage:170,money:-500,fame:0,morale:-2},
 family:{wage:230,money:1500,fame:7,morale:2},
 abroad:{wage:300,money:2500,fame:11,morale:-5}};
window.__bgOf=(k)=>BGS.find(b=>b[0]===k)||BGS[0];
window.__bgWage=()=>{const e=BGX[X.bg];return e?e.wage:200};
window.__bgText=()=>{const b=window.__bgOf(X.bg);return b?b[2]:''};
window.__bgEffect=(S0)=>{try{const e=BGX[X.bg]||BGX.academy;
 S0.bg=X.bg;S0.bgWage=e.wage;
 S0.money=Math.max(0,(S0.money||0)+e.money);
 S0.fame=Math.max(0,(S0.fame||0)+e.fame);
 S0.morale=Math.max(0,Math.min(100,(S0.morale||60)+e.morale));
 S0.wage=e.wage;
 return e}catch(e){return null}};
const MAXT=3;
let R=null,raf=null,faceMode=false,drag=null,spinT=0,THREE=null,host=null;
const X={traits:[],style:'finish',bg:'academy',age:18,foot:'R',pos2:[],weight:72};

function av(){try{return window.AVATAR||{skin:'#ffffff',hair:'#ffffff',style:0,h:1,b:1}}catch(e){return{skin:'#ffffff',hair:'#ffffff',style:0,h:1,b:1}}}
function skinIdx(){const a=av();try{return Math.max(0,SKINS.indexOf(a.skin))}catch(e){return 0}}
function hairIdx(){const a=av();try{return Math.max(0,HAIRS.indexOf(a.hair))}catch(e){return 0}}

function stage(){
 if(document.getElementById('cp8stage'))return;
 const fm=document.querySelector('#nm')?document.querySelector('#nm').closest('.fm'):null;
 if(!fm)return;
 host=document.createElement('div');host.id='cp8stage';
 host.innerHTML='<div class="cp8ld" id="cp8ld">جاري تحميل مجسم اللاعب...</div><button class="cp8f" id="cp8face">👁 وجه</button><div class="cp8n" id="cp8n"></div>';
 fm.insertBefore(host,fm.firstChild);
 host.querySelector('#cp8face').onclick=()=>{faceMode=!faceMode;frame()};
 build();
}
function build(){
 Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]).then(async ([T,G])=>{
  THREE=T;
  const w=host.clientWidth||300,h=host.clientHeight||300;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio((window.__APP?Math.min(3,devicePixelRatio||1):Math.min(2,devicePixelRatio||1)));renderer.setSize(w,h);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(34,w/h,.03,40);
  scene.add(new THREE.HemisphereLight(0xdce9ff,0x26303c,1.25));
  const key=new THREE.DirectionalLight(0xfff0d6,2.3);key.position.set(1.8,3.0,2.4);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.035;
  key.shadow.camera.left=-1.3;key.shadow.camera.right=1.3;key.shadow.camera.top=2.2;key.shadow.camera.bottom=-.2;key.shadow.camera.near=.5;key.shadow.camera.far=8;scene.add(key);
  const rim=new THREE.DirectionalLight(0x9fc4ff,.9);rim.position.set(-2.4,2.0,-2.0);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(1.4,48),new THREE.MeshStandardMaterial({color:0x14532d,roughness:.95}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.92,1.0,48),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,side:THREE.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.005;scene.add(ring);
  const goldRing=new THREE.Mesh(new THREE.RingGeometry(1.32,1.4,48),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.7,side:THREE.DoubleSide}));
  goldRing.rotation.x=-Math.PI/2;goldRing.position.y=.005;scene.add(goldRing);
  const g=await new Promise((res,rej)=>new G.GLTFLoader().load('assets/p/player_lo.gltf',res,undefined,rej));
  const holder=new THREE.Group();holder.add(g.scene);scene.add(holder);
  holder.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(holder);
  const h0=Math.max(.2,box.max.y-box.min.y),yMin=box.min.y;
  // relaxed stance from the T-pose bind: arms down at the sides, slight elbow bend
  const bone=(re)=>{let o=null;g.scene.traverse(n=>{if(n.isBone&&!o&&re.test(n.name))o=n});return o};
  /* Use the model's own idle clip instead of posing bones by hand: hand-posed targets read as a
     mannequin on a full-body standing figure. */
  /* The model's only clip is a trip/fall loop, so pose the arms by hand. Targets are chosen for a
     standing figure: upper arms down and slightly out, forearms carried a little forward so the
     hands settle beside the hips instead of folding into the torso. */
  /* The model has no idle clip (its only animation is a trip/fall loop), so pose by hand.
     Arms are aimed at world targets measured off the shoulders, not by guessing bone axes:
     hands finish beside the hips, elbows just off the ribs, a little bend at the elbow. */
  const LA=bone(/LeftArm_/),RA=bone(/RightArm_/),LF=bone(/LeftForeArm_/),RF=bone(/RightForeArm_/);
  const lHand=bone(/LeftHand_/)||LF,rHand=bone(/RightHand_/)||RF;
  const aimAt=(b,child,target)=>{
   if(!b||!child||!target)return;
   b.updateWorldMatrix(true,false);
   const wp=new THREE.Vector3();b.getWorldPosition(wp);
   const dir=target.clone().sub(wp);if(dir.lengthSq()<1e-8)return;
   const cp=new THREE.Vector3();child.getWorldPosition(cp);
   const cur=cp.clone().sub(wp);if(cur.lengthSq()<1e-8)return;
   const q=new THREE.Quaternion().setFromUnitVectors(cur.normalize(),dir.normalize());
   const Qp=new THREE.Quaternion();b.parent.getWorldQuaternion(Qp);
   b.quaternion.premultiply(Qp.clone().invert().multiply(q).multiply(Qp));
   b.updateMatrixWorld(true);
  };
  if(LA&&RA){
   const sh=new THREE.Vector3(),sh2=new THREE.Vector3();LA.getWorldPosition(sh);RA.getWorldPosition(sh2);
   const sx=Math.sign(sh.x)||1, s2=Math.sign(sh2.x)||-1;
   aimAt(LA,LF,new THREE.Vector3(sh.x+sx*0.10,sh.y-0.31,sh.z+0.02));
   aimAt(RA,RF,new THREE.Vector3(sh2.x+s2*0.10,sh2.y-0.31,sh2.z+0.02));
   aimAt(LF,lHand,new THREE.Vector3(sh.x+sx*0.14,sh.y-0.60,sh.z+0.07));
   aimAt(RF,rHand,new THREE.Vector3(sh2.x+s2*0.14,sh2.y-0.60,sh2.z+0.07));
  }
  g.scene.updateMatrixWorld(true);
  const grow=(mesh,k)=>{try{const g2=mesh.geometry,pos=g2.attributes.position;
   for(let i=0;i<pos.count;i++){pos.setX(i,pos.getX(i)*k);pos.setZ(i,pos.getZ(i)*k)}
   pos.needsUpdate=true;g2.computeVertexNormals();g2.computeBoundingSphere()}catch(e){}};
  const parts={};const order=['body','lash','hair','shirt','shoes','shorts','socks'];let mi=0;
  g.scene.traverse(n=>{if(!n.isMesh)return;n.frustumCulled=false;n.castShadow=true;n.material=n.material.clone();
   const nm=n.name||'';if(n.material&&n.material.side!==undefined){n.material.side=THREE.FrontSide;n.material.needsUpdate=true}const byName=/Object_8$/.test(nm)?'body':/Object_10$/.test(nm)?'lash':/Object_12$/.test(nm)?'hair':/Object_14$/.test(nm)?'shirt':/Object_16$/.test(nm)?'shoes':/Object_18$/.test(nm)?'shorts':/Object_20$/.test(nm)?'socks':'';
   parts[byName||order[mi]||('m'+mi)]=n;mi++});
  const po=(p)=>{try{if(p&&p.material){p.material.polygonOffset=true;p.material.polygonOffsetFactor=1;p.material.polygonOffsetUnits=1;p.material.needsUpdate=true}}catch(e){}};
  po(parts.shorts);po(parts.body);po(parts.socks);
  if(window.__noShirtMap&&parts.shirt){parts.shirt.material.map=null;parts.shirt.material.needsUpdate=true}
  if(parts.shirt)grow(parts.shirt,1.006);
  if(parts.shorts)grow(parts.shorts,0.985);
  if(parts.socks)grow(parts.socks,0.995);
  const head=bone(/Head_29|Head_\d+/);let headY0=1.1;
  if(head){const p=new THREE.Vector3();head.getWorldPosition(p);headY0=p.y}
  R={renderer,scene,cam,holder,h0,yMin,parts,headY0,gscene:g.scene,sway:[]};
  /* His actual kit: the club colour the create flow is carrying, and his squad number. */
  let kit=(window.__kitNow||'#eef2f7'),num=(window.__numNow||9);
  try{const A2=av();if(!window.__kitNow&&A2&&A2.kit)kit=A2.kit}catch(e){}
  try{if(typeof CF!=='undefined'&&CF&&CF.club&&CF.club.n&&typeof col==='function')kit=col(CF.club.n)}catch(e){}
  try{if(typeof SLOT!=='undefined'&&X&&SLOT[X.pos]!=null)num=SLOT[X.pos]}catch(e){}
  try{const K=new THREE.Color(kit);['shirt','shorts','socks'].forEach(k=>{if(parts[k]&&parts[k].material){parts[k].material.color.copy(K);parts[k].material.needsUpdate=true}})}catch(e){}
  const numTex=(()=>{try{
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    x.clearRect(0,0,128,128);x.fillStyle='#ffffff';x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=6;
    x.font='bold 96px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.strokeText(String(num),64,68);x.fillText(String(num),64,68);
    const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}catch(e){return null}})();
  if(numTex){
   /* Put the number on the shirt surface: pose first, measure the shirt's posed bounds, then lay the
      decal just proud of the chest (front) and the back. */
   try{
    holder.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(parts.shirt||g.scene);
    const yMid=bb.min.y+(bb.max.y-bb.min.y)*0.58;
    const mk=(zWorld,ry,off)=>{
     const lp=holder.worldToLocal(new THREE.Vector3(0,yMid,zWorld));
     const m=new THREE.Mesh(new THREE.PlaneGeometry(.145,.18),new THREE.MeshBasicMaterial({map:numTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}));
     m.position.copy(lp);m.position.z+=off;m.rotation.y=ry;m.renderOrder=5;holder.add(m);return m};
    const f=mk(bb.max.z,0,0.008),bk=mk(bb.min.z,Math.PI,-0.008);
    window.__cp8decal={front:!!f,back:!!bk,kit:kit,num:num,yMid:+yMid.toFixed(2),zmax:+bb.max.z.toFixed(3),zmin:+bb.min.z.toFixed(3)};
   }catch(e){window.__cp8decal={err:String(e&&e.message)}}
  }


  R.arms={LA:LA,RA:RA,LF:LF,RF:RF,bind:{LA:LA&&LA.quaternion.clone(),RA:RA&&RA.quaternion.clone(),LF:LF&&LF.quaternion.clone(),RF:RF&&RF.quaternion.clone()}};
  window.__cp8R=()=>({h0:+R.h0.toFixed(3),yMin:+R.yMin.toFixed(3),sc:+R.holder.scale.x.toFixed(3),pos:R.holder.position.toArray().map(v=>+v.toFixed(2)),cam:R.cam.position.toArray().map(v=>+v.toFixed(2)),box:(()=>{try{const b=new THREE.Box3().setFromObject(R.holder);return [b.min.toArray().map(v=>+v.toFixed(2)),b.max.toArray().map(v=>+v.toFixed(2))]}catch(e){return 'e'}})()});
  ['Spine_01','Spine_02','Neck'].forEach(k=>{const b=bone(new RegExp(k+'_'));if(b)R.sway.push({b,q:b.quaternion.clone()})});
  tint();
  const cv=renderer.domElement;
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,r:holder.rotation.y};spinT=4;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!drag)return;holder.rotation.y=drag.r+(e.clientX-drag.x)*0.012});
  cv.addEventListener('pointerup',()=>{drag=null});cv.addEventListener('pointercancel',()=>{drag=null});
  let last=performance.now();
  function loop(){raf=requestAnimationFrame(loop);const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
   spinT=Math.max(0,spinT-dt);
   if(!drag&&spinT<=0&&!faceMode)holder.rotation.y+=dt*.22;
   const t=now/1000;
   if(R.mixer)try{R.mixer.update(dt)}catch(e){}
   for(const s of R.sway){s.b.quaternion.copy(s.q);s.b.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.012*Math.sin(t*1.1),0,.008*Math.sin(t*.7),'XYZ')))}
   renderer.render(scene,cam)}
  loop();
  const ld=host.querySelector('#cp8ld');if(ld)ld.remove();
  const resize=()=>{if(!R||!host||!document.body.contains(host)){removeEventListener('resize',resize);return}
   const w2=host.clientWidth||300,h2=host.clientHeight||300;R.renderer.setSize(w2,h2);R.cam.aspect=w2/h2;frame()};
  addEventListener('resize',resize);
 }).catch(e=>{window.__cp8Err=String(e&&e.message||e);const d=host&&host.querySelector('#cp8ld');if(d)d.textContent='تعذّر تحميل المجسم'});
}
function applyHairCut(mesh,style){
 if(!mesh||!mesh.geometry)return;
 style=Math.max(0,Math.min(6,Math.round(+style||0)));
 const u=mesh.userData||(mesh.userData={});
 if(u.__hairStyle===style)return;
 if(!u.__hairBase)u.__hairBase=mesh.geometry.clone();
 const g=u.__hairBase.clone(),p=g.attributes.position;
 g.computeBoundingBox();const b=g.boundingBox;
 const cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2,cz=(b.min.z+b.max.z)/2;
 const scales=[ [1,1,1],[.96,.70,.96],[1,1,1],[1.24,1.12,1.24],[.48,1.30,.95],[1.08,1.55,1.08],[1.16,1.15,1.16] ][style];
 for(let i=0;i<p.count;i++){const x=p.getX(i)-cx,y=p.getY(i)-cy,z=p.getZ(i)-cz;p.setXYZ(i,cx+x*scales[0],cy+y*scales[1],cz+z*scales[2])}
 p.needsUpdate=true;g.computeVertexNormals();mesh.geometry=g;mesh.visible=style!==2;u.__hairStyle=style;
}
function tint(){
 if(!R)return;
 try{
  const a=av();
  const s=(a.h||1)/(R.h0||1)*1.0; // avatar h is a 0.85-1.15 multiplier on a 1.80 m base
  const sc=(1.80*(a.h||1))/(R.h0||1);
  const bw=1+(((a.b||1)-1)*0.55);
  R.holder.scale.set(sc*bw,sc,sc*bw);
  R.holder.position.y=-(R.yMin||0)*sc;
  const wt=1+((X.weight||72)-72)*0.0022;
  R.holder.scale.set(sc*bw*wt,sc,sc*bw*wt);
  if(R.parts.body)R.parts.body.material.color.copy(new THREE.Color(a.skin||'#ffffff'));
  const hair=R.parts.hair;
  if(hair){
   if(!R.hairB){R.hairB={p:hair.position.clone()};hair.geometry.computeBoundingBox();R.hairB.c=hair.geometry.boundingBox.getCenter(new THREE.Vector3())}
   const hl=Math.max(.6,Math.min(1.35,a.hl||1)),sx=1+(hl-1)*0.22,sy=hl;
   hair.scale.set(sx,sy,sx);
   const b=R.hairB,c=b.c;hair.position.set(b.p.x+c.x*(1-sx),b.p.y+c.y*(1-sy),b.p.z+c.z*(1-sx));
  }
  const hc=new THREE.Color(a.hair||'#ffffff');
  if(R.parts.hair)R.parts.hair.material.color.copy(hc);
  if(R.parts.lash)R.parts.lash.material.color.copy(new THREE.Color(a.brow||a.hair||'#2a1a10'));
  if(R.parts.hair)applyHairCut(R.parts.hair,a.style);
  frame();
 }catch(e){window.__cp8Err=String(e&&e.message||e)}
}
function frame(){
 if(!R)return;
 const a=av();const hh=1.80*(a.h||1);
 if(faceMode){R.cam.fov=32;const sc2=hh/(R.h0||1);const fy=(R.headY0-(R.yMin||0))*sc2;
  R.cam.position.set(hh*0.05,fy+0.03,hh*0.46);R.cam.lookAt(0,fy-0.02,0)}
 else{R.cam.fov=34;const d=(hh*0.62)/Math.tan((R.cam.fov*Math.PI/180)/2);R.cam.position.set(d*0.16,hh*0.55,d*0.98);R.cam.lookAt(0,hh*0.50,0)}
 R.cam.updateProjectionMatrix();
 const n=host&&host.querySelector('#cp8n');
 if(n){const sk=SKIN[skinIdx()]||SKIN[0],hr=HAIR[hairIdx()]||HAIR[0];n.textContent='البشرة: '+sk[1]+' • الشعر: '+hr[1]}
}
function extra(){
 if(document.getElementById('cp8extra'))return;
 const go=document.getElementById('go');if(!go||!go.parentNode)return;
 const d=document.createElement('div');d.id='cp8extra';d.className='cp8box';
 d.innerHTML='<h4>🧠 شخصية اللاعب</h4><div class="c8cnt" id="cp8cnt"></div>'+TR.map(([k,n,s])=>'<div class="c8t" data-t="'+k+'"><div><b>'+n+'</b><small>'+s+'</small></div></div>').join('')+
  '<h4 style="margin-top:10px">⚽ أسلوب اللعب</h4>'+STY.map(([k,n,d])=>'<div class="c8t" data-s="'+k+'"><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('')+
  '<h4 style="margin-top:10px">🏠 الخلفية — قصتك منين؟</h4>'+BGS.map(([k,n,d])=>'<div class="c8t" data-b="'+k+'"><div><b>'+n+'</b><small>'+d+'</small></div></div>').join('');
  go.parentNode.insertBefore(d,go);
  d.addEventListener('click',e=>{
   const br=e.target.closest('[data-brow]');
   if(br){try{const A=window.AVATAR;A.brow=br.dataset.brow;localStorage.setItem(window.AVK||'legend_av',JSON.stringify(A))}catch(_){}tint();paint();return}
   const t=e.target.closest('[data-t]');
   if(t){const k=t.dataset.t,i=X.traits.indexOf(k);if(i>=0)X.traits.splice(i,1);else{if(X.traits.length>=MAXT){try{toast('اختار '+MAXT+' صفات بس')}catch(_){};return}X.traits.push(k)}paint();saveX();return}
   const s=e.target.closest('[data-s]');if(s){X.style=s.dataset.s;paint();saveX();return}
   const b=e.target.closest('[data-b]');if(b){X.bg=b.dataset.b;paint();saveX();return}
  });
  paint();
}
function paint(){
 const d=document.getElementById('cp8extra');if(!d)return;
 d.querySelectorAll('[data-t]').forEach(e=>e.classList.toggle('on',X.traits.includes(e.dataset.t)));
 d.querySelectorAll('[data-s]').forEach(e=>e.classList.toggle('on',X.style===e.dataset.s));
 d.querySelectorAll('[data-b]').forEach(e=>e.classList.toggle('on',X.bg===e.dataset.b));
 const bw=document.getElementById('cp8brow');if(bw){const cur=(av().brow||'#2a1a10');bw.querySelectorAll('[data-brow]').forEach(x=>x.classList.toggle('on',x.dataset.brow===cur))}
 const ft=document.getElementById('cp8ft');if(ft)ft.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x.dataset.f===X.foot));
 const p2=document.getElementById('cp8p2');if(p2)p2.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('on',X.pos2.includes(x.dataset.p)));
 const av1=document.getElementById('cp8ageV');if(av1)av1.textContent=X.age;
 const wv=document.getElementById('cp8wtV');if(wv)wv.textContent=X.weight+' كجم';
 const c=document.getElementById('cp8cnt');if(c)c.textContent='اختار من 1 لـ 3 صفات ('+X.traits.length+'/'+MAXT+') — بتفتح كلام مختلف في التفاوض والمؤتمر';
}
function saveX(){try{localStorage.setItem('legend_cpx',JSON.stringify(X))}catch(e){}}
function loadX(){try{const v=JSON.parse(localStorage.getItem('legend_cpx')||'null');if(v&&typeof v==='object'){if(Array.isArray(v.traits))X.traits=v.traits.slice(0,MAXT);if(v.style)X.style=v.style;if(v.bg)X.bg=v.bg;if(typeof v.age==='number')X.age=Math.max(16,Math.min(22,v.age));if(v.foot==='L'||v.foot==='R')X.foot=v.foot;if(Array.isArray(v.pos2))X.pos2=v.pos2.filter(k=>POSL.some(p=>p[0]===k)).slice(0,2);if(typeof v.weight==='number')X.weight=Math.max(55,Math.min(95,v.weight))}}catch(e){}}


/* ---------- identity block: age, weight, foot, secondary positions ---------- */
function mainPos(){
 try{const t=(document.getElementById('pp')||{}).textContent||'';const m=t.match(/([A-Z]{2,3})\s*$/);return m?m[1]:''}catch(e){return ''}
}
function idBox(){
 if(document.getElementById('cp8id'))return;
 const ck=document.getElementById('cksk');if(!ck)return;
 const box=ck.parentElement;if(!box||!box.parentNode)return;
 const d=document.createElement('div');d.id='cp8id';d.className='cp8box';
 d.innerHTML='<h4>🆔 بيانات اللاعب</h4>'+
  '<label>العمر <b id="cp8ageV">'+X.age+'</b></label><input type="range" id="cp8age" min="16" max="22" step="1" value="'+X.age+'" style="width:100%">'+
  '<label>الوزن <b id="cp8wtV">'+X.weight+' كجم</b></label><input type="range" id="cp8wt" min="55" max="95" step="1" value="'+X.weight+'" style="width:100%">'+
  '<label>القدم المفضلة</label><div class="chips" id="cp8ft"><div class="chip" data-f="R">يمين</div><div class="chip" data-f="L">شمال</div></div>'+
  '<label>المركز الثاني (اختياري — حتى 2)</label><div class="chips" id="cp8p2">'+POSL.map(([k,n])=>'<div class="chip" data-p="'+k+'">'+n+'</div>').join('')+'</div>'+
  '<div class="mut" style="font-size:11px;margin-top:8px">العمر والوزن والقدم والمراكز بتتحفظ مع المسيرة وبتظهر في بطاقة اللاعب والتفاوض. الوزن كمان بيغيّر عرض الجسم في المعاينة.</div>';
 box.parentNode.insertBefore(d,box);
 d.querySelector('#cp8age').oninput=e=>{X.age=+e.target.value;paint();saveX()};
 d.querySelector('#cp8wt').oninput=e=>{X.weight=+e.target.value;paint();saveX();tint()};
 d.querySelector('#cp8ft').onclick=e=>{const c=e.target.closest('[data-f]');if(!c)return;X.foot=c.dataset.f;paint();saveX()};
 d.querySelector('#cp8p2').onclick=e=>{const c=e.target.closest('[data-p]');if(!c)return;const k=c.dataset.p;
  const mp=mainPos();if(k===mp){try{toast('ده مركزك الأساسي')}catch(_){};return}
  const i=X.pos2.indexOf(k);if(i>=0)X.pos2.splice(i,1);else{if(X.pos2.length>=2){try{toast('مركزين بالكتير')}catch(_){};return}X.pos2.push(k)}
  paint();saveX()};
 paint();
}
/* hair length slider lives inside ui3's appearance box */
function hairSlider(){
 if(document.getElementById('ckhl'))return;
 const ckb=document.getElementById('ckb');if(!ckb)return;
 const A=av();const v=(typeof A.hl==='number'?A.hl:1);
 ckb.insertAdjacentHTML('afterend','<label>طول الشعر <b id="ckhlv">'+Math.round(v*100)+'%</b></label><input type="range" id="ckhl" min="0.6" max="1.35" step="0.05" value="'+v+'" style="width:100%"><div class="mut" style="font-size:11px">اختار قصة الشعر من القائمة، وبعدها اضبط طولها هنا.</div>');
 const el=document.getElementById('ckhl');
 el.oninput=e=>{try{const a=window.AVATAR;a.hl=+e.target.value;localStorage.setItem(window.AVK||'legend_av',JSON.stringify(a))}catch(_){};const l=document.getElementById('ckhlv');if(l)l.textContent=Math.round((+e.target.value)*100)+'%';tint()};
}

/* beard toggle: the rig reads av.beard when it builds the hair mesh */
function beardRow(){
 if(document.getElementById('ckbd'))return;
 const ckb=document.getElementById('ckb');if(!ckb)return;
 const A=av();const on=!!A.beard;
 ckb.insertAdjacentHTML('afterend','<label>لحية <b id="ckbdv" style="color:#7de5ff">'+(on?'لحية كاملة':'حليق')+'</b></label><div class="chips" id="ckbd"><div class="chip'+(on?' on':'')+'" data-bd="1">لحية</div><div class="chip'+(on?'':' on')+'" data-bd="0">حليق</div></div>');
 const box=document.getElementById('ckbd');
 box.addEventListener('click',e=>{const c=e.target.closest('[data-bd]');if(!c)return;
  const v=c.dataset.bd==='1';
  try{const a=window.AVATAR;a.beard=v;localStorage.setItem(window.AVK||'legend_av',JSON.stringify(a))}catch(_){}
  box.querySelectorAll('[data-bd]').forEach(x=>x.classList.toggle('on',(x.dataset.bd==='1')===v));
  const l=document.getElementById('ckbdv');if(l)l.textContent=v?'لحية كاملة':'حليق';
  try{tint()}catch(_){}
  try{if(window.__cp8Rebuild)window.__cp8Rebuild()}catch(_){}
 });
}
/* ---------- summary before confirming ---------- */
let sumOK=false;
function posNameOf(k){const p=POSL.find(x=>x[0]===k);return p?p[1]:k}
function summary(){
 const nmEl=document.getElementById('nm');
 const nmv=(nmEl&&nmEl.value||'').trim();
 if(!nmv){try{toast('اكتب اسم اللاعب أولاً')}catch(_){};return}
 /* The primary button must always lead somewhere: if no trait was picked, take the first one
    so the sheet opens, and say so, instead of a toast the player can easily miss. */
 if(!X.traits.length){try{X.traits.push(TR[0][0]);paint();toast('اخترنا لك صفة «'+TR[0][1]+'» — تقدر تغيّرها من الصفات')}catch(_){}}
 const ntEl=document.getElementById('nt');const nat=ntEl?ntEl.value:'';
 const pks=document.querySelectorAll('.fm .pk');
 const league=pks[0]?pks[0].textContent.replace(/^[^\p{L}]+/u,'').trim():'';const club=pks[1]?pks[1].textContent.trim():'';
 const mp=mainPos();
 const A=av();
 const trN=X.traits.map(k=>{const t=TR.find(x=>x[0]===k);return t?t[1]:k}).join(' • ');
 const st=STY.find(x=>x[0]===X.style);const bg=BGS.find(x=>x[0]===X.bg);
 const sk=(SKIN[skinIdx()]||SKIN[0])[1],hr=(HAIR[hairIdx()]||HAIR[0])[1];
 const cut=['كلاسيك','تدريج قصير','حليق','أفرو','موهوك','طويل','كيرلي'][Math.max(0,Math.min(6,Math.round(+A.style||0)))];
 const row=(a,b)=>'<div class="s8r"><span>'+a+'</span><b>'+b+'</b></div>';
 const m=document.createElement('div');m.className='s8m';m.id='cp8sum';
 m.innerHTML='<div class="s8c"><h3>ملخص اللاعب — راجعه قبل ما تبدأ</h3>'+
  row('الاسم',nmv)+row('العمر',X.age+' سنة')+row('الدولة',(typeof natName==='function'?natName(nat):nat))+
  row('النادي',club)+row('الدوري',league)+
  row('المركز',posNameOf(mp)||'—')+row('مراكز ثانية',X.pos2.length?X.pos2.map(posNameOf).join(' • '):'بدون')+
  row('القدم المفضلة',X.foot==='L'?'شمال':'يمين')+
  row('الطول',Math.round(180*(A.h||1))+' سم')+row('الوزن',X.weight+' كجم')+
  row('البشرة',sk)+row('الشعر',hr+' • '+cut)+
  row('الصفات',trN)+row('أسلوب اللعب',st?st[1]:'—')+row('الخلفية',bg?bg[1]:'—')+
  (bg?'<div class="s8bg">'+bg[2]+'</div>':'')+
  '<div class="bt8"><button class="ed" id="s8ed">تعديل</button><button class="ok" id="s8ok">تأكيد وابدأ المسيرة ▶</button></div></div>';
 document.body.appendChild(m);
 m.querySelector('#s8ed').onclick=()=>m.remove();
 const confirm=()=>{if(!m.isConnected)return;m.remove();sumOK=true;
  try{const c=window.__cc;if(c&&c.startSigning){c.startSigning();setTimeout(()=>{sumOK=false},400);return}}catch(e){}
  /* call the real start handler directly: a plain click would be caught again by the summary guard */
  const g=document.getElementById('go');if(g&&g.onclick)g.onclick();setTimeout(()=>{sumOK=false},400)};
 m.querySelector('#s8ok').onclick=confirm;
 m.querySelector('#s8ok').addEventListener('pointerup',confirm);
}
/* Touch devices do not always deliver a click on this button, so pointerup opens the same sheet.
   The guard keeps the two paths from opening it twice. */
const goSheet=e=>{
 const t=e.target;const g=t&&t.closest?t.closest('#go'):null;
 if(!g||sumOK)return;
 if(e.cancelable)e.preventDefault();
 e.stopPropagation(); /* v18 visual check: pointerup opens summary, the following click must not fall through to #go.onclick and start negotiation over it (double negotiate/story) */
 if(document.getElementById('cp8sum'))return;
 summary();
};
document.addEventListener('click',goSheet,true);
document.addEventListener('pointerup',goSheet,true);

/* react to the existing appearance controls in ui3's form */
document.addEventListener('click',e=>{if(e.target.closest('#cksk,#ckhr,#ckst'))setTimeout(tint,60)},true);
document.addEventListener('input',e=>{if(e.target.id==='ckh'||e.target.id==='ckb')tint()},true);
/* apply the collected choices once the career exists */
let applied=false;
function applyToSave(){
 try{
  if(applied||typeof S==='undefined'||!S||!S.clubs)return;
  if(S.traits===undefined&&X.traits.length){S.traits=X.traits.slice();applied=true}
  if(S.style===undefined)S.style=X.style;
  if(S.bg===undefined)S.bg=X.bg;
  if(S.look===undefined){const a=av();S.look={skin:a.skin,hair:a.hair,style:a.style,h:a.h,b:a.b,hl:(a.hl||1)}}
  if(S.age===undefined)S.age=X.age;
  if(S.foot===undefined)S.foot=X.foot;
  if(S.pos2===undefined)S.pos2=X.pos2.slice();
  if(S.weight===undefined)S.weight=X.weight;
  if(S.style===undefined)S.style=X.style;
  if(S.bg===undefined)S.bg=X.bg;
  if(applied&&typeof save==='function')save();
 }catch(e){}
}
setInterval(()=>{try{
 const onForm=!!document.getElementById('nm');
 if(onForm){stage();extra();idBox();hairSlider();beardRow()}
 else if(document.getElementById('cp8stage')){if(raf)cancelAnimationFrame(raf);raf=null;R=null}
 applyToSave();
}catch(e){}},900);
loadX();
window.__cp8={X,tint,frame,open:()=>{stage();extra()},pose:(z,x,fz,fy)=>{
  if(!R||!R.arms)return 'noR';
  const A=R.arms,b=A.bind;if(!A.LA)return 'noArm';
  A.LA.quaternion.copy(b.LA);A.RA.quaternion.copy(b.RA);A.LF.quaternion.copy(b.LF);A.RF.quaternion.copy(b.RF);
  const q=(ax,an)=>new THREE.Quaternion().setFromAxisAngle(ax,an);
  const Z=new THREE.Vector3(0,0,1),XA=new THREE.Vector3(1,0,0),YA=new THREE.Vector3(0,1,0);
  A.LA.quaternion.multiply(q(Z,-z));A.RA.quaternion.multiply(q(Z,z));
  A.LA.quaternion.multiply(q(XA,x));A.RA.quaternion.multiply(q(XA,x));
  A.LF.quaternion.multiply(q(Z,-fz));A.RF.quaternion.multiply(q(Z,fz));
  A.LF.quaternion.multiply(q(YA,-fy));A.RF.quaternion.multiply(q(YA,fy));
  return 'ok';
 }};
})();

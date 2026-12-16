<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Playbook • The screen book</title>
<style>
:root{--paper:#f7f4ea;--ink:#102f2c;--soft:#586962;--line:#d1d4c6;--pine:#135443;--rust:#aa4727;--mint:#e4eee0;--sand:#e8e6d9;--mono:ui-monospace,"SFMono-Regular",Consolas,monospace;--serif:Georgia,"Times New Roman",serif}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums}
button,input,select{font:inherit;color:inherit;border:1px solid #c7cbbd;border-radius:8px;background:transparent;min-width:0;max-width:100%;padding:9px 12px}
button,select,input[type=range]{cursor:pointer}button{display:inline-flex;justify-content:center;align-items:center;gap:7px;font-size:14px;font-weight:550;transition:background .12s,color .12s}button:hover{background:var(--sand)}button:active{transform:translateY(1px)}button:disabled{opacity:.47;cursor:default}button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #d87237;outline-offset:2px}
svg{width:18px;height:18px;flex-shrink:0;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round;fill:none}.solid,.solid:hover,button[aria-pressed=true]:not(.thumb,.tab){background:var(--pine);border-color:var(--pine);color:#fff}.solid:hover{background:#1d6752}.quiet{border-color:transparent}.icon{padding:9px}.micro,.kicker,.serial,figcaption,.chip{font-family:var(--mono);font-size:11px;font-weight:600;letter-spacing:.075em;line-height:1.5;text-transform:uppercase}.micro{color:var(--soft)}.serial,.kicker{color:var(--rust)}
.row,.tools,.split,.pair,.brand,header,nav,footer{display:flex;align-items:center;gap:10px}.split,header,footer{justify-content:space-between}.tools{gap:6px;flex-wrap:wrap}.wrap{width:min(1250px,93vw);margin:0 auto}
header{padding:20px 0 17px;border-bottom:1px solid var(--line)}.brand{font:italic bold 34px/.98 var(--serif);letter-spacing:-1.9px}.brand .micro{padding-left:16px;margin-left:6px;border-left:1px solid var(--line);font-style:normal;letter-spacing:.12em}.mark{width:40px;height:40px;fill:var(--pine);stroke:none}
nav{overflow:auto;scrollbar-width:none;gap:clamp(12px,2vw,32px);border-bottom:1px solid var(--line)}nav::-webkit-scrollbar,.rail::-webkit-scrollbar{display:none}
.tab{flex-shrink:0;padding:14px 0 13px;white-space:nowrap;font-weight:550;font-size:14px;border:0;border-bottom:3px solid transparent;border-radius:0;color:var(--soft)}
.tab:hover{background:transparent;color:var(--ink)}.tab[aria-pressed=true]{color:var(--pine);border-color:var(--pine)}.tab span{font:11px var(--mono);opacity:.72}.tab:focus-visible{outline-offset:-3px}
#spread{display:grid;grid-template-columns:minmax(0,1.77fr) minmax(350px,1fr);gap:clamp(28px,4vw,65px);align-items:start;padding:clamp(22px,3vw,43px) 0 22px}
figure{margin:0;min-width:0}.shell{background:linear-gradient(170deg,#263734,#172523 45%,#182220);padding:clamp(11px,1.6vw,22px);border-radius:19px;box-shadow:0 2px 0 #071611,0 5px 0 -1px #35463e,0 14px 22px -10px #19221c55,inset 0 1px 3px #98aa9766;position:relative;overflow:hidden;touch-action:pan-y}
canvas{display:block;width:100%;height:auto;background:#020608;aspect-ratio:2}.shell canvas{border-radius:6px;box-shadow:0 0 0 5px #0a1010}.empty{position:absolute;inset:20px;display:grid;place-content:center;justify-items:center;color:#b0beb6;text-align:center;font:14px var(--mono);letter-spacing:.04em}.empty svg{width:40px;height:40px;margin-bottom:15px}
.bar{margin-top:20px;flex-wrap:wrap;gap:4px}.bar .micro{letter-spacing:.02em;font-size:11px}.bar button{font-size:12px;padding:6px 7px;gap:5px}.dot{height:7px;width:7px;display:inline-block;border-radius:50%;background:#25835d;margin-right:7px}
article{min-width:0}h1,h2,h3,p{margin:0}h1,h2{font-family:var(--serif);font-weight:normal;letter-spacing:-.045em;line-height:1.04;text-wrap:balance}
h1{font-size:clamp(36px,3.65vw,55px);margin:11px 0 13px}h2{font-size:34px}h3{font-size:15px;letter-spacing:-.01em}.note{font-size:15px;color:#455c54;line-height:1.55}
#editor{margin-top:19px;padding-top:16px;border-top:1px solid var(--line);display:grid;gap:12px}
.fields{display:grid;gap:10px;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;align-items:end}
label{font-size:12px;font-weight:600;display:grid;gap:4px;min-width:0;color:var(--soft)}label input,label select,#toolbar input{color:var(--ink);width:100%;font-size:14px;font-weight:500;background:#fffdf6;padding:8px 9px;min-height:38px}select{text-overflow:ellipsis}
input[type=range]{padding:0;width:100%;accent-color:var(--pine);min-height:20px;margin:5px 0 0}output{font:600 17px var(--mono);letter-spacing:-.05em;color:var(--pine)}
details{border-top:1px dashed var(--line);padding-top:9px}summary{cursor:pointer;color:var(--pine);font-weight:600;font-size:13px}details>div{display:grid;gap:10px;margin-top:10px}.tools.small button{font-size:12px;padding:7px 10px}.tools.small{gap:5px}.pair{gap:8px}.pair>*{flex:1;min-width:0}
#railHead{padding:16px 0 10px;border-top:1px solid #bfc4b8}.rail{display:flex;gap:14px;overflow:auto;scrollbar-width:thin;scrollbar-color:#aeb6a6 transparent;padding:4px 2px 12px;scroll-snap-type:x proximity}
.thumb{scroll-snap-align:start;display:flex;align-items:stretch;flex-direction:column;gap:8px;flex:0 0 calc((100% - 84px)/7);min-width:123px;justify-content:flex-start;padding:0;background:none!important;border:0;text-align:left;position:relative}
.thumb canvas,.placeholder{background:#091410;border:5px solid #091410;border-radius:7px;aspect-ratio:2;box-shadow:0 2px 2px #12271815}
.thumb[aria-pressed=true] canvas,.thumb[aria-pressed=true] .placeholder,.thumb:hover canvas,.thumb:hover .placeholder{outline:2px solid var(--rust);outline-offset:2px}
.thumb[aria-pressed=true]{color:var(--rust)}.thumb .caption{display:flex;gap:7px;align-items:baseline;font-size:12px;line-height:1.3}.thumb .micro{font-size:10px}.placeholder{display:grid;place-items:center;color:#b2c3b9}.placeholder svg{width:25%;height:42%}
footer{color:var(--soft);border-top:1px solid var(--line);font-size:12px;padding:15px 0 28px;margin-top:8px}footer .micro{font-size:10px}kbd{font:12px var(--mono);padding:2px 6px;background:#edeae0;border:1px solid var(--line);border-radius:4px}.sectionName{font:normal 25px var(--serif);letter-spacing:-.035em}
dialog{width:min(1160px,95vw);border:0;padding:0;border-radius:16px;background:var(--paper);color:var(--ink);max-height:92dvh;box-shadow:0 20px 100px #0006}dialog::backdrop{background:rgba(4,19,17,.76)}body:has(dialog[open]){overflow:hidden}#dh{padding:22px 26px 15px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--paper);z-index:3}#toolbar{display:flex;gap:10px;margin-top:15px;flex-wrap:wrap}#toolbar input{flex:1;min-width:135px}#toolbar select{background:#fffdf6;font-size:14px}.shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(164px,1fr));gap:22px 15px;margin:15px 2px 24px}.shelf .thumb{min-width:0}.shelf .caption{font-size:14px}
#contents{padding:20px 26px}.logos{display:grid;grid-template-columns:repeat(auto-fill,minmax(137px,1fr));gap:10px;margin-top:12px}
.logo{flex-direction:column;justify-content:flex-start;background:#fffdf6;gap:7px;padding:10px;text-align:center;font-size:12px;line-height:1.3}.logo canvas{width:84px;aspect-ratio:13/11;border:5px solid #04080b;border-radius:5px}.logo .micro{color:var(--rust)}.duo{display:flex;align-items:center;gap:10px}.duo canvas{width:56px;aspect-ratio:13/11;border-radius:5px}
#contents .shell{max-width:1000px;margin:auto}.stack{display:grid;gap:10px}.loopbtn{display:flex;gap:10px;width:100%;padding:6px 10px;justify-content:start;text-align:left;font-size:13px}.loopbtn canvas{width:56px;border-radius:2px}.loopbtn span:last-child{margin-left:auto}.loopbtn[aria-pressed=true] span{color:white}.loopbtn[aria-pressed=true] .micro{opacity:.85}.loopbtn[aria-pressed=true] canvas{outline:1px solid #fff4}progress{height:6px;width:100%;accent-color:var(--pine)}[hidden]{display:none!important}
@media(min-width:1150px){#spread article{padding:4px 0 0}.tab{font-size:15px}.rail .thumb{min-width:146px}}
@media(max-width:980px){.tab span{display:none}#spread{grid-template-columns:minmax(0,1.32fr) minmax(315px,1fr);gap:24px}.brand .micro{display:none}.bar .micro{font-size:10px}}
@media(max-width:760px){.wrap{width:92vw}header{padding:14px 0 12px}.brand{font-size:26px;gap:7px}.mark{width:32px;height:32px}.topTools{gap:0}.topTools button{padding:9px}.topTools button span{display:none}.topTools .solid{margin-left:5px}.tab{font-size:13px;padding:12px 0 10px}nav{gap:22px}#spread{grid-template-columns:1fr;padding:20px 0 15px;gap:14px}.bar{margin-top:13px}.shell{border-radius:12px}.bar .tools{gap:3px}h1{margin:4px 0 8px;font-size:34px}.note{font-size:14px}#editor{margin-top:12px;padding-top:12px;gap:9px}.sectionName{font-size:21px}.pagecount{font-size:10px}.thumb{min-width:124px}footer{display:block}footer .desktop{display:none}#dh{padding:15px 14px 10px}#contents{padding:12px 14px}.shelf{grid-template-columns:repeat(2,minmax(0,1fr))}.logos{grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}.bar button{font-size:12px}.bar .micro{font-size:10px}.bar .tools button span{display:none}.tools.small button{padding:7px 9px}label input,label select{font-size:16px}#toolbar select{max-width:43%}.empty{font-size:11px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head>
<body>
<div class="wrap">
<header><div class="brand"><svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10"/><path d="M6 10h10v2h3v20h-3v-2H6zM34 10H24v2h-3v20h3v-2h10z" fill="#f4ecd5"/><path fill="#d86932" d="M9 14h3v3H9zm4 0h3v3h-3zm-4 4h3v3H9zm15-4h7v3h-7zm0 4h7v3h-7zm0 4h4v3h-4z"/></svg>Playbook<span class="micro">The screen book</span></div>
<div class="tools topTools"><button class="quiet" id="index" title="Browse all pages" aria-label="Browse all pages"></button><button class="quiet" id="logos" title="Team logos" aria-label="Team logos"></button><button id="loop" class="solid" title="Watch the loop" aria-label="Watch the loop"></button></div></header>
<nav id="tabs" aria-label="Chapters"></nav>
<main>
<div id="spread">
<figure>
<div id="case" class="shell"><canvas id="panel" width="1280" height="640" aria-label="Screen preview"></canvas><div id="empty" hidden class="empty"></div></div>
<div class="split bar"><div class="micro" id="stats"></div><div class="tools"><button id="pause" class="quiet" aria-label="Pause motion"></button><button id="led" class="quiet" title="Switch pixel style" aria-label="Switch pixel style"></button><button class="quiet" id="zoom" title="Enlarge screen" aria-label="Enlarge screen"></button></div></div>
</figure>
<article>
<div class="split"><span class="kicker" id="chapter"></span><span class="micro pagecount" id="folio"></span></div>
<h1 id="title" aria-live="polite"></h1>
<p id="description" class="note"></p>
<div id="editor"></div>
<div class="split" style="margin-top:10px"><span id="hint" class="micro" style="letter-spacing:0;white-space:pre-wrap"></span><button id="reset" class="quiet" style="font-size:12px;padding:5px 7px">Reset page</button></div>
</article>
</div>
<div id="railHead" class="split"><div class="row"><span class="sectionName" id="section"></span><span id="amount" class="micro"></span></div>
<div class="tools"><button id="prev" class="icon" aria-label="Previous page" title="Previous page"></button><button id="next" class="icon" aria-label="Next page" title="Next page"></button></div></div>
<div id="rail" class="rail"></div>
</main>
<footer><span>Playbook for PixBit &nbsp; / &nbsp; 64 × 32 &nbsp; / &nbsp; Sample data · Pacific time · Offline preview</span><span class="desktop"><kbd>←</kbd> <kbd>→</kbd> Turn pages &nbsp; <kbd>/</kbd> Search</span></footer>
</div>
<dialog id="dialog" aria-labelledby="dialogTitle"><div id="dh"><div class="split"><h2 id="dialogTitle"></h2><button id="exit" class="icon" aria-label="Close"></button></div><div id="toolbar"></div></div><div id="contents"></div></dialog>
<script>
'use strict';
/*CODE*/
</script></body></html>

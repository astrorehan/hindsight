import { theme } from './theme'
import { pageAssets as art } from './page-assets'

export const css = `
${theme}
@font-face{font-family:Bricolage;src:url("${art.display.path}") format("truetype");font-weight:800;font-display:swap}
@font-face{font-family:"DM Sans";src:url("${art.body.path}") format("truetype");font-weight:400;font-display:swap}
:root{
  color-scheme:dark;
  --display:800 1rem/1.05 Bricolage,system-ui,sans-serif;
  --mono:ui-monospace,"SFMono-Regular",Consolas,monospace;
  --rim:1px solid #3c4042;
  --skyline:url("${art.sky.path}");
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);font:16px/1.55 "DM Sans",system-ui,sans-serif;color:var(--text);-webkit-font-smoothing:antialiased}
h1,h2,h3,p{margin:0;text-wrap:pretty}
h1,h2,h3,.brand{font:var(--display);letter-spacing:-.025em}
h1{font-size:clamp(40px,6vw,66px)}
h2{font-size:clamp(30px,4.5vw,48px)}
h3{font-size:22px}
strong{font-weight:600}
a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:4px}
a:hover,summary:hover{color:var(--text)}
:focus-visible{outline:2px solid var(--accent);outline-offset:5px}
::selection{background:var(--accent);color:var(--onAccent)}
p,li{color:var(--textDim)}
.muted{color:var(--muted);font-size:14px}
.tag,.kicker{font:12px/1.5 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:var(--accent)}
nav,footer{width:min(1100px,calc(100% - 48px));margin-inline:auto;display:flex;align-items:center;justify-content:space-between;gap:20px}
nav{
  position:sticky;top:18px;z-index:2;margin-top:24px;padding:10px 19px;border:var(--rim);
  border-radius:100px;background:#191b1cb8;box-shadow:0 10px 28px -10px #000b;
  backdrop-filter:saturate(140%) blur(24px);-webkit-backdrop-filter:saturate(140%) blur(24px)
}
.brand{display:inline-flex;align-items:center;gap:8px;color:var(--text);font-size:23px;text-decoration:none}
.brand img{width:35px;height:35px}
.links{display:flex;gap:24px;align-items:center}
.links a{color:var(--textDim);font-size:14px;text-decoration:none}
.links a:hover{color:var(--accent)}
.status{display:inline-flex;align-items:center;gap:9px;font-size:13px;color:var(--textDim);padding:7px 13px;border-radius:99px;border:var(--rim);background:#0d0f10a1;white-space:nowrap}
.status:before{content:"";display:block;width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 9px #efb466}
footer{margin-top:64px;padding:26px 0 42px;border-top:var(--rim);flex-wrap:wrap}
footer p{font-size:13px;color:var(--muted)}
footer p a{color:var(--textDim)}
.world{position:absolute;inset:0;z-index:-1;pointer-events:none;background:var(--skyline) center 63%/cover no-repeat}
.kicker{display:flex;align-items:center;gap:12px}
.kicker:before{content:"";height:1px;width:32px;background:currentColor}
html{scrollbar-width:none}
main :focus-visible{scroll-margin-block-start:92px}
html::-webkit-scrollbar{display:none}
#rail{position:fixed;z-index:10;right:0;top:6px;bottom:6px;width:16px;opacity:0;transition:opacity .25s}
#rail.show,#rail.drag{opacity:1}
#rail div{cursor:grab;user-select:none;padding:0 5px}
#rail div:before{content:"";display:block;height:100%;border-radius:20px;background:var(--accent);box-shadow:0 0 0 1px #0005}
#rail.drag div{cursor:grabbing}
@media(hover:hover){#rail:hover{opacity:1}#rail:hover div:before,#rail.drag div:before{background:var(--buttonLight)}}
@media(pointer:coarse){#rail{pointer-events:none;width:13px}}
@media(prefers-reduced-motion:no-preference){
  html{scroll-behavior:smooth}
  .links a:after{content:"";display:block;height:1px;background:currentColor;transform:scaleX(0);transition:transform .2s}
  .links a:hover:after{transform:scaleX(1)}
  @keyframes reveal{from{opacity:0;transform:translateY(12px)}}
}
@media(prefers-reduced-motion:reduce){#rail{transition:none}}
@media(max-width:740px){
  nav{margin-top:12px;top:10px;width:calc(100% - 28px);padding:9px 13px;gap:6px}
  .brand{font-size:20px;gap:6px}
  .brand img{width:30px;height:30px}
  .status{font-size:12px;padding:6px 10px}
  nav .links{display:none}
  footer{margin-top:40px}
}
@media(max-width:365px){.brand{font-size:18px}}
`

export const documentCss = `
.receipt,.legal-content{border:var(--rim);border-radius:26px;background:linear-gradient(150deg,#ffffff0c,transparent 80%),var(--surface);box-shadow:0 12px 30px -12px #0009}
.document{position:relative;isolation:isolate;max-width:780px;padding:76px 24px 0;margin:auto}
.document .world{inset:-84px 0 auto auto;max-width:100vw;width:680px;height:454px;opacity:.74;mask-image:linear-gradient(90deg,transparent 12%,black 85%),linear-gradient(0deg,transparent,black 45%,transparent 98%);mask-composite:intersect}
.document header{margin-bottom:30px;position:relative}
.document h1{margin:14px 0}
.document header p{max-width:410px;color:var(--textDim)}
.legal-content{padding:clamp(20px,5vw,42px)}
.legal-content p, .legal-content li{margin-top:13px}
.legal-content p:first-child{margin:0}
.legal-content h2{font-size:26px;margin-top:32px}
.legal-content ul{padding-left:20px}
.legal-content li::marker{color:var(--accent)}
.proof{max-width:650px;padding-top:57px}
.proof .world{right:0;height:380px}
.proof h1{font-size:clamp(36px,6vw,58px)}
.proof .stamp{width:90px;height:90px;position:absolute;right:6px;top:23px;display:grid;place-items:center;transform:rotate(-10deg);background:#171613d9;border-radius:50%;border:1px solid var(--accent);box-shadow:0 6px 36px #0007}
.stamp:before{content:"";position:absolute;inset:4px;border:2px dotted var(--accent);border-radius:50%}
.stamp svg{width:54%;aspect-ratio:1}
.receipt{display:flex;flex-direction:column;overflow-wrap:anywhere;position:relative;font-size:15px;background:linear-gradient(135deg,#222426ee,#17191bf5 56%),var(--surface)}
.receipt>.card,.receipt>.check,.receipt>p{padding:25px 28px}
.receipt>.card+.card,.receipt>p,.receipt>.card+.check{border-top:1px dashed #fff3;position:relative}
/* The proof script empties the receipt during the RPC lookup. Keep the loading
   layers outside the document flow as soon as the first result arrives. */
.receipt:empty{min-height:196px}
.receipt::before{content:"";position:absolute;inset:24px;opacity:0;pointer-events:none;background:
  linear-gradient(var(--bone) 0 0) 0 0/34% 12px,
  linear-gradient(var(--bone) 0 0) 0 36px/100% 38px,
  linear-gradient(var(--bone) 0 0) 0 94px/56% 14px,
  linear-gradient(var(--bone) 0 0) 0 133px/69% 14px;
  --bone:#383c3e;background-repeat:no-repeat}
.receipt:empty::before{opacity:1}
.receipt .tag{margin-bottom:10px}
.receipt h2{font-size:36px;margin-bottom:14px}
.receipt .card p{margin-bottom:12px}
.receipt .card>a{font-size:14px;display:inline-block;margin-top:5px}
.receipt .card>a:after{content:" ↗"}
.row,.reason{border:var(--rim);border-radius:14px;margin-top:8px;background:#0d0f104d}
.row{display:flex;justify-content:space-between;gap:20px;padding:10px 12px}
.k{color:var(--muted);flex-shrink:0}
.v{text-align:right;min-width:0;max-width:76%;font-variant-numeric:tabular-nums}
.mono,.receipt .card:has([class^=q-]) .v{font:14px/1.5 var(--mono)}
.mono{word-break:break-all}
.check{display:flex;gap:11px;align-items:flex-start;margin:10px 0}
.check b{border-radius:50%;width:22px;height:22px;display:grid;place-items:center;background:#ffffff0a;flex:none;font-size:13px}
.card h2+.check{padding:13px;border:1px solid currentColor;border-radius:16px;background:#0002}
.check.ok b,.q-skill,.ok b,.card h2+.ok{color:var(--good)}
.check.bad b,.q-mistake,.bad b,.card h2+.bad{color:var(--bad)}
.na b{color:var(--muted)}.q-luck{color:var(--gold)}.q-bad_beat{color:var(--beat)}
summary{color:var(--accent);cursor:pointer;padding:11px 0}
.reason{padding:0 12px}
.reason summary{color:var(--textDim)}
.reason p{margin:0 0 12px}
@media(max-width:740px){
  .document{padding:54px 17px 0}
  .document .world{height:344px;opacity:.58;mask-image:linear-gradient(90deg,transparent 23%,black),linear-gradient(0deg,transparent,black 45%,transparent 98%)}
  .document header{margin:0 4px 22px}
  .document header p{max-width:78%;font-size:15px}
  .proof .stamp{width:61px;height:61px;top:20px;right:2px}
  .receipt{font-size:14px}
  .receipt>.card,.receipt>.check,.receipt>p{padding:21px 19px}
  .receipt h2{font-size:31px}
  .row{gap:12px}
}
@media(max-width:365px){.proof .stamp{display:none}.proof header p{max-width:100%}}
@media(prefers-reduced-motion:no-preference){
  .receipt:empty::before{animation:pulse 1.4s ease-in-out 2}
  @keyframes pulse{50%{opacity:.45}}
  .receipt .card{animation:reveal .55s cubic-bezier(.2,.7,.25,1) backwards}
}
`

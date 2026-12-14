export const landingCss = `
.hero{position:relative;isolation:isolate;overflow:hidden;margin-top:-86px}
.hero-inner{width:min(1080px,calc(100% - 64px));margin:auto;display:grid;grid-template-columns:1.1fr 1fr;align-items:center;min-height:795px;padding:132px 0 72px}
.hero .world{left:calc(50% - 360px);background-size:100% 112%;background-position:center 48%;
  mask-image:linear-gradient(0deg,transparent,#000 20%,#000 86%,transparent),linear-gradient(90deg,transparent,#000 52%);mask-composite:intersect}
.hero .world:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--bg) 12%,#0d0f10be 26%,transparent 58%)}
.intro{max-width:550px;position:relative}
.hero h1{margin-top:21px;font-size:clamp(64px,7.6vw,102px);letter-spacing:-.034em;line-height:.99}
.hero h1 span{color:var(--accent)}
.intro p{margin-top:23px;font-size:clamp(17px,1.5vw,20px);max-width:430px;line-height:1.55}
.actions{display:flex;align-items:center;gap:13px;margin-top:34px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:12px;border-radius:100px;padding:0 20px;text-decoration:none;font-size:16px;font-weight:600;min-height:55px;transition:transform .2s}
main svg.icon{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.primary,.primary:hover{padding:8px 8px 8px 23px;color:var(--onAccent);background:linear-gradient(#ffe9bf,#f1ca8d 45%,#e4b571);
  border:1px solid var(--accent);box-shadow:0 6px 25px -6px #efb36555,0 3px 4px #0006}
.primary:hover{transform:translateY(-2px)}
.primary i{border-radius:100%;display:grid;place-items:center;width:37px;height:37px;background:var(--onAccent);color:var(--buttonLight)}
.secondary{color:var(--text);background:#20222588;border:1px solid #ffffff42}
.secondary:hover{background:#fff1}
.btn:active{transform:translateY(2px) scale(.975)}
@media(min-width:1450px){.hero .world{left:calc(50% - 390px);right:calc(50% - 780px);mask-image:linear-gradient(0deg,transparent,#000 20%,#000 86%,transparent),linear-gradient(90deg,transparent,#000 52%,#000 83%,transparent)}}
@media(max-width:920px){
  .hero-inner{grid-template-columns:1.1fr .9fr}
  .hero .world{left:12%}
}
@media(min-width:741px) and (max-width:850px){
  .actions{gap:9px}
  .actions .btn{font-size:14px;gap:8px;padding-inline:13px}
  .actions .primary{padding-right:7px}
}
@media(max-width:740px){
  .hero{margin-top:-66px}
  .hero-inner{grid-template-columns:1fr;width:calc(100% - 36px);text-align:center;min-height:0;gap:40px;padding:120px 0 56px}
  .hero .world{inset:auto 0 0 0;background-size:cover;background-position:50% 64%;height:690px;mask-image:linear-gradient(0deg,transparent,#000 24%,#000 78%,transparent)}
  .hero .world:before{display:none}
  .intro{margin:auto}
  .hero .kicker,.actions{justify-content:center}
  .hero .kicker:before{display:none}
  .hero h1{font-size:clamp(54px,13.8vw,76px);margin:15px 0 0;line-height:1.01}
  .intro p{margin:17px auto 0;max-width:350px;font-size:17px}
  .actions{gap:10px;margin-top:24px}
  .btn{font-size:14px;min-height:50px;padding-inline:15px}
  .primary{padding:7px 7px 7px 16px;gap:9px}
  .primary i{width:33px;height:33px}
}
@media(max-width:408px){
  .hero-inner{width:calc(100% - 26px)}
  .btn{font-size:13px;padding-inline:12px;gap:6px}
  .primary{padding:6px 6px 6px 12px}
}
@media(max-width:365px){.actions .secondary svg{display:none}.btn{font-size:12px}}
@media(max-width:365px){.hero-inner{padding-top:106px}}
button{background:none;cursor:pointer;color:inherit;font:inherit;border:0;padding:0}
.demo{position:relative;justify-self:center;text-align:center}
.demo:before,.demo:after{content:"✦";position:absolute;color:#fff4d6;text-shadow:0 0 14px #ffdea8;pointer-events:none}
.demo:before{left:-14%;top:26%;font-size:22px}
.demo:after{right:-11%;top:12%;font-size:16px}
.phone{position:relative;margin:auto;width:min(76vw,282px);background:#08090b;border:1px solid #958878;padding:7px;border-radius:41px;box-shadow:0 28px 44px -10px #000c,0 0 80px #e4b57122}
.phone:before,.phone:after{content:"";position:absolute;width:4px;height:65px;right:-5px;top:25%;border-radius:0 4px 4px 0;background:linear-gradient(#b1a28d,#393533)}
.phone:after{top:40%;height:38px}
.phone noscript img,.screen{border-radius:34px;display:block;width:100%;height:auto}
.screen{container-type:inline-size;position:relative;overflow:hidden;aspect-ratio:1/2.06;background:linear-gradient(#1b1e20,var(--bg) 45%)}
.next{position:absolute;inset:0;border-radius:inherit}
.next:focus-visible{outline-offset:-4px}
.scene{position:absolute;inset:0;padding:5.5%;display:flex;flex-direction:column;justify-content:space-between;gap:2cqw;text-align:left;font-size:4.45cqw;line-height:1.4;opacity:0;pointer-events:none;color:var(--textDim)}
.scene.on{opacity:1}
.scene b{font:var(--display);font-size:11cqw;color:var(--text)}
.scene>strong{font-size:5.5cqw;color:var(--text)}
.mast,.token,.dock,.spread,.submit,.chips span,.chips em,.levels{display:flex;align-items:center;gap:2.4cqw}
.mast,.submit{font-weight:600;color:var(--text);font-size:5cqw}
.mast img,.submit img{width:8cqw}
.sample{margin-left:auto;text-transform:uppercase;font:3.5cqw/1.8 var(--mono);letter-spacing:.04em;color:var(--accent);border:1px solid #725c3b;background:#30291f;border-radius:50px;padding:0 2.6cqw}
.panel{padding:5cqw;border:var(--rim);background:linear-gradient(140deg,#222526,var(--surface));border-radius:7cqw}
.token b{font-size:7cqw}
.token span:first-child{display:grid;place-items:center;color:var(--buttonLight);font-size:7cqw;width:12cqw;height:12cqw;border:1px solid #86673c;border-radius:33%;background:radial-gradient(at top,#86673c,#362715)}
.token svg{margin-left:auto;color:var(--accent)}
.buy .spread{margin-top:4cqw;color:var(--muted)}
.empty{height:50cqw;display:grid;place-items:center;background:var(--skyline) center 60%/cover;mask-image:linear-gradient(transparent,#000 23%,#000 75%,transparent)}
.empty img{width:38cqw}
.empty+b{font-size:6cqw;text-align:center}
.dock{font-size:4cqw;justify-content:space-around;padding:2cqw 4cqw 2cqw 2cqw;border-radius:40px}
.dock span:first-child,.submit,.levels b:nth-child(4){background:linear-gradient(var(--buttonLight),var(--accent));color:var(--onAccent)}

.dock span{display:grid;justify-items:center;gap:1cqw;padding:2cqw;border-radius:30px}
.dock span:first-child{padding-inline:4cqw;font-weight:600}
.dock svg.icon{width:6.5cqw;height:6.5cqw}

.spread,.plan{justify-content:space-between}
.chips{display:grid;gap:3cqw}
.chips span,.chips em,.submit{padding:3cqw 5cqw;border-radius:99px}
.chips span{position:relative;border:var(--rim);color:var(--muted);background:var(--surface)}
.chips em{position:absolute;inset:-1px;font-style:normal;border:1px solid var(--accent);background:#382c1c;color:var(--buttonLight)}
.levels{align-items:flex-end}
.levels b{display:grid;place-items:center;flex:1;font-size:5cqw;border-radius:3cqw;background:#58422a;height:10cqw}
.levels b:nth-child(2){height:11cqw}.levels b:nth-child(3){height:12cqw}.levels b:nth-child(4){height:13cqw}.levels b:last-child{height:14cqw;background:#242728}
.plan{display:grid;grid-template-columns:repeat(3,auto);font-size:4cqw}
.plan strong{grid-row:2;font:var(--display);font-size:5.5cqw;margin-top:2cqw}
.submit{justify-content:center;padding-block:4cqw}
.submit img{filter:brightness(.2)}
.seal,.waiting{text-align:center;color:var(--accent)}
.seal{background:radial-gradient(circle closest-side at 50% 34%,#e7be7c26,transparent)}
.seal svg{width:56cqw}
.seal b{display:block;margin:4cqw 0}
.waiting{padding:3cqw;color:var(--muted)}
.result{background:linear-gradient(#11151866,#111518 84%),linear-gradient(90deg,#0D0F10B3,transparent),var(--skyline) center/cover;border-color:#315a48}
.result img{width:27cqw}
.result .spread:first-child{color:var(--good);text-transform:uppercase;font-size:3.7cqw;letter-spacing:.05em}
.result b{display:block;text-transform:none;color:var(--good)}
.result .spread+.spread{margin-top:4cqw;padding-top:4cqw;border-top:var(--rim)}
.result span b{font-size:7cqw;margin-top:1cqw}
.result span+span b{color:var(--text)}
.plot{display:block;margin-top:3cqw;width:100%}
.plot,.spread strong{color:var(--good)}
.controls{position:relative;display:flex;align-items:center;margin:15px auto 0;padding:3px;background:#121416ed;border:var(--rim);border-radius:40px;box-shadow:0 6px 18px #0006}
.controls button{position:relative;overflow:hidden;flex:1;border-radius:24px;height:38px;font-size:13px;color:var(--muted);padding-inline:9px}
.controls .play{flex:none;background:#282a2b;width:38px}
.controls svg.icon{display:block;width:19px;stroke-width:3}
.play[aria-label^=Pause] svg+svg,.play[aria-label^=Play] svg:first-child{display:none}
.controls button:hover{color:white;background:#ffffff0f}
.controls [aria-pressed=true]{color:var(--buttonLight);background:#382c1c}
@media(prefers-reduced-motion:no-preference){
  .demo:before,.demo:after{animation:glint 4s ease-in-out infinite}
  .demo:after{animation-delay:-2s}
  .demo:not(.running):before,.demo:not(.running):after{animation-play-state:paused}
  @keyframes glint{0%,100%{opacity:.22;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}
  .intro,.demo{animation:reveal .55s ease-out backwards}
  .btn svg{transition:transform .2s}
  .btn:hover svg{transform:translateY(2px)}
  .btn[href="#grade"]:hover svg{transform:translateX(2px)}
  .scene{transition:opacity .26s}
  .controls [aria-pressed=true]:after{content:"";position:absolute;inset:auto 10px 3px;height:2px;background:var(--accent);transform-origin:left;animation:progress var(--time) linear both}
  @keyframes progress{from{transform:scaleX(0)}}
  @keyframes press{45%{transform:scale(.94)}}
  @keyframes select{from{opacity:0;transform:translateY(5px)}70%{transform:scale(1.035)}}
  @keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
  @keyframes fade{from{opacity:0}}
  .on .buy,.on .submit{animation:press .45s 2.4s}
  .on .submit{animation-delay:3.8s}
  .on .chips em{animation:select .45s .65s backwards}
  .on .chips :where(span:nth-child(2)) em{animation-delay:1.45s}
  .on .trace{stroke-dasharray:1;animation:draw 1.6s .25s ease-in-out backwards}
  .on .area,.on .seal b,.on .waiting{animation:fade .55s 1.45s backwards}
  .on .result b,.on .result img,.on .spread strong,.on .empty img{animation:select .55s .28s backwards}
  .on .spread strong{animation-delay:1.85s}
  .demo:not(.running) .scene.on *,.demo:not(.running) .controls button:after{animation-play-state:paused}
  .demo.manual .scene.on *,.demo.manual .controls button:after{animation:none}
}
@media(prefers-reduced-motion:reduce){.btn,.btn:hover,.btn:active{transition:none;transform:none}.play{display:none}}
#how{width:min(1080px,calc(100% - 48px));margin:24px auto 0;scroll-margin-top:92px}
#replay{display:flex;align-items:center;gap:8px;padding:10px 16px;color:var(--accent);font-size:14px;border:var(--rim);border-radius:50px}
#replay:hover,.options button:hover{background:#fff1}
#replay svg{width:16px}
#how ol{display:grid;grid-template-columns:repeat(3,1fr);gap:32px;padding:0;margin:36px 0 68px;list-style:none}
#how li{position:relative}
#how li svg{width:100%;height:135px;color:var(--accent);background:radial-gradient(ellipse closest-side,#e7be7c14,transparent)}
#how li+li:before{content:"✦";color:var(--accent);text-align:center;position:absolute;top:54px;left:calc(-23% - 16px);width:46%;background:linear-gradient(90deg,transparent,#775937 38%,transparent 39% 61%,#775937 62%,transparent) center/100% 1px no-repeat}
#how h3{display:flex;align-items:center;gap:12px;margin:18px 0 10px;color:var(--text)}
#how h3 span{font:13px var(--mono);color:var(--accent);border:1px solid #725c3b;background:#30291f;padding:5px 9px;border-radius:40px}
#how p{color:var(--muted)}
#how aside{display:flex;gap:14px;align-items:center;max-width:615px;margin:38px auto 0;font-size:15px}
#grade{scroll-margin-top:105px;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:36px;border:var(--rim);border-radius:32px;background:radial-gradient(ellipse at 80% 40%,#272c2d,transparent 58%),linear-gradient(140deg,#202223,#121415);padding:clamp(28px,4vw,60px)}
.experiment{max-width:406px}
.experiment h2{font-size:clamp(32px,4vw,42px);margin:12px 0 30px}
.experiment [role=group]{margin:13px 0;display:flex;gap:8px;justify-content:space-between;align-items:center}
.options{display:flex;padding:4px;border:var(--rim);background:var(--bg);border-radius:32px;width:63%}
.options button{flex:1;color:var(--textDim);font-size:15px;height:38px;border-radius:24px;transition:transform .2s}
.options [aria-pressed=true],.options [aria-pressed=true]:hover{color:var(--onAccent);background:linear-gradient(var(--buttonLight),var(--accent));font-weight:600}
.options button:active{transform:scale(.96)}
.answer{margin-top:24px;border-top:var(--rim);padding-top:22px;min-height:124px}
.answer b{font:var(--display);font-size:34px;color:var(--tone)}
.answer p{margin-top:6px}
.experiment details{color:var(--muted);font-size:14px}
.experiment summary{cursor:pointer;color:var(--accent);padding:10px 0}
.skill{--tone:var(--good);--glow:#086b50;--base:#0b3c30;top:0;left:25%}
.luck{--tone:var(--gold);--glow:#895707;--base:#4b300f;top:25%;left:0}
.bad_beat{--tone:var(--beat);--glow:#195e9b;--base:#102f55;top:25%;left:50%}
.mistake{--tone:var(--bad);--glow:#9b3939;--base:#552027;top:50%;left:25%}
.diamond{container-type:inline-size;position:relative;width:min(100%,412px);aspect-ratio:1;place-self:center;display:grid;place-items:center}
.diamond button{position:absolute;display:grid;place-content:center;gap:1cqw;width:50%;height:50%;isolation:isolate;font-size:3.3cqw;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);color:var(--textDim)}
.diamond b{font:var(--display);font-size:5.6cqw;color:var(--tone)}
.diamond button:before,.diamond button:after{content:"";position:absolute;inset:16%;z-index:-1;transform:rotate(45deg);border-radius:5cqw;background:radial-gradient(var(--glow),var(--base));border:1px solid var(--tone);opacity:.42;transition:opacity .3s}
.diamond button:after{background:none;inset:18%;opacity:0}
.diamond button:focus-visible:after{opacity:1;border:2px solid white}
.diamond button[aria-pressed=true]:before,.diamond button:hover:before{opacity:1}
.diamond button[aria-pressed=true] b:before{content:"✓";font-size:4cqw;position:absolute;top:13%;left:0;width:100%}
.diamond button.mistake[aria-pressed=true] b:before{top:auto;bottom:13%}
.diamond img{position:relative;background:var(--bg);border:1px solid var(--accent);border-radius:50%;width:15%;padding:2cqw}
@media(prefers-reduced-motion:no-preference){
  .draw li{--delay:calc(var(--i)*1.15s)}
  .draw .ink{stroke-dasharray:1;animation:draw .9s var(--delay) ease-out backwards}
  .draw .pop,.draw li+li:before{animation:select .44s calc(var(--delay) + .7s) backwards;transform-origin:center;transform-box:fill-box}
  .draw li+li:before{animation-delay:calc(var(--delay) - .2s)}
  .diamond button[aria-pressed=true]{animation:select .32s}
}
@media(prefers-reduced-motion:reduce){
  #replay{display:none}
  .diamond button:before,.diamond button:after,.options button{transition:none}
  .options button:active{transform:none}
}
@media(max-width:900px){
  #how ol{gap:20px}
  #how li+li:before{left:calc(-16% - 10px);width:32%}
  #how h3{font-size:19px;gap:8px}
  .experiment [role=group]{font-size:14px}
  .options button{font-size:13px}
}
@media(max-width:740px){
  #how{width:min(calc(100% - 32px),490px);scroll-margin-top:76px}
  #replay{padding:9px 12px;font-size:13px}
  #how ol{grid-template-columns:1fr;gap:28px;margin:36px 0 56px;padding:0 4px}
  #how li{padding-left:29%}
  #how li svg{position:absolute;left:-4%;top:calc(50% - 45px);width:36%;height:90px}
  #how li+li:before{display:none}
  #how h3{margin:0 0 8px}
  #how h3 span{font-size:11px;padding:4px 7px}
  #how p{font-size:15px}
  #how aside{align-items:flex-start;margin-top:26px}
  .demo{display:flex;flex-direction:column;gap:16px}
  .controls{order:-1;margin:0}
  #grade{scroll-margin-top:78px;grid-template-columns:1fr;gap:14px;padding:24px 18px}
  .experiment{margin:auto;width:100%}
  .experiment h2{margin-bottom:20px}
  .options{width:65%}
  .answer{margin-top:20px;padding-top:16px;min-height:112px}
  .diamond{max-width:330px}
}
@media(max-width:360px){
  .experiment [role=group]{display:block}
  .options{width:100%;margin-top:4px}
  #how h3{font-size:17px}
  .controls button{padding-inline:6px}
}
`

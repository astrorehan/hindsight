import { CLUSTER_NAME } from '../../shared/cluster'
import { QUADRANT_COPY, REASON_BY_ID } from '../../shared/reasons'
import { config } from './config'
import { decideQuadrant } from './engine/path'
import { pageAssets as art } from './page-assets'

export function icon(d: string) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
}

const mark = `<img src="${art.mark.path}" alt="">`
const pip = `<img src="${art.pip.path}" alt="">`
const example = '<span class="sample">Example</span>'
const token = `<div class="token"><span>✦</span><b>$PIP</b> ${example}</div>`
const reasons = ['holders_growing', 'momentum'].map(id => REASON_BY_ID[id].label)
const chart = 'M2 78l8 -5 5 4 7 -12 8 14 9 -8 6 5 6 -16 6 5 6 -3 5 4 7 -22 8 6 7 -18 5 7 5 -2 9 12 6 -8 5 3 6 -6 6 5 6 -23 7 6 4 -14 7 6 9 -10 7 12 6 -1 6 8 6 -12 6 5 5 -4 7 2 8 -9 8 4'
const pricePlot = `<svg class="plot" viewBox="0 0 232 110" fill="none" aria-hidden="true">
  <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
  <path stroke="currentColor" opacity=".36" stroke-dasharray="3 4" d="M0 18H232M0 78H232M0 108H232"/>
  <path class="area" d="${chart}V110H2Z" fill="url(#area)"/>
  <path class="trace" pathLength="1" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="${chart}"/>
</svg>`
const plan = `<div class="plan panel">Target <strong>+50%</strong> Stop <strong>−25%</strong> Horizon <strong>4h</strong></div>`

const dock = [
  ['Journal', 'M5 5q0-2 2-2h12v18H7q-2 0-2-2ZM5 17h14M9 8h6m-6 4h3'],
  ['Report', 'M3 20h18M6 16V9m6 7V4m6 12v-5'],
  ['Insights', 'M10 3Q10 11 2 12Q10 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6m-3-3h6'],
  ['Profile', 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 1 1 16 0Z'],
].map(([label, path]) => `<span>${icon(path)}${label}</span>`).join('')

const scenes: [name: string, seconds: number, description: string, content: string][] = [
  ['Buy', 3.4, 'An example $PIP buy at $0.0100.',
    `<div class="mast">${mark} Hindsight ${example}</div>
    <b>Journal</b>
    <strong>Unlogged buys</strong>
    <div class="buy panel"><div class="token"><span>✦</span><b>$PIP</b>${icon('M9 6l6 6-6 6')}</div>
    <div class="spread">Just now <span>at $0.0100</span></div></div>
    <div class="empty">${pip}</div><b>No live theses</b>
    <div class="dock panel">${dock}</div>`],
  ['Thesis', 4.6, 'Holders are growing and volume is ramping. Target +50%, stop −25%, horizon 4 hours.',
    `<div class="mast">${mark} Why are you buying?</div>${token}
    <strong>Reasons</strong>
    <div class="chips">${reasons.map(r => `<span>+ &nbsp;${r}<em>✓ &nbsp;${r}</em></span>`).join('')}<span>+ &nbsp;Buying the dip</span></div>
    <strong>Conviction</strong>
    <div class="levels"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b></div>
    ${plan}<div class="submit">${mark} Seal on Solana ${icon('M4 12h16m-6-6 6 6-6 6')}</div>`],
  ['Seal', 3.8, `The example thesis is sealed on ${CLUSTER_NAME[config.sealCluster]}.`,
    `<div class="mast">${mark} Sealed thesis</div>${token}
    <div class="seal"><svg viewBox="0 0 120 120" fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="53" stroke-dasharray="1 4"/>
      <circle class="trace" pathLength="1" cx="60" cy="60" r="47" stroke-width="2"/>
      <path d="M48 55V45a12 12 0 0 1 24 0v10M41 55h38v29H41z" stroke-width="3" stroke-linejoin="round"/>
      <path class="trace" pathLength="1" d="M53 69l5 5 10-10" stroke-width="3" stroke-linecap="round"/>
    </svg><b>Sealed</b>${CLUSTER_NAME[config.sealCluster]}</div>
    ${plan}<div class="waiting">Waiting for the horizon</div>`],
  ['Grade', 5.5, 'Skill. The plan returned +50% and both reasons held.',
    `<div class="mast">${mark} Sealed thesis</div>${token}
    <div class="result panel"><div class="spread"><div>Hindsight says<b>Skill</b></div>${pip}</div>
    <div class="spread"><span>Plan return<b>+50%</b></span><span>Reasons held<b>100%</b></span></div></div>
    <div class="panel"><div class="spread">Price since entry <span>4h</span></div>${pricePlot}</div>
    ${reasons.map(r => `<div class="spread">${r}<strong>✓ Held</strong></div>`).join('')}`],
]

export const phone = `<div class="demo" role="group" aria-label="Hindsight app walkthrough">
  <div class="phone">
    <div class="screen">
      ${scenes.map(([,,, scene]) => `<div class="scene" aria-hidden="true">${scene}</div>`).join('')}
      <button class="next" aria-label="Show next example screen"></button>
    </div>
    <noscript><style>.screen,.controls,#replay,#grade,[href="#grade"]{display:none!important}</style>${example}<img width="660" height="1429" src="${art.phone.path}" alt="Example of a graded thesis showing plan return, reasons held and price since entry"></noscript>
  </div>
  <div class="controls">
    <button class="play" aria-label="Pause preview">${icon('M9 6v12m6-12v12')}${icon('M7 5v14l11-7Z')}</button>
    ${scenes.map(([name, seconds, description]) => `<button aria-label="Show ${name.toLowerCase()} example" data-description="${description}" style="--time:${seconds}s">${name}</button>`).join('')}
  </div>
</div>`

// Each drawing is complete without animation. The dashed paths draw once on entry.
const chapters = [
  ['Write your thesis', 'Pick a buy or a paper trade. Choose up to three reasons, a target, a stop and a time limit.', `
    <rect x="55" y="17" width="124" height="88" rx="16" fill="#202223"/>
    <path stroke="#8e9291" d="M98 42h49M98 61h38M98 80h28"/>
    <path class="ink" pathLength="1" d="M72 41l4 4 8-9M72 60l4 4 8-9M72 79l4 4 8-9"/>
    <path class="pop" fill="#493923" d="M143 92l8-18 43-43q10-5 14 8l-44 45-21 8Zm8-18 13 10m19-42 14 9"/>`],
  ['Seal it on Solana', `You sign. Hindsight pays the ${config.sealCluster} fee. Your thesis hash goes on-chain. Your notes stay on your phone.`, `
    <circle cx="120" cy="61" r="54" stroke-dasharray="1 6"/>
    <circle cx="120" cy="61" r="44" fill="#30291f" stroke="#8e704a"/>
    <path class="ink" pathLength="1" d="M106 56V44a14 14 0 0 1 28 0v12"/>
    <g class="pop"><rect x="95" y="54" width="50" height="35" rx="9" fill="#493923"/>
    <image href="${art.mark.path}" x="106" y="57" width="28" height="28"/></g>`],
  ['See what held up', 'CoinGecko data checks your reasons and your plan return separately. A winning trade can still be luck.', `
    <path stroke="#ffffff40" stroke-dasharray="2 5" d="M31 38H197M31 64H197M31 90H197"/>
    <path stroke="var(--good)" stroke-width="2.5" class="ink" pathLength="1" d="M31 87l16-13 12 6 22-29 12 12 6-6 12 11 18-31 13 15 32-34"/>
    <g class="pop" stroke="var(--good)"><circle cx="181" cy="74" r="26" fill="#153b30"/>
    <path stroke-width="3" d="M170 74l8 8 15-16"/></g>`],
]
const facets = [
  ['skill', 'Held · Won'], ['luck', 'Failed · Won'],
  ['bad_beat', 'Held · Lost'], ['mistake', 'Failed · Lost'],
]

// Precompute both plan outcomes for each possible score. No second grading rule in the browser.
const counts = [0, 1, 2].map(held =>
  `<button value="${held}" data-win="${decideQuadrant(held / 2, true)}" data-loss="${decideQuadrant(held / 2, false)}" aria-pressed="${held === 0}">${held} of 2</button>`
).join('')

export const how = `<section id="how">
  <div class="spread"><h2>How it works</h2>
    <button id="replay" aria-label="Replay steps">${icon('M3 4v7h7M3 11a9 9 0 1 1 2 7')} Replay</button></div>
  <ol>${chapters.map(([title, copy, art], i) => `<li style="--i:${i}">
    <svg viewBox="0 0 240 122" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art}</svg>
    <h3><span>0${i+1}</span>${title}</h3><p>${copy}</p></li>`).join('')}</ol>
  <section id="grade" aria-label="Try grading an example">
    <div class="experiment">
      <div class="kicker">$PIP · Example</div>
      <h2>Grade the trade</h2>
      <div role="group" aria-label="Plan return">Plan return
        <div class="options"><button aria-pressed="true" value="win">+50%</button><button aria-pressed="false" value="loss">−25%</button></div>
      </div>
      <div role="group" aria-label="Reasons held">Reasons held
        <div class="options">${counts}</div>
      </div>
      <div class="answer luck" role="status" aria-atomic="true"><b>Luck</b><p>${QUADRANT_COPY.luck.line}</p></div>
      <details><summary>How is it scored?</summary>At least half of the checked reasons must hold. The score is held ÷ (held + failed). Unverifiable reasons and missing data don’t count. If none can be checked, the result is unverified.</details>
    </div>
    <div class="diamond" role="group" aria-label="Explore verdicts">
      ${facets.map(([id, caption]) => `<button class="${id}" value="${id}" data-line="${QUADRANT_COPY[id].line}" aria-pressed="${id === 'luck'}"><b>${QUADRANT_COPY[id].title}</b>${caption}</button>`).join('')}
      ${mark}
    </div>
  </section>
  <aside><img src="${art.pip.path}" width="64" height="64" loading="lazy" alt=""><p>Demo wallet buys and theses written more than 15 minutes after entry get a grade, but don’t count toward your skill stats.</p></aside>
</section>`

export const landingScript = `<script>
(()=>{
  const find=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const select=(group,choice)=>group.forEach(b=>b.setAttribute('aria-pressed',b===choice));
  const demo=find('.demo'), screen=find('.next'), play=find('.play');
  const scenes=all('.scene'), steps=all('.controls button:not(.play)');
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  let current, visible=false, paused=false;
  function sync(){
    demo.classList.toggle('running',visible&&!document.hidden&&!paused&&!quiet.matches);
    play.setAttribute('aria-label',paused?'Play preview':'Pause preview');
  }
  function show(index,manual=false){
    current=index;
    demo.classList.toggle('manual',manual);
    scenes.forEach((scene,i)=>scene.classList.toggle('on',i===index));
    select(steps,steps[index]);
    screen.setAttribute('aria-label',steps[index].dataset.description+' Show next example screen.');
    paused=manual;
    sync();
  }
  function reset(){show(quiet.matches?steps.length-1:0)}
  reset();
  quiet.addEventListener('change',reset);
  steps.forEach((b,i)=>b.onclick=()=>show(i,true));
  screen.onclick=()=>show((current+1)%steps.length,true);
  play.onclick=()=>{
    paused=!paused;
    demo.classList.remove('manual');
    sync();
  };
  // The progress stroke is the clock, so pausing also preserves the remaining time.
  demo.onanimationend=e=>{
    if(!paused&&!quiet.matches&&e.animationName==='progress'&&e.target===steps[current])show((current+1)%steps.length);
  };
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(find('.screen'));
  document.addEventListener('visibilitychange',sync);

  const drawings=find('#how ol');
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    drawings.classList.add('draw');
    observer.disconnect();
  });
  observer.observe(drawings);
  find('#replay').onclick=()=>{
    drawings.classList.remove('draw');
    requestAnimationFrame(()=>requestAnimationFrame(()=>drawings.classList.add('draw')));
  };

  const [returns,held]=all('#grade .options').map(o=>[...o.children]);
  const tiles=all('.diamond button'), answer=find('.answer');
  let plan=returns[0], count=held[0];
  function grade(){
    const id=count.dataset[plan.value], tile=tiles.find(b=>b.value===id);
    select(returns,plan);
    select(held,count);
    select(tiles,tile);
    answer.className='answer '+id;
    answer.querySelector('b').textContent=tile.querySelector('b').textContent;
    answer.querySelector('p').textContent=count.value==='1'
      ? (plan.value==='win'?'Half your reasons held and the plan made money.':'Half your reasons held. The plan still lost money.')
      : tile.dataset.line;
  }
  returns.forEach(b=>b.onclick=()=>{plan=b;grade()});
  held.forEach(b=>b.onclick=()=>{count=b;grade()});
  tiles.forEach(b=>b.onclick=()=>{
    plan=returns.find(p=>held.some(h=>h.dataset[p.value]===b.value));
    if(count.dataset[plan.value]!==b.value)count=held.findLast(h=>h.dataset[plan.value]===b.value);
    grade();
  });
})();
</script>`

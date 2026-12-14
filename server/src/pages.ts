// Tiny public pages: landing (also the dapp identity URI used by Seeker Connect), privacy and terms.
import { CLUSTER_NAME, explorerTxUrl, PUBLIC_RPC } from '../../shared/cluster'
import type { SealCluster } from '../../shared/types'
import { config } from './config'
import { css, documentCss } from './page-styles'
import { landingCss } from './landing-styles'
import { how, icon, landingScript, phone } from './landing-demo'
import { scrollbar } from './scrollbar'
import { pageAssets as art } from './page-assets'

const mark = `<img src="${art.mark.path}" width="35" height="35" alt="">`

function page(title: string, body: string, cluster: SealCluster = config.sealCluster, styles = documentCss): string {
  const links = `<div class="links"><a href="/privacy">Privacy</a><a href="/terms">Terms</a>${
    config.repoUrl ? `<a href="${config.repoUrl}">GitHub ↗</a>` : ''
  }</div>`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="theme-color" content="#0D0F10">
<link rel="preload" as="font" href="${art.display.path}" type="font/ttf" crossorigin>
<link rel="preload" as="font" href="${art.body.path}" type="font/ttf" crossorigin>
<link rel="icon" href="/icon.svg"><link rel="apple-touch-icon" href="/icon.png"><meta property="og:image" content="/icon.png"><style>${css}${styles}</style></head>
<body><nav aria-label="Main">
<a class="brand" href="/" aria-label="Hindsight home">${mark}Hindsight</a>
${links}<span class="status">${CLUSTER_NAME[cluster]}</span></nav>
<main>${body}</main>
<footer><p>Data provided by <a href="https://www.coingecko.com/en/api">CoinGecko</a>. On-chain data provided by <a href="https://www.geckoterminal.com">GeckoTerminal</a>.</p>${links}</footer>
${scrollbar}</body></html>`
}

export function landingPage(): string {
  const action = config.apkUrl
    ? `<a class="btn primary" href="${config.apkUrl}">Download Android APK <i>${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}</i></a>`
    : `<a class="btn primary" href="#grade">Try the demo <i>${icon('M9 5l10 7-10 7Z')}</i></a>`
  return page(
    'Hindsight — Was it skill or luck?',
    `<section class="hero"><div class="world" aria-hidden="true"></div><div class="hero-inner">
      <div class="intro"><div class="kicker">A trading journal for Solana</div>
      <h1>Was it skill<br><span>or luck?</span></h1>
      <p>Seal why you bought before the market moves. Hindsight checks your call against CoinGecko data to see what you got right.</p>
      <div class="actions">${action}${
        config.videoUrl
          ? `<a class="btn secondary" href="${config.videoUrl}" target="_blank" rel="noopener">Watch the demo ${icon('M9 5l10 7-10 7Z')}</a>`
          : `<a class="btn secondary" href="#how">How it works ${icon('M12 4v16m-7-7 7 7 7-7')}</a>`
      }</div>
      </div>
      ${phone}
    </div></section>
    ${how}${landingScript}`,
    config.sealCluster,
    landingCss,
  )
}

function policy(title: string, content: string) {
  return page('Hindsight — ' + title, `<article class="document">
    <div class="world" aria-hidden="true"></div>
    <header><div class="kicker">Hindsight</div><h1>${title}</h1><p>Updated 13 December 2026</p></header>
    <div class="legal-content">${content}</div></article>`)
}

export function privacyPage(): string {
  return policy(
    'Privacy policy',
    `<p>Hindsight is a hackathon project. We keep as little data as possible.</p>
<h2>What stays on your phone</h2><p>Your theses (reasons, plans, notes and grades) are stored locally on your device. Uninstalling the app deletes them.</p>
<h2>What our server sees</h2><ul>
<li>Public wallet addresses you ask the app to analyze, to fetch their public trade history from the CoinGecko API. The wallet you sign in with is also checked on Solana mainnet for a Seeker Genesis Token and a .skr domain.</li>
<li>Token addresses and thesis parameters sent for grading. They are processed in memory and not stored.</li>
<li>Seal transactions. A seal puts a SHA-256 hash of your thesis and your wallet address on ${CLUSTER_NAME[config.sealCluster]}, which is public by design.</li>
<li>No request logs are kept. IP addresses are held in memory for a few minutes for rate limiting. Error logs can contain the public wallet or token address involved, and they rotate automatically (10 MB cap).</li></ul>
<p>Shared proof links carry the thesis in the URL fragment (after <code>#</code>), which browsers do not send to our server. Reminders are local notifications scheduled on your phone. We don’t use a push service.</p>
<h2>Third parties</h2><p>Market data comes from the CoinGecko API. Seal transactions are sent to ${CLUSTER_NAME[config.sealCluster]} RPC, and Seeker lookups to Solana mainnet RPC. We do not sell or share data and we use no analytics or ads.</p>
<h2>Contact</h2><p>Open an issue on the project's GitHub repository.</p>`,
  )
}

export function termsPage(): string {
  return policy(
    'Terms of use',
    `<p>Hindsight is an educational journaling tool built for the Long Tail hackathon. It is provided as is, without warranties.</p>
<ul><li>Nothing in the app is financial advice. Grades describe past trades.</li>
<li>Market data may be delayed, incomplete or wrong. Always verify before trading.</li>
<li>${config.sealCluster === 'devnet' ? 'Seals are written to Solana devnet, a test network that can be reset.' : 'Seals are written to Solana mainnet.'} They show when you sealed a thesis. They don’t establish ownership of funds.</li>
<li>Do not use the service to abuse the API or the sponsored seal relayer.</li></ul>`,
  )
}

export { ICON_SVG } from './icon-png'

/**
 * Public proof page for a shared thesis: /v/<signature>#t=<base64url thesis JSON>.
 * The fragment never reaches the server. The browser reads the seal straight from a public Solana RPC
 * (devnet unless the link says ?cluster=mainnet),
 * recomputes the SHA-256 of the canonical thesis and compares it with the on-chain memo, then asks the
 * Hindsight API to grade the thesis again from CoinGecko data.
 */
export function verifyPage(
  signature: string,
  labels: Record<string, string>,
  quadrants: Record<string, { title: string; line: string }>,
  cluster: SealCluster = 'devnet',
): string {
  const script = `
const SIG=${JSON.stringify(signature)};const RPC=${JSON.stringify(PUBLIC_RPC[cluster])};const NET=${JSON.stringify(CLUSTER_NAME[cluster])};const EXPLORER=${JSON.stringify(explorerTxUrl(signature, cluster))};const LABELS=${JSON.stringify(labels)};const QUAD=${JSON.stringify(quadrants)};
const $=(id)=>document.getElementById(id);
function el(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function canon(v){if(v===null||typeof v!=='object'){if(typeof v==='number'&&!isFinite(v))return 'null';const s=JSON.stringify(v);return s===undefined?'null':s}
if(Array.isArray(v))return '['+v.map(x=>x===undefined?'null':canon(x)).join(',')+']';
const ks=Object.keys(v).filter(k=>v[k]!==undefined).sort();return '{'+ks.map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'}
function payload(t){return canon({v:t.v,id:t.id,owner:t.owner,tradingAddress:t.tradingAddress,mode:t.mode,mint:t.mint,createdAt:t.createdAt,entry:t.entry,reasons:[...t.reasons].sort(),conviction:t.conviction,targetPct:t.targetPct,stopPct:t.stopPct,horizon:t.horizon,note:t.note,snapshot:t.snapshot})}
async function sha256hex(s){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}
function b64url(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))}
function row(k,v,cls){const r=el('div',null,'row');r.append(el('span',k,'k'),el('span',v,'v'+(cls?' '+cls:'')));return r}
function check(ok,text){const r=el('div',null,'check '+(ok?'ok':'bad'));r.append(el('b',ok?'✓':'✕'),el('span',text));return r}
const VERDICT={held:['ok','✓','Held'],failed:['bad','✕','Failed'],unverifiable:['na','–','Not checkable'],no_data:['na','…','No data']};
function verdictRow(v,title,evidence){
  const [cls,icon,label]=VERDICT[v]||VERDICT.no_data;
  const r=el('details',null,'reason '+cls);const summary=el('summary');
  summary.append(el('b',icon+' '+label),el('span',' · '+title));
  r.append(summary,el('p',evidence,'muted'));return r
}
const pct=(n)=>n==null?'—':(n>0?'+':'')+n.toFixed(1)+'%';
const usd=(n)=>n==null?'—':n>=1?'$'+n.toFixed(2):'$'+n.toPrecision(4);
async function main(){
  const out=$('out');out.textContent='';
  let t=null;const m=location.hash.match(/t=([A-Za-z0-9_-]+)/);
  if(m){try{t=JSON.parse(b64url(m[1]))}catch(e){out.append(check(false,'The thesis in this link is corrupted.'))}}
  const rpc=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTransaction',params:[SIG,{encoding:'jsonParsed',maxSupportedTransactionVersion:0,commitment:'confirmed'}]})}).then(r=>r.json()).catch(()=>null);
  const tx=rpc&&rpc.result;
  if(!tx){out.append(check(false,'Seal not found on '+NET+' (yet). Try again in a few seconds.'));return}
  const ixs=tx.transaction.message.instructions;const memoIx=ixs.find(i=>i.program==='spl-memo'&&typeof i.parsed==='string');
  const memo=memoIx?memoIx.parsed:null;const signers=tx.transaction.message.accountKeys.filter(k=>k.signer).map(k=>k.pubkey);
  const hm=memo&&memo.match(/hindsight:v1:([0-9a-f]{64})/);const blockTime=tx.blockTime?new Date(tx.blockTime*1000):null;
  const seal=el('div',null,'card');seal.append(el('div','On-chain seal','tag'));
  seal.append(row('Block time',blockTime?blockTime.toUTCString():'—'));
  const details=el('details');details.append(el('summary','Transaction details'),row('Memo',memo||'—','mono'),row('Signers',signers.join(', '),'mono'));seal.append(details);
  const a=el('a','Open in Solana Explorer');a.href=EXPLORER;a.target='_blank';seal.append(a);
  out.append(seal);
  if(!t){out.append(el('p','This link has no thesis attached, so only the seal itself is shown.','muted'));return}
  const h=await sha256hex(payload(t));const match=!!hm&&hm[1]===h;
  const owner=t.owner;const memoOwner=memo&&memo.split('|')[1];
  const ownerOk=signers.includes(owner)||memoOwner===owner;
  const card=el('div',null,'card');card.append(el('div','Thesis','tag'));
  card.append(el('h2','$'+(t.symbol||t.mint.slice(0,6))));
  card.append(check(match,match?'This thesis matches the on-chain hash.':'This thesis does NOT match the on-chain hash.'));
  if(ownerOk)details.append(row('Owner',owner,'mono'));
  card.append(check(ownerOk,ownerOk?'Signed by '+owner.slice(0,6)+'…'+owner.slice(-6):'The thesis owner did not sign this seal.'));
  if(blockTime){const d=(blockTime.getTime()-Date.parse(t.entry.time))/60000;card.append(check(d<15,'Sealed '+Math.abs(d).toFixed(1)+' min '+(d>=0?'after':'before')+' entry'))}
  card.append(row('Mode',t.mode==='paper'?'Paper thesis (no money)':t.mode==='trade'?'Real buy':'Written after the buy'));
  card.append(row('Why',t.reasons.map(r=>LABELS[r]||r).join(' · ')));
  card.append(row('Entry',usd(t.entry.priceUsd)+' at '+new Date(t.entry.time).toUTCString()));
  card.append(row('Plan','target +'+t.targetPct+'% · stop −'+t.stopPct+'% · '+t.horizon+' · conviction '+t.conviction+'/5'));
  if(t.note)card.append(el('p','“'+t.note+'”'));
  out.append(card);
  if(!match)return;
  const g=el('div',null,'card');g.append(el('div','Grade from CoinGecko data','tag'));const st=el('p','Grading…','muted');g.append(st);out.append(g);
  const res=await fetch('/api/grade',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mint:t.mint,mode:t.mode,entry:t.entry,reasons:t.reasons,targetPct:t.targetPct,stopPct:t.stopPct,horizon:t.horizon,snapshot:t.snapshot})}).then(r=>r.json()).catch(()=>null);
  const gr=res&&res.grade;if(!gr){st.textContent='Could not grade right now.';return}
  if(gr.status!=='final'){st.textContent=gr.status==='interim'?'Horizon not over yet. So far: '+pct(gr.outcome&&gr.outcome.horizonReturnPct)+' since entry.':(gr.message||'Not enough data yet.');return}
  st.remove();const q=gr.quadrant&&QUAD[gr.quadrant];
  if(q){g.append(el('h2',q.title,'q-'+gr.quadrant));g.append(el('p',q.line))}
  const o=gr.outcome;if(o){g.append(row('At horizon',pct(o.horizonReturnPct)),row('On plan',pct(o.planReturnPct)+(o.hit!=='none'?' ('+o.hit+' hit)':'')),row('Best / worst',pct(o.mfePct)+' / '+pct(o.maePct)),row('SOL same window',pct(o.benchmark.returnPct)))}
  for(const r of gr.reasons){g.append(verdictRow(r.verdict,LABELS[r.id]||r.id,r.evidence))}
}
main().catch(e=>{$('out').textContent='Something went wrong: '+e.message});`
  return page(
    'Hindsight: verify a sealed thesis',
    `<article class="document proof"><div class="world" aria-hidden="true"></div>
      <header><div class="kicker">Hindsight proof</div><h1>Seal receipt</h1>
      <div class="stamp" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="${art.mark.path}#mark"/></svg></div>
      <p>Your browser checks the thesis hash and signer directly on ${CLUSTER_NAME[cluster]}.</p></header>
      <div id="out" class="receipt" aria-live="polite"><p class="muted">Reading Solana…</p></div>
    </article>
    <script>${script}</script>`,
    cluster,
  )
}

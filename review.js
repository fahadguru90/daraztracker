/* Review tab: supplier photo next to a Daraz ad, "same product or not?". Answers wait in this browser and are dropped here once the PC has used them.
   On the Asus's own page they are saved at once (actions.py); elsewhere they are sent together through the bar of act.js. */
{
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const m=/^#key=([A-Za-z0-9]{16,64})$/.exec(location.hash);
if(m){LS.set('rvKey',m[1]);history.replaceState(null,'','#review')}
document.head.append(el('style',{textContent:`
#rvPairs{max-width:560px;margin:0 auto;padding:4px 12px 24px}#rvPairs .ans{z-index:2}
#reviewView .card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px}
#reviewView .pic{display:block;width:100%;height:min(22vh,340px);object-fit:contain;background:#fff;border-radius:8px}
#reviewView .who{font-size:13px;color:var(--mute);margin:0 0 6px}#reviewView .nm{font-size:14px;line-height:1.35;margin:6px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#reviewView .pr{font-weight:700;font-size:18px;color:var(--ink)}
#reviewView .ans{position:sticky;bottom:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;background:var(--bg);padding:8px 0 10px}
#reviewView .ans button{min-height:56px;font-weight:700;font-size:18px}
#reviewView .same{background:#00795f;color:#fff;border-color:#00795f}#reviewView .diff{background:#b42318;color:#fff;border-color:#b42318}
#reviewView .ans .sm{min-height:44px;font-size:15px;font-weight:600}
#reviewView .two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#reviewView .two button{min-height:52px;font-weight:700;font-size:17px}
#reviewView .strip{display:flex;gap:8px;overflow-x:auto}#reviewView .strip .pic{flex:0 0 62%;height:200px}
#reviewView .st{font-size:13px;color:var(--mute);text-align:center}`}));
const view=el('main',{id:'reviewView',hidden:true}),pairs=el('details',{id:'rvPairs'}),box=el('div'),sum=el('summary',{textContent:'Same product or not? Questions about single ads'});view.style.padding=0;pairs.append(sum,box);view.append(el('div',{id:'rvList'}),pairs,el('div',{id:'rvPhones'}));document.body.append(view);
const up=()=>{if(pairs.getBoundingClientRect().top<0)pairs.scrollIntoView()};pairs.addEventListener('toggle',()=>draw());
const others=()=>[document.getElementById('darazView'),document.getElementById('botView')];
const link=document.getElementById('v-review');
let R=null,queue=[],fails=0,last=null,timer=null,busy=false,note='';
let pend=LS.get('rvPend',{}),skipped=new Set(),redo=new Set();
const id=(h,l)=>h+'_'+l,key=()=>LS.get('rvKey','');
const rs=n=>'Rs '+Math.round(n).toLocaleString('en-PK'),web=u=>/^(https:\/\/|data:image\/jpeg;base64,)/.test(u||'')?u:'#';
function build(){
  for(const [h,l,a,t] of R.applied||[]){const p=pend[id(h,l)];if(p&&t>=p.t)delete pend[id(h,l)]}
  LS.set('rvPend',pend);
  queue=[];for(const it of R.items)for(const x of it.l)if(!pend[id(it.h,x.id)]&&!skipped.has(id(it.h,x.id)))queue.push([it,x]);
  // a product with a "same" already is settled
  const ok=new Set([...(R.done||[]),...Object.values(pend).filter(p=>p.a==='same').map(p=>p.item)]);
  queue=queue.filter(q=>!ok.has(q[0].h));
}
// "Needs your decision": products with a question and several ads, shown before the others
const open=e=>e.l.filter(x=>!pend[id(e.h,x.id)]||redo.has(id(e.h,x.id)));
const extras=()=>(R.extra||[]).filter(e=>!skipped.has('e'+e.h)&&open(e).length&&!e.l.some(x=>pend[id(e.h,x.id)]?.a==='same'&&!redo.has(id(e.h,x.id))));
function decide(it,x,a){
  last={it,x,extra:1};redo.delete(id(it.h,x.id));pend[id(it.h,x.id)]={item:it.h,listing:x.id,a,t:Date.now(),s:0};LS.set('rvPend',pend);
  if(!fails){note='';later()}const more=extras().includes(it);draw();if(!more)up()}
function drawExtra(it,back){
  box.append(el('p',{className:'st',textContent:`${extras().length} need${extras().length>1?'':'s'} your decision · then ${queue.length.toLocaleString()} to check`}),
    el('div',{className:'card'},el('p',{style:'font-weight:700;margin:0 0 8px',textContent:it.q||'Which of these ads is the same product?'}),
      el('p',{className:'who'},'Supplier: '+it.s+' · ',el('span',{className:'pr',textContent:rs(it.c)})),pic(it.i,'Supplier photo'),el('p',{className:'nm'},el('a',{href:web(it.u),target:'_blank',rel:'noopener',textContent:it.n}))));
  if(Act.local&&it.ph.length)box.append(el('div',{className:'card'},el('p',{className:'who',textContent:'Photos from buyers (swipe)'}),el('div',{className:'strip'},...it.ph.map(u=>pic(u,'Buyer photo')))));
  for(const x of open(it))box.append(el('div',{className:'card'},el('p',{className:'who'},'Daraz: '+x.s+' · ',el('span',{className:'pr',textContent:x.p?rs(x.p):''}),x.k?` · ${x.k.toLocaleString()} sold`:''),pic(x.i,'Daraz photo'),
    el('p',{className:'nm'},el('a',{href:web(x.u),target:'_blank',rel:'noopener',textContent:x.n})),
    el('div',{className:'two'},el('button',{className:'same',textContent:'Same',onclick:()=>decide(it,x,'same')}),el('button',{className:'diff',textContent:'Different',onclick:()=>decide(it,x,'diff')}))));
  box.append(el('div',{className:'ans'},el('button',{className:'sm',textContent:'Skip',onclick:()=>{skipped.add('e'+it.h);last=null;draw();up()}}),back),el('p',{className:'st',textContent:status()}))}
function status(){const w=Object.values(pend),un=w.filter(p=>!p.s).length;
  return note||(un?Act.local?`${un} answer${un>1?'s':''} waiting to be saved`:`${un} answer${un>1?'s':''} not used by the Asus yet`:w.length?`${w.length} answer${w.length>1?'s':''} saved, used at the next hourly run`:'')}
function pic(src,alt){const i=el('img',{className:'pic',alt,referrerPolicy:'no-referrer',src:web(src)});i.onerror=()=>{i.alt='Photo did not load: open the ad below'};return i}
function draw(){
  if(view.hidden||!pairs.open)return;box.replaceChildren();
  if(!R){box.append(el('p',{className:'st',textContent:note||'Loading…'}));return}
  const back=el('button',{className:'sm',textContent:'Undo last',disabled:!last,onclick:undo});
  const ex=extras();count();if(ex.length)return drawExtra(ex[0],back);
  if(!queue.length){box.append(el('div',{className:'card'},el('h2',{textContent:'Nothing to review right now'}),el('p',{textContent:'Products appear here when they are profitable, in stock and matched on Daraz.'})),el('div',{className:'ans'},back),el('p',{className:'st',textContent:status()}));return}
  const [it,x]=queue[0];
  box.append(
    el('p',{className:'st',textContent:`${queue.length.toLocaleString()} product${queue.length>1?'s':''} to check. Same product?`}),
    el('div',{className:'card'},el('p',{className:'who'},'Supplier: '+it.s+' · ',el('span',{className:'pr',textContent:rs(it.c)}),it.m==null?'':` · about ${it.m}% margin`),pic(it.i,'Supplier photo'),el('p',{className:'nm'},el('a',{href:web(it.u),target:'_blank',rel:'noopener',textContent:it.n}))),
    el('div',{className:'card'},el('p',{className:'who'},'Daraz: '+x.s+' · ',el('span',{className:'pr',textContent:rs(x.p)}),` · ${x.k.toLocaleString()} sold`+(x.o===2?' · Claude was not sure':x.o?' · from another price group':'')),pic(x.i,'Daraz photo'),el('p',{className:'nm'},el('a',{href:web(x.u),target:'_blank',rel:'noopener',textContent:x.n}))),
    el('div',{className:'ans'},el('button',{className:'same',textContent:'Same',onclick:()=>answer('same')}),el('button',{className:'diff',textContent:'Different',onclick:()=>answer('diff')}),
      el('button',{className:'sm',textContent:'Skip',onclick:()=>{skipped.add(id(it.h,x.id));last=null;queue.shift();draw()}}),back),
    el('p',{className:'st',textContent:status()}));
  for(const q of queue.slice(1,3))for(const s of [q[0].i,q[1].i])new Image().src=web(s);
}
function answer(a){
  const [it,x]=queue.shift();last={it,x};pend[id(it.h,x.id)]={item:it.h,listing:x.id,a,t:Date.now(),s:0};LS.set('rvPend',pend);if(!fails)note='';
  if(a==='same')queue=queue.filter(q=>q[0].h!==it.h);
  if(!fails)later();draw();up()}
// an answer that was already sent is simply replaced: the PC keeps the newest one
function undo(){if(!last)return;const {it,x,extra}=last;const k=id(it.h,x.id);if(pend[k]&&!pend[k].s)delete pend[k];else if(extra)redo.add(k);LS.set('rvPend',pend);if(!extra)queue.unshift([it,x]);last=null;draw()}
const due=()=>Object.values(pend).filter(p=>Date.now()-p.s>3600000);
// elsewhere: every answer that the Asus hasn't used yet, in one line, so that pasting once at the end is enough
function copyAll(){const w=Object.values(pend).sort((a,b)=>b.t-a.t).slice(0,60);if(!w.length)return;const r=Act.add('pairs','Ad answers: '+w.map(p=>`${p.item}/${p.listing} ${p.a==='same'?'same':'different'}`).join(', '));
  note=/^Ready/.test(r)?`${w.length} answer${w.length>1?'s':''} ready to send together, in the bar below.`:r;const s=box.querySelector('.st:last-child');if(s&&R)s.textContent=status()}
function later(){if(!Act.local)return copyAll();clearTimeout(timer);timer=setTimeout(send,due().length>=20?0:3000)}
async function send(){
  if(busy||!Act.local)return;busy=true;clearTimeout(timer);
  try{for(let d;(d=due().slice(0,40)).length;){
    const r=await Act.send('pairs',d.map(p=>`${p.item}/${p.listing}/${p.a}`).join(','));
    if(!r.ok)throw r.why;
    for(const p of d){const q=pend[id(p.item,p.listing)];if(q&&q.t===p.t)q.s=Date.now()}
    LS.set('rvPend',pend)}
    note='';fails=0}
  catch(e){const min=[1,5,15,30][Math.min(fails++,3)];note=`Not saved yet: the Asus's page did not answer. They are kept in this browser and will be tried again in ${min} min.`;timer=setTimeout(send,min*60000)}
  busy=false;const s=box.querySelector('.st:last-child');if(s&&R)s.textContent=status()}
document.addEventListener('visibilitychange',()=>{if(due().length&&!fails)send()});
async function get(){try{R=await(await fetch('review.json',{cache:'no-cache'})).json();build();count()}catch(e){note='Could not load the review list. Reload the page to try again.'}draw();if(due().length)send()}
function count(){const n=queue.length,e=R?extras().length:0;sum.textContent='Same product or not? Questions about single ads'+(e+n?` (${e+n})`:'');link.textContent='Review'+(window.rvWait?` (${window.rvWait})`:'')}
window.rvCount=count;
function show(){
  const on=location.hash==='#review';view.hidden=!on;const [d,b]=others();
  if(on){if(d)d.hidden=true;if(b)b.hidden=true;for(const a of document.querySelectorAll('.views a'))a.removeAttribute('aria-current');link.setAttribute('aria-current','page');document.title='Review';R?draw():get();scrollTo(0,0)}
  else{link.removeAttribute('aria-current');if(!b&&d){d.hidden=false;document.getElementById('v-daraz').setAttribute('aria-current','page');document.title='Daraz profit margins'}}
}
addEventListener('hashchange',()=>{const k=/^#key=([A-Za-z0-9]{16,64})$/.exec(location.hash);if(k){LS.set('rvKey',k[1]);history.replaceState(null,'','#review')}show()});
show();if(!R)get();
}

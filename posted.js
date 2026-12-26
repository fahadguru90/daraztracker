/* Products > Posted: everything that is in fkay1's Daraz shop, drafts included, with its status there (r.li, from listing.py) and, once live, its figures.
   Store and sales totals and the time of the last status check come from seller_stats.json (seller_stats.py); fkay1 wants them public.
   Used by both pages. The page calls postedTab(D, calc) after each draw; D.posted holds the products. */
(() => {
const DAY = 864e5;
const $ = id => document.getElementById(id), view = $('postedView'), link = $('v-posted'), sugg = $('v-sugg'), home = $('darazView');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), rs = n => n == null ? '-' : 'Rs ' + Math.round(n).toLocaleString('en-PK');
const web = (u, rx = /^https:\/\//) => rx.test(u || '') ? esc(u) : '', num = n => n == null ? '-' : (+n).toLocaleString('en-PK');
const when = t => { const d = new Date(t ?? NaN); return isNaN(d) ? '' : d.toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true}) };
const old = t => !(Date.now() - new Date(t ?? NaN) < DAY);
const FIG = [['views', 'Views'], ['visitors', 'Visitors'], ['cart', 'Add to cart'], ['orders', 'Orders'], ['units', 'Units sold'], ['sales', 'Sales'], ['conv', 'Conversion'], ['returns', 'Returns']];
const show1 = (k, v) => v == null ? '-' : k === 'sales' ? rs(v) : k === 'conv' ? (+v).toFixed(1).replace(/\.0$/, '') + '%' : num(v);
const STATE = {rejected: ['Rejected', 'bad'], problem: ['Problem', 'bad'], 'in review': ['In review', 'rev'], posted: ['Live', 'run'], draft: ['Draft', '']};
const WHY = {unread: 'Reason not read yet: open it on Daraz to see it.', locked: 'Daraz has locked it (QC Locked). Open it on Daraz to see why.', off: 'Switched off on Daraz, so buyers can\'t see it. Switch it on there to sell it.',
  soldout: 'Out of stock on Daraz, so nobody can buy it. Add stock there to sell it.', update: 'Buyers can see it. Daraz is still checking your last change.'};
const noOf = r => String(r.url || '').split('/').pop(), opened = new Set(), state = r => STATE[r.li?.s] ? r.li.s : 'posted';
let D = null, calc = null, S = null;
document.head.append(Object.assign(document.createElement('style'), {textContent: `
#postedView{padding:20px 16px 60px}#postedView .vals b.neg{color:var(--bad)}#postedView .p{display:grid;grid-template-columns:72px minmax(0,1fr);gap:0 12px}#postedView .p>img,#postedView .p>.nopic{width:72px;height:72px;object-fit:cover;border-radius:8px;background:var(--line)}
#postedView .perf{max-width:460px;margin-top:8px}#postedView .perf th,#postedView .perf td{padding:3px 6px 3px 0;font-size:13px;position:static;cursor:default;white-space:normal}#postedView .perf .n{text-align:right}
#postedView .pill{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:600;font-size:13px;color:#fff;background:light-dark(#5a6478,#5b6684)}#postedView .pill.run{background:light-dark(#007a63,#00806a)}#postedView .pill.bad{background:light-dark(#b42318,#c0392b)}#postedView .pill.rev{background:light-dark(#1c62b3,#2a72c4)}
#postedView .cnt{display:flex;flex-wrap:wrap;gap:8px 16px;margin:8px 0;font-size:14px}#postedView .do{margin:6px 0 2px;font-size:14px}#postedView .do .pill{margin-right:8px}#postedView .open{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
#postedView .old{color:var(--bad);font-weight:600}@media(max-width:600px){.views .wrap{overflow-x:auto}.views a{white-space:nowrap;flex:none;padding:8px 10px;min-height:44px}}`}));

const each = r => { const price = S?.items?.[noOf(r)]?.price ?? r.op, at = price && r.cost ? calc({...r, op: price}, 'op', false) : null, usual = r.dlow5 ? calc(r, 'dlow5', false) : null; return {price, at, usual, k: at || usual} };
function figures(x, one) {   // the table of 7 and 30 days, of the store or of one product; one: our profit on one sale
  if (!x || !(x['7d'] || x['30d'])) return '<p class="small">No figures from Daraz yet.</p>';
  const at = [x['7d']?.at, x['30d']?.at].filter(Boolean).sort()[0], est = one == null ? '' : `<tr><td>Estimated profit</td>${['7d', '30d'].map(d => `<td class="n">${x[d]?.units == null ? '-' : one < 0 && x[d].units ? '− ' + rs(-x[d].units * one) : rs(x[d].units * one)}</td>`).join('')}</tr>`;
  return `<table class="perf"><thead><tr><th></th><th class="n">Last 7 days</th><th class="n">Last 30 days</th></tr></thead><tbody>${FIG.map(([k, l]) =>
    `<tr><td>${l}</td><td class="n">${show1(k, x['7d']?.[k])}</td><td class="n">${show1(k, x['30d']?.[k])}</td></tr>`).join('')}${est}</tbody></table>
    <p class="small">${est ? 'Estimated profit = units sold × today\'s profit per sale; returns are not taken off. ' : ''}Read ${when(at)}.${old(at) ? ' <span class="old">Old figures.</span>' : ''}</p>`;
}
function todo(r, k, usual) {   // what fkay1 should know or do, one line
  const s = state(r), none = r.gone ? 'Oshi doesn\'t list it any more' : 'Out of stock at Oshi', loss = k?.profit < 0;
  if (s === 'draft') return !r.stock ? none + ', so don\'t post it now.' : loss ? 'Makes a loss at this price, so don\'t post it as it is.' : usual?.profit < 0 ? 'Makes a loss at the usual Daraz price. Your price is higher, so buyers may choose cheaper ads.' : r.li?.c ? 'Ready: open the draft, check it and submit it.' : r.li?.c === 0 ? 'Not finished: pictures or details are still missing.' : '';
  const out = [WHY[r.li?.w] || (s === 'in review' ? 'Daraz is checking it, usually within 24 hours. Nothing to do.' : '')];
  if (['posted', 'problem'].includes(s)) { if (!r.stock) out.push(none + ': switch it off on Daraz until it is back.'); if (loss) out.push('Makes a loss: raise the price.') }
  return out.filter(Boolean).join(' ');
}
const attention = r => ['rejected', 'problem'].includes(state(r)) || state(r) === 'posted' && (!r.stock || each(r).k?.profit < 0);
function card(r) {
  const s = S?.items?.[noOf(r)], {price, at, usual, k} = each(r), st = state(r), [name, look] = STATE[st], sold = !['draft', 'in review'].includes(st) || s;
  const pic = web(r.pic) || (/^pics\/\d+\.jpg$/.test(r.pic || '') ? esc(r.pic) : ''), li = web(r.li?.u, st === 'posted' ? /^https:\/\/(www\.)?daraz\.pk\// : /^https:\/\/sellercenter\.daraz\.pk\/apps\/product\//), id = r.shop + '|' + r.url;
  const open = {draft: 'Open the draft', posted: 'See it on Daraz'}[st] || 'Open it in Seller Center';
  return `<div class="b" data-item="${esc(id)}"><div class="p">${pic ? `<img src="${pic}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="nopic"></span>'}<div>
    <div class="t"><span><b>${esc(r.n.length > 70 ? r.n.slice(0, 68) + '…' : r.n)}</b> <small style="white-space:nowrap;color:var(--mute)">${r.sku ? esc(r.sku) : 'No SKU yet'}</small></span></div>
    <div class="do"><span class="pill ${look}">${name}</span>${todo(r, k, usual)}</div>
    <div class="vals"><span>Our price <b>${price ? rs(price) : 'not known yet'}</b></span><span>Usual Daraz price <b>${r.dlow5 ? rs(r.dlow5) : '-'}</b></span>${k ? `<span>${k.profit < 0 ? 'Loss' : 'Profit'} per sale${at ? '' : ' at the usual price'} <b class="${k.profit < 0 ? 'neg' : ''}">${rs(Math.abs(k.profit))}</b></span>` : ''}${at && usual && Math.abs(price - r.dlow5) > 1 ? `<span>${usual.profit < 0 ? 'Loss' : 'Profit'} at the usual price <b class="${usual.profit < 0 ? 'neg' : ''}">${rs(Math.abs(usual.profit))}</b></span>` : ''}<span>Oshi price <b>${r.cost ? rs(r.cost) : '-'}</b></span><span>Oshi stock <b>${!r.stock ? 'none' : r.qty != null ? num(r.qty) : 'in stock'}</b></span>${r.m > 0 && r.ver ? '' : '<span>No sure Daraz match now</span>'}</div>
    <div class="lnk">${li ? `<a class="open" href="${li}" target="_blank" rel="noopener">${open}</a>` : ''}${web(r.url) ? `<a class="open" href="${web(r.url)}" target="_blank" rel="noopener">Oshi</a>` : ''}</div>
    ${sold ? figures(s, k?.profit) : ''}${r.h ? `<button class="ph" data-h="${+r.h}">Price history</button> ` : ''}${usual ? `<button type="button" class="det" aria-expanded="${opened.has(id)}">Details</button><div class="more small"${opened.has(id) ? '' : ' hidden'}>${opened.has(id) ? itemDetails(r, usual, D) : ''}</div>` : ''}</div></div></div>`;
}
function draw() {
  if (!D) return;
  const units = r => S?.items?.[noOf(r)]?.['30d']?.units ?? -1, good = r => { const {k, usual} = each(r); return !r.stock || !k || k.profit < 0 || usual?.profit < 0 ? 2 : r.li?.c ? 0 : 1 };
  const rank = r => attention(r) ? 0 : {posted: 1, 'in review': 2, draft: 3}[state(r)];
  const a = [...(D.posted || [])].sort((x, y) => rank(x) - rank(y) || (rank(x) === 3 ? good(x) - good(y) : units(y) - units(x)) || (x.sku || '~').localeCompare(y.sku || '~')); link.textContent = `Posted (${a.length})`;
  const at = S?.fetched_at, many = s => a.filter(r => state(r) === s).length, seen = when(S?.status_at), need = a.filter(attention).length;
  const status = S?.status_out ? `<span class="old">Daraz is signed out, ${seen ? 'statuses are from ' + seen : 'so no status can be read'}</span>` : seen ? `Status checked ${seen}${old(S.status_at) ? ' <span class="old">(more than 24 hours ago)</span>' : ''}` : 'Status not checked yet';
  const lost = S?.status_lost ? `<p class="small">${S.status_lost} more ${S.status_lost > 1 ? 'items' : 'item'} on Daraz could not be matched to a product here.</p>` : '';
  const store = `<section><h2>My Daraz store</h2><p class="small">${at ? `Figures last updated ${when(at)}${old(at) ? ' <span class="old">(more than 24 hours ago)</span>' : ''}` : S?.checked_at ? `Daraz has no figures yet (checked ${when(S.checked_at)})` : 'Figures not read yet'}${S?.signed_out ? '. <span class="old">Daraz is signed out</span>' : ''}</p>${at ? figures(S.store) : ''}</section>`;
  view.innerHTML = `<section><h2>On Daraz now</h2><p class="small">${status}</p>${lost}
    <div class="cnt">${[['posted', 'Live'], ['in review', 'In review'], ['draft', many('draft') === 1 ? 'Draft' : 'Drafts'], ['rejected', 'Rejected'], ['problem', many('problem') === 1 ? 'Problem' : 'Problems']].map(([s, l]) => `<span><span class="pill ${STATE[s][1]}">${many(s)}</span> ${l}</span>`).join('')}</div>${need ? `<p class="small"><b>${need} ${need > 1 ? 'need' : 'needs'} your attention, shown first.</b></p>` : ''}
    ${a.length ? `<div class="bars">${a.map(card).join('')}</div>` : '<p>Nothing on Daraz yet</p>'}</section>${store}`;
}
async function stats() {
  try { const r = await fetch('seller_stats.json', {cache: 'no-cache'}); if (r.ok) S = await r.json(); else if (r.status === 404) S = null } catch (e) {}   // not reachable: the last figures stay
  draw();
}
view.addEventListener('click', e => { const b = e.target.closest('.det'); if (!b) return; const id = b.closest('.b').dataset.item; opened.has(id) ? opened.delete(id) : opened.add(id); draw() });
function show() {
  const on = location.hash === '#posted';
  for (const x of home.children) if (x.matches('header, main')) x.hidden = x === view ? !on : on;
  if (on) { home.hidden = false; for (const x of document.querySelectorAll('.views a')) x.removeAttribute('aria-current'); link.setAttribute('aria-current', 'page'); sugg.removeAttribute('aria-current'); $('v-daraz').setAttribute('aria-current', 'page'); document.title = 'Posted on Daraz'; stats(); scrollTo(0, 0) }
  else { link.removeAttribute('aria-current'); sugg.setAttribute('aria-current', 'page') }
}
home.addEventListener('error', e => { const i = e.target; if (i.matches?.('.sheet img, .p>img') && !i.dataset.again) { i.dataset.again = 1; setTimeout(() => { i.src = i.src }, 1500) } }, true);   // a picture refused while the PC was busy: once more
window.postedTab = (d, c) => { D = d; calc = c; draw() };
addEventListener('hashchange', show);
document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash === '#posted') stats() });
window.postedNow?.();   // the page was drawn before this file arrived
show();
})();

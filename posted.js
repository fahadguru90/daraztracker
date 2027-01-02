/* Products > Posted: everything that is in fkay1's Daraz shop, drafts included, as a spreadsheet (sheet.js): its status there (r.li, from listing.py),
   its costs and profit and, once live, its figures. Store and sales totals and the time of the last status check come from seller_stats.json
   (seller_stats.py); fkay1 wants them public. Used by both pages. The page calls postedTab(D, calc) after each draw; D.posted holds the products. */
(() => {
const DAY = 864e5;
const $ = id => document.getElementById(id), view = $('postedView'), link = $('v-posted'), sugg = $('v-sugg'), home = $('darazView');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), rs = n => n == null ? '-' : 'Rs ' + Math.round(n).toLocaleString('en-PK');
const web = (u, rx = /^https:\/\//) => rx.test(u || '') ? esc(u) : '', num = n => n == null ? '-' : (+n).toLocaleString('en-PK');
const when = t => { const d = new Date(t ?? NaN); return isNaN(d) ? '' : d.toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true}) };
const old = t => !(Date.now() - new Date(t ?? NaN) < DAY);
const FIG = [['views', 'Views'], ['visitors', 'Visitors'], ['cart', 'Add to cart'], ['orders', 'Orders'], ['units', 'Units sold'], ['sales', 'Sales'], ['conv', 'Conversion'], ['returns', 'Returns']];
const show1 = (k, v) => v == null ? '-' : k === 'sales' ? num(Math.round(v)) : k === 'conv' ? (+v).toFixed(1).replace(/\.0$/, '') + '%' : num(v);
const STATE = {rejected: ['Rejected', 'bad'], problem: ['Problem', 'bad'], 'in review': ['In review', 'rev'], posted: ['Live', 'run'], draft: ['Draft', '']};
const WHY = {unread: 'Reason not read yet: open it on Daraz to see it.', locked: 'Daraz has locked it (QC Locked). Open it on Daraz to see why.', off: 'Switched off on Daraz, so buyers can\'t see it. Switch it on there to sell it.',
  soldout: 'Out of stock on Daraz, so nobody can buy it. Add stock there to sell it.', update: 'Buyers can see it. Daraz is still checking your last change.'};
const name = s => String(s || 'Oshi').replace(' Dropshipping', ''), who = r => esc(name(r.shop));
const by = r => r.nd ? r.by : r;   // the supplier whose price and stock count; none when only Oshi has it and doesn't send it to Daraz
const noOf = r => { const u = String(r.url || ''); return r.shop === 'Oshi Dropshipping' ? u.split('/').pop() : r.shop + '|' + u.split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase() },   // the name the figures go by (listing.key)
  state = r => STATE[r.li?.s] ? r.li.s : 'posted';
const LS = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
const own = {q: '', st: '', shop: '', ...LS.get('posted-view', {})};
let D = null, calc = null, S = null, table = null;
document.head.append(Object.assign(document.createElement('style'), {textContent: `
#postedView{padding-block:20px 60px}
#postedView .pill{display:inline-block;padding:2px 10px;border-radius:999px;font-weight:600;font-size:13px;color:#fff;background:light-dark(#5a6478,#5b6684)}#postedView .pill.run{background:light-dark(#007a63,#00806a)}#postedView .pill.bad{background:light-dark(#b42318,#c0392b)}#postedView .pill.rev{background:light-dark(#1c62b3,#2a72c4)}
#postedView .cnt{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}#postedView .cnt button{font-size:14px;padding:4px 12px;display:inline-flex;gap:6px;align-items:center}
#postedView .old{color:var(--bad);font-weight:600}@media(max-width:600px){.views .wrap{overflow-x:auto}.views a{white-space:nowrap;flex:none;padding:8px 10px;min-height:44px}}`}));

const each = r => { const price = S?.items?.[noOf(r)]?.price ?? r.op, at = price && r.cost ? calc({...r, op: price}, 'op') : null, usual = calc(r); return {price, at, usual, k: at || usual} };
function cheapest(r) {   // who sells it for the least, charge and packing included
  if (!r.offers) return r.cost && !r.gone ? `${name(r.shop)}, ${r.maybe ? 'no other sure match (see Details)' : 'no other found'}` : '';
  if (r.nd && !r.by) return '';
  const b = r.offers.find(o => o.stock), less = Math.round(Sheet.fin(r) ?? 0) - (b?.total ?? 0);
  return !b ? '' : b.url === by(r).url ? name(b.shop) : `${name(b.shop)}, ${rs(b.total)}${b.cu ? ' + its charge (not known)' : ''}${r.stock && less > 0 ? `, ${rs(less)} less than ${name(r.shop)}` : ''}`;
}
function todo(r) {   // what fkay1 should know or do, one line
  const {k, usual} = r.e, s = r.st, none = r.gone ? name(r.shop) + ' doesn\'t list it any more' : r.nd && !r.by ? 'No supplier sends this to Daraz' : r.nd ? `Out of stock at ${name(r.by.shop)}, and Oshi doesn't send this one to Daraz` : 'Out of stock at ' + name(r.shop), loss = k?.profit < 0;
  if (s === 'draft') return !r.stock ? none + ', so don\'t post it now.' : loss ? 'Makes a loss at this price, so don\'t post it as it is.' : usual?.profit < 0 ? 'Makes a loss at the usual Daraz price. Your price is higher, so buyers may choose cheaper ads.' : r.li?.c ? 'Ready: open the draft, check it and submit it.' : r.li?.c === 0 ? 'Not finished: pictures or details are still missing.' : '';
  const out = [WHY[r.li?.w] || (s === 'in review' ? 'Daraz is checking it, usually within 24 hours. Nothing to do.' : '')];
  if (['posted', 'problem'].includes(s)) { if (!r.stock) out.push(none + ': switch it off on Daraz until it is back.'); if (loss) out.push('Makes a loss: raise the price.') }
  return out.filter(Boolean).join(' ');
}
const attention = r => ['rejected', 'problem'].includes(r.st) || r.st === 'posted' && (!r.stock || r.e.k?.profit < 0);
const listed = r => web(r.li?.u, r.st === 'posted' ? /^https:\/\/(www\.)?daraz\.pk\// : /^https:\/\/sellercenter\.daraz\.pk\/apps\/product\//);
const more = r => [r.nd && `Oshi doesn't send this one to Daraz (its price ${rs(r.ot ?? r.oc)})`, r.want && 'In demand', !(r.m > 0 && r.ver) && 'No sure Daraz match now', r.cu && `${name(by(r)?.shop)}'s charge not known`, r.cchk && 'Category to check', r.sq > 1 && `Priced as a pack of ${r.sq}`, r.ss === 0 && 'No sales yet on the matching ads'].filter(Boolean).join('. ');
const figure = (d, k) => r => r.s?.[d]?.[k] ?? null, est = d => r => r.s?.[d]?.units == null || !r.e.k ? null : r.s[d].units * r.e.k.profit;
const money = (k, l, v, x = {}) => ({k, l, w: 104, n: 1, f: 'num', v, h: r => { const n = v(r); return n == null ? '-' : n < 0 ? `<span class="neg">−${num(Math.round(-n))}</span>` : num(Math.round(n)) }, ...x});
const count = (k, l, v, x = {}) => ({k, l, w: 104, n: 1, f: 'num', v, h: r => num(v(r)), ...x});
const spans = [['30d', '30 days'], ['7d', '7 days']];
const quiet = r => r.st === 'draft' && !r.s;   // a draft has no figures yet: no empty lines
function cols() {
  const C = Sheet.cols, stock = r => !r.stock ? 0 : r.qty ?? null, F = {views: 'Views', visitors: 'Visitors', cart: 'In cart', orders: 'Orders', units: 'Units', sales: 'Sales Rs', conv: 'Conv.', returns: 'Returns'};
  return [C.pic, C.sku, C.n,
    {k: 'st', l: 'Status', blk: 1, f: 'set', v: r => STATE[r.st][0], h: r => `<span class="pill ${STATE[r.st][1]}">${STATE[r.st][0]}</span>`},
    {k: 'todo', l: 'Issue and what to do', s: 'Issue', blk: 1, f: 'text', v: r => r.todo},
    {k: 'li', l: 'My Daraz listing', blk: 1, csv: r => listed(r) ? r.li.u : '', h: r => { const u = listed(r); return u ? `<a href="${u}" target="_blank" rel="noopener">${{draft: 'Open the draft', posted: 'See it on Daraz'}[r.st] || 'Open in Seller Center'}</a>` : '' }},
    C.post({f: 'set', t: 'By the limits in the Rules box above Suggested'}), C.why, ...C.shops(by), C.ads, C.find,
    {k: 'sup', l: 'Supplier page', blk: 1, csv: r => [r.url, r.nd && r.by?.url].filter(Boolean).join(' '), h: r => [r, r.nd && r.by].filter(x => x && web(x.url)).map(x => `<a href="${web(x.url)}" target="_blank" rel="noopener">${who(x)} page</a>`).join(' ')},
    {k: 'shop', l: 'Supplier', s: 'Used', f: 'set', t: 'The supplier whose price is in the profit', v: r => by(r) ? name(by(r).shop) : 'None'},
    money('op', 'Our price', r => r.e.price ?? null, {s: 'Ours', t: 'The price of your draft or listing'}),
    money('usual', 'Usual Daraz price', r => r.e.usual?.price ?? r[$('basis').value] ?? null, {s: 'Usual', t: 'The price where most units sell, unless another price is picked above'}),
    money('profit', 'Profit per sale', r => r.e.k?.profit ?? null, {s: 'Profit', t: 'At our price; at the usual Daraz price when our price is not known yet'}),
    {k: 'margin', l: 'Profit %', s: 'Margin', n: 1, f: 'num', v: r => r.e.k ? r.e.k.margin * 100 : null, h: r => r.e.k ? `<span class="${r.e.k.margin < 0 ? 'neg' : ''}">${(r.e.k.margin * 100).toFixed(0)}%</span>` : '-', t: 'Profit as a share of our price'},
    money('up', 'Profit at usual price', r => r.e.usual?.profit ?? null, {s: 'At usual', t: 'Profit when you sell at the usual Daraz price'}),
    ...C.sum('Price in the sum', 'at our price'), money('fees', 'Daraz fees', r => r.w?.f ?? null, {s: 'Daraz total', t: 'Commission, payment fee, handling fee and taxes, at our price'}), ...C.comp, ...C.market, C.bar(r => r.cost ? r.e.k : null),
    {k: 'cheap', l: 'Cheapest supplier', blk: 1, f: 'text', v: cheapest, h: r => cheapest(r) ? `<span class="small">Cheapest: ${esc(cheapest(r))}</span>` : ''},
    {k: 'qty', l: 'Supplier stock', s: 'Stock', n: 1, f: 'num', v: stock, h: r => !r.stock ? '<span class="neg">none</span>' : r.qty != null ? num(r.qty) : 'in stock', csv: r => !r.stock ? 0 : r.qty ?? 'in stock'},
    {k: 'ds', l: 'Daraz stock', s: 'On Daraz', f: 'set', t: 'Only whether Daraz says it is sold out; the count there is not read', v: r => r.li?.w === 'soldout' ? 'Sold out' : r.st === 'posted' ? 'Not sold out' : '', h: r => r.li?.w === 'soldout' ? '<span class="neg">Sold out</span>' : r.st === 'posted' ? 'Not sold out' : '-'},
    ...spans.flatMap(([d, l]) => [...FIG.map(([k, t]) => ({...count(d + k, `${t}${k === 'sales' ? ' Rs' : ''}, ${l}`, figure(d, k), {s: F[k]}), h: r => quiet(r) ? undefined : show1(k, figure(d, k)(r))})), money(d + 'est', `Est. profit, ${l}`, est(d), {...(x => ({h: r => quiet(r) ? undefined : x(r)}))(money('', '', est(d)).h), s: 'Profit', t: 'An estimate: units sold × today\'s profit per sale; returns are not taken off'})]),
    {k: 'read', l: 'Figures read', s: 'Read', t: 'When Daraz\'s figures for this product were last read', v: r => r.s?.at || null, h: r => r.s?.at ? when(r.s.at) + (old(r.s.at) ? ' <span class="old">old</span>' : '') : '-', csv: r => when(r.s?.at)},
    {k: 'ck', l: 'Supplier checked', s: 'Checked', t: 'When the supplier\'s price and stock were last read', v: r => r.ck ?? null, h: r => r.ck ? new Date(r.ck * 1000).toLocaleString('en-GB', {...(Date.now() - r.ck * 1000 > 72e6 ? {day: 'numeric', month: 'short'} : {}), hour: 'numeric', minute: '2-digit', hour12: true}) : '-', csv: r => r.ck ? when(r.ck * 1000) : ''},
    {k: 'check', l: 'Check before first order', s: 'Check first', blk: 1, f: 'text', v: r => r.check || '', h: r => r.check ? `<span class="small"><b>Check first:</b> ${esc(r.check)}</span>` : ''},
    {k: 'note', l: 'Notes', blk: 1, f: 'text', v: more, h: r => more(r) ? `<span class="small">${esc(more(r))}</span>` : ''},
    {k: 'cat', l: 'Category', blk: 1, f: 'text', v: r => r.cat, h: r => `<div class="cl" title="${esc(r.cat)}">${esc(r.cat)}</div>`},
    count('ss', 'Sold on Daraz', r => r.ss ?? null, {s: 'So far', t: 'Sold so far by the ads confirmed as the same product, of all sellers'}), C.s30, C.sn, C.rough, count('m', 'Ads matched', r => r.m ?? null, {s: 'Ads', t: 'Daraz ads whose name fits'}),
    count('dem', 'Similar ads, 30 days', r => r.units30 ?? null, {s: 'Similar, 30d', t: 'Sold in 30 days by every ad with a matching name, of all sellers'}), count('demv', 'Demand score', r => r.dem ?? null, {s: 'Demand', t: '0 to 100'}),
    count('us', 'Sold per seller', r => r.us == null ? null : Math.round(r.us), {s: 'Per seller'}), count('sold', 'Sold (matches)', r => r.sold ?? null, {s: 'Similar, all', t: 'Sold so far by every matching ad'}), count('sellers', 'Sellers (matches)', r => r.sellers ?? null, {s: 'Similar', t: 'Sellers of every matching ad'}),
    C.det];
}
const G = {id: ['pic', 'sku'], name: ['n', 'ads', 'find'], st: ['st', 'todo', 'li'], post: ['post', 'why'], profit: ['profit', 'margin', 'roi', 'up'], price: ['op', 'cp', 'cg', 'cl', 'usual', 'be'], sales: ['cd', 'cn', 'cs', 's30', 'ss', 'dem', 'sold'], sell: ['sn', 'sellers', 'us', 'rough'],
  shops: ['at-Oshi', 'at-DZ', 'at-Reseller Hub', 'cheap'], room: ['low', 'room'], sum: ['cprice', 'cost', 'com', 'payf', 'hand', 'tax', 'wht', 'fees', 'costs', 'cprofit'], mine: d => [...FIG.map(([k]) => d + k), d + 'est'], cat: ['cat', 'rate', 'm', 'demv', 'check', 'note'], stock: ['shop', 'qty', 'ds', 'ck', 'read', 'sup'], end: ['bar', 'det']};
const LAYOUTS = {
  L: [{t: 'Picture', w: 62, c: G.id}, {t: 'Product and ads', w: 150, c: G.name}, {t: 'Status', w: 104, c: G.st}, {t: 'Post?', w: 84, c: [...G.post, ...G.end]}, {t: 'Profit, price', w: 103, c: [...G.profit, ...G.price]}, {t: 'My 30 days', w: 90, c: G.mine('30d')}, {t: 'My 7 days', w: 90, c: G.mine('7d')}, {t: 'All sellers', w: 108, c: [...G.sales, ...G.sell]}, {t: 'Supplier price', w: 108, c: [...G.room, ...G.shops]}, {t: 'Profit sum', w: 210, two: 1, c: G.sum}, {t: 'Category, notes', w: 116, c: G.cat}, {t: 'Supplier', w: 104, c: G.stock}],
  M: [{t: 'Picture', w: 62, c: G.id}, {t: 'Product', w: 142, c: [...G.name, ...G.cat]}, {t: 'Status', w: 100, c: [...G.st, ...G.post, ...G.end]}, {t: 'Profit, price', w: 100, c: [...G.profit, ...G.price, ...G.room, ...G.shops]}, {t: 'My sales', w: 94, c: [...G.mine('30d')]}, {t: '7 days, others', w: 112, c: [...G.mine('7d'), ...G.sales, ...G.sell]}, {t: 'Sum, supplier', w: 118, c: [...G.sum, ...G.stock]}],
  S: [{t: 'Product', c: G.id}, {t: 'Status', c: ['n', 'st', 'todo', 'li', 'post', 'why']}, {t: 'Profit', c: [...G.profit, 'op', 'usual', 'be']}, {t: 'More', rest: [{t: 'My sales, 30 days', c: G.mine('30d')}, {t: 'My sales, 7 days', c: G.mine('7d')}, {t: 'Daraz ads', c: ['ads', 'find']}, {t: 'Supplier prices', c: G.shops}, {t: 'Profit sum', c: G.sum}, {t: 'All sellers on Daraz', c: [...G.room, ...G.sales, ...G.sell]}, {t: 'Category and supplier', c: [...G.cat, ...G.stock]}, {t: '', c: G.end}]}]};
const good = r => { const {k, usual} = r.e; return !r.stock || !k || k.profit < 0 || usual?.profit < 0 ? 2 : r.li?.c ? 0 : 1 }, rank = r => attention(r) ? 0 : {posted: 1, 'in review': 2, draft: 3}[r.st];
const first = (x, y) => rank(x) - rank(y) || (rank(x) === 3 ? good(x) - good(y) : (y.s?.['30d']?.units ?? -1) - (x.s?.['30d']?.units ?? -1)) || (x.sku || '~').localeCompare(y.sku || '~');
function totals() {
  const t = {sku: 'My store', n: 'Totals of the whole store'}; for (const [d] of spans) for (const [k] of FIG) t[d + k] = show1(k, S?.store?.[d]?.[k]); t.read = S?.store?.at ? when(S.store.at) : '-'; return t;
}
const MIRROR = ['basis', 'pay', 'alt'];   // the same settings as above Suggested: a change here changes them there too
function build() {
  const like = id => $(id).closest('label').cloneNode(true).outerHTML.replace(`id="${id}"`, `data-m="${id}"`);
  view.innerHTML = `<section><h2>On Daraz now</h2><div id="p-info"></div><div class="cnt" id="p-cnt"></div>
    <div class="ctl"><label>Sort by<select id="p-sort"></select></label><button id="p-dir" type="button"></button><label>Search<input type="search" id="p-q" placeholder="name or FK number"></label><label>Supplier<select id="p-shop"></select></label>${MIRROR.map(like).join('')}</div><div id="p-bars"></div></section>`;
  const C = cols(), text = k => !C.find(c => c.k === k)?.n;
  const onSort = (k, d) => { $('p-sort').value = k; $('p-dir').hidden = k === 'first'; $('p-dir').textContent = text(k) ? d < 0 ? 'Z to A' : 'A to Z' : d < 0 ? 'High to low' : 'Low to high' };
  $('p-sort').innerHTML = '<option value="first">What needs you first</option>' + C.filter(c => c.v && c.sort !== 0).map(c => `<option value="${c.k}">${esc(c.l)}</option>`).join('');
  table = Sheet($('p-bars'), {id: 'posted', label: 'Products on Daraz', file: 'posted', cols: C, layouts: LAYOUTS, rowId: r => r.shop + '|' + r.url, sort: 'first', cmp: {first, post: (x, y, d) => (Sheet.VERDICTS.indexOf(x.j.v) - Sheet.VERDICTS.indexOf(y.j.v)) * -d || first(x, y)}, tie: first, totals, onSort,
    open: r => `<div class="t"><b>${esc(r.n)}</b></div>${itemDetails(r, r.cost ? r.e.usual : null, D)}`, empty: () => (D.posted || []).length ? 'No products match these filters.' : 'Nothing on Daraz yet',
    active: () => ['q', 'st', 'shop'].filter(k => own[k]).length, clear: () => { own.q = own.st = own.shop = ''; keep() }});
  onSort(table.state.sort, table.state.dir);
  const keep = () => { LS.set('posted-view', own); $('p-q').value = own.q; draw() };
  $('p-q').value = own.q; $('p-q').addEventListener('input', () => { own.q = $('p-q').value; LS.set('posted-view', own); table.top(); draw() });
  $('p-shop').addEventListener('change', () => { own.shop = $('p-shop').value; table.top(); keep() });
  $('p-cnt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; own.st = own.st === b.dataset.s ? '' : b.dataset.s; table.top(); keep(); $('p-cnt').querySelector(`[data-s="${b.dataset.s}"]`)?.focus() });
  $('p-sort').addEventListener('change', () => { const k = $('p-sort').value; table.sort(k, k === 'first' || !text(k) ? -1 : 1); table.top(); draw() });
  $('p-dir').onclick = () => { table.sort(table.state.sort, -table.state.dir); draw() };
  view.addEventListener('input', e => { const id = e.target.dataset.m; if (!id) return; const t = $(id); if (t.type === 'checkbox') t.checked = e.target.checked; else t.value = e.target.value; t.dispatchEvent(new Event(t.type === 'checkbox' ? 'change' : 'input', {bubbles: true})) });
}
function draw() {
  if (!D) return; if (!table) build();
  for (const id of MIRROR) { const m = view.querySelector(`[data-m="${id}"]`); if (m !== document.activeElement) { m.value = $(id).value; m.checked = $(id).checked } }
  const all = (D.posted || []).map(r => { const x = {...r, st: state(r), s: S?.items?.[noOf(r)], e: each(r)}; x.todo = todo(x); x.w = Sheet.sum(x.e.k, x.cost); x.rt = x.rate; x.be = x.e.k ? Sheet.breakEven(x.e.k, x.cost, D.fees) : null; x.j = Sheet.judge(x, x.cost ? x.e.usual : null, D.fees); return x }); link.textContent = `Posted (${all.length})`;
  const at = S?.fetched_at, many = s => all.filter(r => r.st === s).length, seen = when(S?.status_at), need = all.filter(attention).length;
  const status = S?.status_out ? `<span class="old">Daraz is signed out, ${seen ? 'statuses are from ' + seen : 'so no status can be read'}</span>` : seen ? `Status checked ${seen}${old(S.status_at) ? ' <span class="old">(more than 24 hours ago)</span>' : ''}` : 'Status not checked yet';
  const store = at ? `Store figures last updated ${when(at)}${old(at) ? ' <span class="old">(more than 24 hours ago)</span>' : ''}` : S?.checked_at ? `Daraz has no store figures yet (checked ${when(S.checked_at)})` : 'Store figures not read yet';
  $('p-info').innerHTML = `<p class="small">${status}. ${store}. Amounts are in Rs.</p>${S?.status_lost ? `<p class="small">${S.status_lost} more ${S.status_lost > 1 ? 'items' : 'item'} on Daraz could not be matched to a product here.</p>` : ''}${need ? `<p class="small"><b>${need} ${need > 1 ? 'need' : 'needs'} your attention, shown first.</b></p>` : ''}`;
  $('p-cnt').innerHTML = [['posted', 'Live'], ['in review', 'In review'], ['draft', many('draft') === 1 ? 'Draft' : 'Drafts'], ['rejected', 'Rejected'], ['problem', many('problem') === 1 ? 'Problem' : 'Problems']].map(([s, l]) => `<button type="button" data-s="${s}" aria-pressed="${own.st === s}" title="Show only these"><span class="pill ${STATE[s][1]}">${many(s)}</span> ${l}</button>`).join('');
  const shops = [...new Set(all.map(r => by(r) ? name(by(r).shop) : 'None'))].sort(), html = '<option value="">All suppliers</option>' + shops.map(s => `<option${s === own.shop ? ' selected' : ''}>${esc(s)}</option>`).join(''); if ($('p-shop').dataset.o !== html) { $('p-shop').innerHTML = html; $('p-shop').dataset.o = html }
  const q = own.q.trim().toLowerCase();
  table.draw(all.filter(r => (!own.st || r.st === own.st) && (!own.shop || (by(r) ? name(by(r).shop) : 'None') === own.shop) && (!q || [r.n, r.sku, ...(r.also || []), ...(r.offers || []).map(o => o.n)].join(' ').toLowerCase().includes(q))));
}
async function stats() {
  try { const r = await fetch('seller_stats.json', {cache: 'no-cache'}); if (r.ok) S = await r.json(); else if (r.status === 404) S = null } catch (e) {}   // not reachable: the last figures stay
  draw();
}
function show() {
  const on = location.hash === '#posted';
  for (const x of home.children) if (x.matches('header, main')) x.hidden = x === view ? !on : on;
  if (on) { home.hidden = false; for (const x of document.querySelectorAll('.views a')) x.removeAttribute('aria-current'); link.setAttribute('aria-current', 'page'); sugg.removeAttribute('aria-current'); $('v-daraz').setAttribute('aria-current', 'page'); document.title = 'Posted on Daraz'; stats(); scrollTo(0, 0) }
  else { link.removeAttribute('aria-current'); sugg.setAttribute('aria-current', 'page') }
}
home.addEventListener('error', e => { const i = e.target; if (i.matches?.('.sheet img') && !i.dataset.again) { i.dataset.again = 1; setTimeout(() => { i.src = i.src }, 1500) } }, true);   // a picture refused while the PC was busy: once more
window.postedTab = (d, c) => { D = d; calc = c; draw() };
addEventListener('hashchange', show);
document.addEventListener('visibilitychange', () => { if (!document.hidden && location.hash === '#posted') stats() });
window.postedNow?.();   // the page was drawn before this file arrived
show();
})();

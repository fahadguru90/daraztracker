{
const L = Logic, $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rs = n => (n < -.5 ? '−' : '') + 'Rs ' + Math.abs(Math.round(n || 0)).toLocaleString('en-US');
const when = t => t ? new Date(t).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true}) : '';
const dlong = s => L.day(s).toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
const local = t => { const d = new Date(t || Date.now()); return L.iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ts = v => v ? +new Date(v) : null, num = v => v === '' || v == null ? null : +v;
const skuOf = o => (o.items || []).map(i => i.sku || 'no SKU yet').join(', ');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
let db, assets, dl, orders = [], payouts = {}, products = {}, loose = [], feed = null, cfg = L.CONFIG, ready = false, drafts = {}, dlg = null, queue = [];
const files = {}; // files picked in the open form

// ---- saving ----
function toast(t) { $('toast').textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').textContent = '', 5000); }
async function save(fn, ok) {
  if (!db || !ready) { toast('Saved data has not loaded yet. Nothing was changed.'); return false; }
  try { await fn(); if (ok) toast(ok); return true; } catch (e) { toast('Not saved: ' + (e.message || 'please try again')); return false; }
}
const get = id => orders.find(o => o.id === id);
const upd = (id, d) => db.doc('orders/' + id).update(d);
const put = async (f, type) => (await assets.upload(f, {type: type || f.type})).id;
const plain = x => JSON.parse(JSON.stringify(x));

// ---- drawing ----
const cache = {};
function draw(id, html) {
  if (cache[id] === html) return; const a = document.activeElement?.id; cache[id] = html; $(id).innerHTML = html;
  for (const k in drafts) if ($(k)) $(k).value = drafts[k];
  if (a && $(id).contains($(a))) $(a).focus();
}
function row(o, m) {
  const f = m.closed, st = L.supplier(o, cfg), late = !f && ['New', 'Sent to supplier'].includes(o.status) && o.shipBy;
  const p = L.last(o.paid), g = L.last(o.recv), b = L.last(o.refunds);
  const nd = L.needs(o, cfg, payouts), lv = o.live, pd = !f && L.DONE.includes(o.status) && m.toGet > 0 ? L.groups([o], payouts, cfg).dated[0]?.date : '';
  return `<article class="o" id="o-${o.id}">${f ? '' : `<div class="need${nd.length ? ' on' : ''}"><b>${nd.length ? 'Needs you:' : 'Nothing needed from you.'}</b> ${esc(nd.length ? nd.join('. ') : pd ? 'Daraz’s payment is expected on ' + dlong(pd) : o.status === 'Shipped' ? 'On its way to the buyer' : o.supplier + ' is preparing it')}</div>`}<div><div class="big">${esc(o.items?.map(i => i.name || i.sku).join(', ') || 'No product added')}</div>
<div><b>${esc(skuOf(o))}</b> ${o.sample ? '<span class="tag">Made up</span>' : ''} ${f || o.status === 'New' ? `<span class="tag">${esc(o.status)}</span>` : ''}</div>
<div class="l">Daraz order ${esc(o.orderNo || 'number missing')} <button class="link" data-a="copy" data-v="${esc(o.orderNo)}">Copy</button></div>
${o.tracking ? `<div class="l">Tracking ${esc(o.tracking)}</div>` : ''}${late ? `<div class="${o.shipBy < Date.now() ? 'bad' : 'l'}">${o.shipBy < Date.now() ? 'Late: ship by was' : 'Ship by'} ${when(o.shipBy)}</div>` : ''}${lv ? `<div><b>Daraz: ${esc(lv.status)}</b>${lv.detail ? ', ' + esc(lv.detail) : ''} <small>${when(lv.at)}</small>${lv.steps?.length ? ` <button class="link" data-a="open" data-n="track" data-id="${o.id}">Full tracking</button>` : ''}</div>` : ''}${o.notes ? `<div class="l">${esc(o.notes)}</div>` : ''}</div>
<div><div class="l">${m.toPay ? 'To pay' : 'Paid to'} ${esc(o.supplier)}</div><div class="big">${m.noCost ? 'Cost missing' : rs(m.toPay || m.paid)}</div><div class="l">${m.noCost ? '<span class="bad">Add the cost with Edit</span>' : p ? `Paid ${when(p.at)}${p.ref ? ', ref ' + esc(p.ref) : ''} ${p.proof ? `<button class="link" data-a="proof" data-v="${esc(p.proof)}">Proof</button>` : ''} <button class="link" data-a="undo" data-id="${o.id}" data-k="paid">Undo</button>` : 'Not paid yet'}</div></div>
<div><div class="l">${g && !m.toGet ? 'Received from Daraz' : m.toGet < 0 ? 'Daraz will take back' : L.real(o) ? 'Daraz will pay' : 'Daraz should pay, estimate'}</div><div class="big">${rs(g && !m.toGet ? m.got : Math.abs(m.toGet))}</div><div class="l">${g ? `${m.toGet ? rs(m.got) + ' received' : 'Received'} ${when(g.at)} <button class="link" data-a="undo" data-id="${o.id}" data-k="recv">Undo</button>` : '<b>Not received yet</b>'}</div>
${m.toRefund ? `<div class="bad">${esc(o.supplier)} owes you ${rs(m.toRefund)}</div>` : b ? `<div class="l">${esc(o.supplier)} refunded ${rs(m.back)} on ${when(b.at)} <button class="link" data-a="undo" data-id="${o.id}" data-k="refunds">Undo</button></div>` : ''}</div>
<div><div class="l">${f ? 'Profit' : 'Expected profit'}</div><div class="big ${m.profit < 0 && !m.noCost ? 'bad' : ''}">${m.noCost ? '?' : rs(m.profit)}</div>${f && m.spent ? `<div class="l">${Math.round(m.profit / m.spent * 100)}% on ${rs(m.spent)}</div>` : ''}</div>
<div class="acts">${o.awb ? `<button data-a="pdf" data-id="${o.id}">AWB PDF</button>` : `<button data-a="attach" data-id="${o.id}">Add AWB PDF</button>`}
${o.status === 'New' ? `<button data-a="open" data-n="send" data-id="${o.id}">Send to ${esc(o.supplier)}</button>` : ''}
${m.toPay && !m.noCost ? `<button class="go" data-a="open" data-n="pay" data-id="${o.id}" data-k="paid">Mark paid</button>` : ''}
${(m.toGet || L.DEAD.includes(o.status) && !m.told) && !m.toPay ? `<button class="${L.DONE.includes(o.status) ? 'go' : ''}" data-a="open" data-n="pay" data-id="${o.id}" data-k="recv">Mark received</button>` : ''}
${m.toRefund ? `<button data-a="open" data-n="pay" data-id="${o.id}" data-k="refunds">Refund received</button>` : ''}
<select id="st-${o.id}" data-st="${o.id}" aria-label="Order status">${L.STATUS.map(s => `<option${s === o.status ? ' selected' : ''}>${s}</option>`).join('')}</select>
<button class="link" data-a="open" data-n="order" data-id="${o.id}">Edit and details</button></div></article>`;
}
const M = () => orders.map(o => ({o, m: L.money(o, cfg)}));
const line = (a, b) => `<div class="ln"><span>${a}</span>${b}</div>`;
function render() {
  if (!ready) return;
  const all = M(), open = all.filter(x => !x.m.closed), done = all.filter(x => x.m.closed), gaps = L.sum(Object.entries(payouts), ([k, p]) => L.gap(p, k, orders));
  const inv = L.sum(all, x => x.m.invested), got = L.sum(all, x => x.m.got + x.m.back) + gaps, tied = L.sum(open, x => Math.max(0, x.m.invested - x.m.got - x.m.back));
  const toPay = L.sum(open, x => x.m.toPay), toGet = L.sum(open, x => x.m.toGet), profit = L.sum(done, x => x.m.profit) + gaps, exp = L.sum(open.filter(x => !x.m.noCost), x => x.m.profit);
  draw('kpi', [['Invested capital', rs(inv), rs(tied) + ' still out'], ['To pay suppliers', rs(toPay), plural(open.filter(x => x.m.toPay).length, 'order')], ['Daraz owes you', rs(toGet), 'after fees'], ['Profit made', rs(profit), plural(done.length, 'closed sale')], ['Profit expected', rs(exp), 'from open sales']].map(k => `<div><dt>${k[0]}</dt><dd>${k[1]}</dd><small>${k[2]}</small></div>`).join(''));
  const ex = orders.filter(o => o.sample).length;
  draw('banner', ex ? `<div class="note"><span>The ${ex} orders marked “Made up” are examples so you can try the buttons. They count in the totals until you remove them.</span><button data-a="clear">Remove examples</button></div>` : '');
  const nl = open.map(x => ({...x, n: L.needs(x.o, cfg, payouts)})).filter(x => x.n.length);
  draw('needs', `<h2>${nl.length ? 'Needs you now (' + nl.length + ')' : 'Nothing needs you right now'}</h2>` + nl.map(({o, n}) => line(`<b style="white-space:normal">${esc(n.join('. '))}</b><br><small>${esc(skuOf(o))}, order ${esc(o.orderNo)}</small>`, `<button data-a="go" data-id="${o.id}">Open order</button>`)).join('') + `<p class="soft" style="margin-top:10px">${feed?.updated ? `${Date.now() - feed.updated > FEED_OLD ? '<b class="bad">Old:</b> ' : ''}Daraz status last checked ${when(feed.updated)}.${feed.note ? ' ' + esc(feed.note) : ''}` : 'Live Daraz status is not connected yet. It gets connected with your first order; until then you can set the status yourself.'}</p>`);
  // pay now
  const bySup = {}; for (const x of open) if (x.m.toPay || x.m.noCost) (bySup[x.o.supplier] ||= []).push(x);
  draw('topay', '<h2>Pay suppliers</h2>' + (Object.entries(bySup).map(([s, l]) => { const c = L.supplier({supplier: s}, cfg).cutoff; return l.map(({o, m}) => line(`${esc(skuOf(o))}<br><small>${esc(s)}, order ${esc(o.orderNo)}</small>`, `<b>${m.noCost ? 'Cost missing' : rs(m.toPay)}</b>`)).join('') + `<div class="ln tot"><span>Total to pay ${esc(s)}</span><b>${rs(L.sum(l, x => x.m.toPay))}</b></div>${c ? `<p class="soft">${esc(s)} sends the same day if you order before ${esc(c12(c))}.</p>` : ''}`; }).join('') || '<div class="ln">Nothing to pay right now.</div>'));
  // money coming
  const G = L.groups(open.map(x => x.o), payouts, cfg), ref = open.filter(x => x.m.toRefund), wait = L.sum(G.waiting, x => x.amount);
  draw('toget', '<h2>Money coming to you</h2>' + G.dated.map(g => line(`Daraz, ${dlong(g.date)}<br><small>${plural(g.list.length, 'order')}</small>`, `<b>${rs(g.total)}</b>`)).join('') + (G.waiting.length ? line(`Daraz, not delivered yet<br><small>${plural(G.waiting.length, 'order')}, date set after delivery</small>`, `<b>${rs(wait)}</b>`) : '') + ref.map(({o, m}) => line(`Refund from ${esc(o.supplier)}<br><small>${esc(skuOf(o))}</small>`, `<b>${rs(m.toRefund)}</b>`)).join('') + (toGet || ref.length ? `<div class="ln tot"><span>Total coming</span><b>${rs(toGet + L.sum(ref, x => x.m.toRefund))}</b></div>` : '<div class="ln">Nothing expected right now.</div>'));
  // lists
  const q = $('find').value.trim().toLowerCase(), hit = x => !q || [x.o.orderNo, x.o.tracking, skuOf(x.o), x.o.supplierOrderNo, ...(x.o.items || []).map(i => i.name)].join(' ').toLowerCase().includes(q);
  const sh = open.filter(hit).sort((a, b) => !!L.needs(b.o, cfg, payouts).length - !!L.needs(a.o, cfg, payouts).length || (b.o.orderedAt || 0) - (a.o.orderedAt || 0));
  $('oh').textContent = `Open sales (${open.length})`;
  draw('olist', sh.map(x => row(x.o, x.m)).join('') || `<p class="soft">${q ? 'No open sale matches your search.' : 'No open sales. Add an AWB PDF when your first order arrives.'}</p>${!q && !orders.length && window.exampleOrders ? '<button data-a="examples">Try it with examples</button>' : ''}`);
  const cs = done.sort((a, b) => ended(b.o) - ended(a.o)); draw('clist', cs.map(x => row(x.o, x.m)).join('') || '<p class="soft">A sale moves here only after you enter how much Daraz paid you.</p>');
  // payouts
  const today = L.iso(new Date()), past = Object.entries(payouts).sort((a, b) => b[0] < a[0] ? -1 : 1);
  draw('payouts', '<h2>Daraz payouts</h2><p class="soft" style="margin:6px 0 16px">Daraz pays weekly. Write what actually arrived and press Received: all orders in that payout are marked together.</p>' + (G.dated.map(g => `<div class="g"><div><div>${g.date < today ? '<b class="bad">Overdue, was due</b>' : 'Expected'} ${dlong(g.date)}</div><div class="big">${rs(g.total)}</div><small>${g.list.map(x => esc(skuOf(x.o)) + ' ' + rs(x.amount)).join(', ')}</small></div>
<div class="f"><label>Actually received<input type="number" inputmode="decimal" step="any" id="pa-${g.date}" placeholder="Rs"></label><label>Date and time<input type="datetime-local" id="pt-${g.date}"></label><button class="go" data-a="payout" data-v="${g.date}">Received</button></div></div>`).join('') || `<p>No payout has a date yet. ${G.waiting.length ? 'An order gets its payout date when you set it to Delivered.' : ''}</p>`)
    + (past.length ? '<h3 style="margin:24px 0 6px">Past payouts</h3><div class="scroll"><table><tr><th>Payout</th><th>Received on</th><th>Expected</th><th>Received</th><th>Difference</th><th></th></tr>' + past.map(([k, p]) => { const d = L.gap(p, k, orders); return `<tr><td>${dlong(p.date)}</td><td>${when(p.at)}</td><td>${rs(p.actual - d)}</td><td>${rs(p.actual)}</td><td class="${d < -.5 ? 'bad' : ''}">${rs(d)}</td><td><button class="link" data-a="unpayout" data-v="${esc(k)}">Undo</button></td></tr>`; }).join('') + '</table></div>' : ''));
  // overall
  const dspent = L.sum(done, x => x.m.spent), live = all.filter(x => x.o.status !== 'Cancelled'), ret = all.filter(x => ['Returned', 'Failed delivery'].includes(x.o.status)).length;
  const days = done.filter(x => x.o.paid?.length && x.o.recv?.length).map(x => (L.last(x.o.recv).at - x.o.paid[0].at) / 864e5);
  const tab = (h, key) => { const g = {}; for (const x of all) for (const k of key(x)) { const e = g[k.k] ||= {n: 0, i: 0, r: 0, p: 0, e: 0}; e.n += k.n; e.i += x.m.invested * k.w; e.r += (x.m.got + x.m.back) * k.w; if (x.m.closed) e.p += x.m.profit * k.w; else if (!x.m.noCost) e.e += x.m.profit * k.w; } return `<div class="scroll" style="margin-bottom:30px"><table><tr><th>${h}</th><th>${h === 'Product' ? 'Units' : 'Orders'}</th><th>Invested</th><th>Returned</th><th>Profit made</th><th>Profit expected</th></tr>${Object.entries(g).sort((a, b) => h === 'Month' ? (a[0] < b[0] ? 1 : -1) : b[1].p + b[1].e - a[1].p - a[1].e).map(([k, e]) => `<tr><td>${esc(h === 'Month' && k !== 'No date' ? L.day(k + '-01').toLocaleDateString('en-GB', {month: 'long', year: 'numeric'}) : k)}</td><td>${e.n}</td><td>${rs(e.i)}</td><td>${rs(e.r)}</td><td>${rs(e.p)}</td><td>${rs(e.e)}</td></tr>`).join('') || '<tr><td>No orders yet</td></tr>'}</table></div>`; };
  draw('overall', `<h2>Overall</h2><div class="two" style="margin:12px 0 34px"><div>${line('Invested capital, all time', `<b>${rs(inv)}</b>`)}${line('Money returned, all time', `<b>${rs(got)}</b>`)}${line('Still out with suppliers and Daraz', `<b>${rs(tied)}</b>`)}${line('Profit made on closed sales', `<b>${rs(profit)}</b>`)}${line('Profit expected from open sales', `<b>${rs(exp)}</b>`)}</div><div>${line('Return on closed sales', `<b>${dspent ? Math.round(profit / dspent * 100) + '%' : 'none yet'}</b>`)}${line('Average days until money is back', `<b>${days.length ? (L.sum(days, x => x) / days.length).toFixed(1) : 'none yet'}</b>`)}${line('Orders, without cancelled', `<b>${live.length}</b>`)}${line('Returned or failed deliveries', `<b>${ret}${live.length ? ' (' + Math.round(ret / live.length * 100) + '%)' : ''}</b>`)}${line('Payout differences', `<b class="${gaps < -.5 ? 'bad' : ''}">${rs(gaps)}</b>`)}</div></div>`
    + tab('Month', x => [{k: x.o.orderedAt ? L.iso(new Date(x.o.orderedAt)).slice(0, 7) : 'No date', n: 1, w: 1}])
    + tab('Product', x => { const s = L.sale(x.o) || 1; return (x.o.items || []).map(i => ({k: (i.sku || 'No SKU yet') + (i.name ? ', ' + i.name : ''), n: i.qty, w: L.sale(x.o) ? i.price * i.qty / s : 1 / x.o.items.length})); }));
  // daraz lines
  const wtx = orders.filter(o => L.txs(o).length), types = {}; for (const o of wtx) for (const t of L.txs(o)) types[t.type] = (types[t.type] || 0) + t.amount;
  draw('txs', (loose.length ? `<h3 class="bad" style="margin-bottom:6px">${plural(loose.length, 'line')} not matched to an order</h3><p class="soft">Add the missing order, then import the file again. Lines with no order number, such as ads, are already part of the payout differences.</p><div class="scroll" style="margin:8px 0 26px"><table><tr><th>Type</th><th>Order</th><th>Date</th><th>Amount</th></tr>${loose.slice(0, 100).map(t => `<tr><td>${esc(t.type)}</td><td>${esc(t.order || 'none')}</td><td>${esc(t.date)}</td><td>${rs(t.amount)}</td></tr>`).join('')}</table></div>` : '') + (Object.keys(types).length ? `<h3>What Daraz paid and charged, ${plural(wtx.length, 'order')}</h3><div class="scroll"><table><tr><th>Type</th><th>Total</th></tr>${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${rs(v)}</td></tr>`).join('')}</table></div>` : '<p class="soft">Nothing imported yet.</p>'));
  const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  draw('setup', `<h2>Setup</h2><div class="two" style="margin-top:14px"><div><h3>Daraz payout timing</h3><p class="soft" style="margin:6px 0 12px">Starting guess: the week closes on Sunday and money lands 5 days later. Correct it from your first Daraz statement.</p><div class="fg"><label>Payout week ends on<select id="s-end">${D.map((d, i) => `<option value="${i}"${i === cfg.cycleEnd ? ' selected' : ''}>${d}</option>`).join('')}</select></label><label>Days until money lands<input id="s-delay" type="number" value="${cfg.delay}"></label><label>Usual commission %<input id="s-com" type="number" step="any" value="${cfg.commission}"></label></div></div>
<div><h3>Suppliers</h3>${cfg.suppliers.map((s, i) => `<div class="fg" style="padding:10px 0;border-bottom:1px solid var(--rule)"><label>Name<input id="s-n${i}" value="${esc(s.name)}"></label><label>Same-day cut-off<input id="s-c${i}" type="time" value="${esc(s.cutoff)}"></label><label>Charge %<input id="s-p${i}" type="number" step="any" value="${s.pct}"></label><label>Least charge, Rs<input id="s-m${i}" type="number" value="${s.min}"></label></div>`).join('')}<div class="end"><button data-a="addsup">Add supplier</button><button class="go" data-a="setup">Save setup</button></div></div></div>`);
}
const c12 = t => { const [h, m] = t.split(':'); return (h % 12 || 12) + ':' + m + (h < 12 ? ' AM' : ' PM'); };
const ended = o => Math.max(0, ...['paid', 'recv', 'refunds'].flatMap(k => (o[k] || []).map(e => e.at)), o.statusAt?.[o.status] || 0);

// ---- forms ----
const F = (id, label, val, type = 'text', extra = '') => `<label class="${/\bw\b/.test(extra) ? 'w' : ''}">${label}<input id="${id}" type="${type}" ${type === 'number' ? 'inputmode="decimal" step="any"' : ''} value="${esc(val ?? '')}" ${extra.replace('w', '')}></label>`;
const itemRow = (n, i = {}) => `<div class="it">${F('i-sku' + n, 'SKU', i.sku, 'text', 'list=skus')}${F('i-name' + n, 'Product', i.name)}${F('i-qty' + n, 'Qty', i.qty ?? 1, 'number')}${F('i-price' + n, 'Sold for, each', i.price, 'number')}<input type="hidden" id="i-cost${n}" value="${esc(i.cost ?? '')}"></div>`;
const V = i => $(i)?.value.trim() ?? '';
const FEED_OLD = 6 * 36e5;
const forms = {
  order({id, awb, rows}) {
    const o = id ? get(id) : {supplier: cfg.suppliers[0].name, status: 'New', orderedAt: Date.now(), ...(awb || {}), items: (awb?.skus || []).map(s => ({sku: s, qty: 1, ...known(s)}))};
    const items = o.items?.length ? o.items : [{}], f = id ? L.fees(o, cfg) : null, n = Math.max(rows || 0, items.length); dlg.args.rows = n;
    return `<h2>${id ? 'Order ' + esc(o.orderNo) : 'New order'}</h2>${awb ? `<p class="soft" style="margin-bottom:12px">${awb.orderNo || awb.tracking || awb.skus.length ? 'Filled from the PDF. Check it before you save.' : 'The details could not be read from this PDF, so please type them. The PDF will still be saved.'}</p>` : ''}
<div class="fg">${F('f-no', 'Daraz order number', o.orderNo)}${F('f-tr', 'Tracking number', o.tracking)}${F('f-at', 'Order date and time', o.orderedAt ? local(o.orderedAt) : '', 'datetime-local')}${F('f-by', 'Ship by', o.shipBy ? local(o.shipBy) : '', 'datetime-local')}
<label>Supplier<select id="f-sup">${[...new Set([...cfg.suppliers.map(s => s.name), o.supplier])].map(s => `<option${s === o.supplier ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>${F('f-sno', 'Supplier’s order number', o.supplierOrderNo)}
<datalist id="skus">${Object.keys(products).map(k => `<option value="${esc(k)}">${esc(products[k].name)}</option>`).join('')}</datalist>${Array.from({length: n}, (_, i) => itemRow(i, items[i])).join('')}<div class="w"><button class="link" type="button" data-a="additem">Add another product</button></div>
${F('f-com', 'Daraz commission %', o.commission ?? '', 'number', `placeholder=${cfg.commission}`)}${F('f-ch', 'Final price to pay, charges included', o.charge != null ? L.due(o, cfg) : '', 'number', `placeholder=${L.cost(o) ? L.due(o, cfg) : 'automatic'}`)}${F('f-ot', 'Other costs, packing etc.', o.other ?? '', 'number')}${F('f-net', 'Daraz pays, if you know it', o.darazNet ?? '', 'number', 'placeholder=estimated')}${F('f-on', 'Payout date, if you know it', o.payOn ?? '', 'date')}
${L.DEAD.includes(o.status) ? F('f-dc', 'Daraz charges for this return', o.darazCharges, 'number') + F('f-rf', 'Refund the supplier owes you', o.supplierRefund, 'number') : ''}<label class="w">Notes<textarea id="f-nt" rows="2">${esc(o.notes || '')}</textarea></label></div>
${id ? `<h3 style="margin:18px 0 4px">${L.real(o) ? 'Daraz transactions' : 'Daraz fees, estimate'}</h3>${line('Sale', `<b>${rs(L.sale(o))}</b>`)}${L.txs(o).length ? L.txs(o).map(t => line(esc(t.type) + (t.date ? ` <small>${esc(t.date)}</small>` : ''), `<b>${rs(t.amount)}</b>`)).join('') : Object.entries(f).map(([k, v]) => line(k, `<b>${rs(-v)}</b>`)).join('')}${line('Daraz pays', `<b>${rs(L.net(o, cfg))}</b>`)}
<p class="soft" style="margin-top:10px">${L.STATUS.filter(s => o.statusAt?.[s]).map(s => s + ' ' + when(o.statusAt[s])).join(', ')}</p>` : ''}
<div class="end">${id ? `<button type="button" data-a="open" data-n="del" data-id="${id}">Delete order</button>${o.awb ? `<button type="button" data-a="attach" data-id="${id}">Replace PDF</button>` : ''}` : ''}<button type="button" data-a="close">Cancel</button><button class="go">Save order</button></div>`;
  },
  pay({id, k}) {
    const o = get(id), m = L.money(o, cfg), amt = {paid: m.toPay, recv: m.toGet, refunds: m.toRefund}[k];
    return `<h2>${{paid: 'Paid ' + esc(o.supplier), recv: 'Received from Daraz', refunds: 'Refund from ' + esc(o.supplier)}[k]}</h2><p style="margin-bottom:12px">${esc(skuOf(o))}, order ${esc(o.orderNo)}. Expected ${rs(amt)}.</p><div class="fg">${F('p-am', k === 'recv' ? 'How much did Daraz pay you?' : 'Amount', k === 'recv' ? '' : amt, 'number', 'required')}${F('p-at', 'Date and time', local(), 'datetime-local', 'required')}${F('p-ref', 'Reference, if any', '', 'text')}${k === 'paid' && assets ? '<label>Payment screenshot, if any<input id="p-pf" type="file" accept="image/*,application/pdf"></label>' : ''}</div><div class="end"><button type="button" data-a="close">Cancel</button><button class="go">Save</button></div>`;
  },
  send({id}) {
    const o = get(id), s = L.supplier(o, cfg), m = L.money(o, cfg), c = (t, v) => line(`${t}<br><b>${esc(v || 'missing')}</b>`, v ? `<button type="button" data-a="copy" data-v="${esc(v)}">Copy</button>` : '');
    return `<h2>Send to ${esc(o.supplier)}</h2>${c('Daraz order number', o.orderNo)}${c('Tracking number', o.tracking)}${line('AWB PDF', o.awb ? `<button type="button" data-a="savepdf" data-id="${id}">Save PDF</button>` : '<span class="bad">Not added yet</span>')}${line('Amount to pay', `<b>${m.noCost ? 'Cost missing' : rs(m.toPay || m.paid)}</b>`)}${/^https:\/\//.test(s.link) ? `<p style="margin-top:14px"><a class="btn" href="${esc(s.link)}" target="_blank" rel="noopener">Open ${esc(o.supplier)}’s Daraz checkout</a></p>` : ''}<div class="end"><button type="button" data-a="close">Close</button><button class="go">Mark as sent</button></div>`;
  },
  end({id, st}) {
    const o = get(id), m = L.money(o, cfg);
    return `<h2>${esc(st)}</h2><p style="margin-bottom:12px">${esc(skuOf(o))}, order ${esc(o.orderNo)}. You have paid ${esc(o.supplier)} ${rs(m.paid)}.</p><div class="fg">${F('e-dc', 'Daraz charges or penalty', o.darazCharges ?? 0, 'number')}${F('e-rf', `Refund ${esc(o.supplier)} owes you`, o.supplierRefund ?? 0, 'number')}</div><p class="soft" style="margin-top:10px">Leave the refund at 0 if the supplier is not paying you back. The sale then closes as a loss.</p><div class="end"><button type="button" data-a="close">Cancel</button><button class="go">Save</button></div>`;
  },
  pdf({id}) { const o = get(id); return `<h2>AWB for ${esc(o.orderNo)}</h2><div id="pages"><p class="soft">Opening the PDF…</p></div><div class="end"><button type="button" data-a="attach" data-id="${id}">Replace PDF</button><button type="button" data-a="close">Close</button>${dl ? `<button type="button" class="go" data-a="savepdf" data-id="${id}">Save PDF</button>` : ''}</div>`; },
  proof() { return '<h2>Payment proof</h2><div id="pages"></div><div class="end"><button type="button" data-a="close">Close</button></div>'; },
  track({id}) { const o = get(id); return `<h2>Tracking for ${esc(o.orderNo)}</h2>${[...o.live.steps].reverse().map(s => line(esc(s.text), `<small>${when(s.at)}</small>`)).join('')}<div class="end"><button type="button" data-a="close">Close</button></div>`; },
  del({id}) { return `<h2>Delete this order?</h2><p>Order ${esc(get(id).orderNo)}, its payments and its PDF are removed for good.</p><div class="end"><button type="button" data-a="close">Keep it</button><button class="go">Delete</button></div>`; }
};
// The form takes one final price; the part above the listed prices is the supplier's charge. With no listed price the final price is the cost, and it's never remembered as the product's listed price.
function finalCharge(total, items) {
  if (total == null) return null;
  if (items.some(i => i.cost == null)) { const n = items.reduce((t, i) => t + i.qty, 0); items.forEach(i => i.cost = total / n); return 0; }
  return total - items.reduce((t, i) => t + i.cost * i.qty, 0);
}
const known = s => { const b = products[s] || products[s.split('-').slice(0, 2).join('-')]; return b ? {name: b.name, price: b.price, cost: b.cost} : {}; };
const submit = {
  async order({id, awb, rows}) {
    const items = []; for (let i = 0; i < rows; i++) if (V('i-sku' + i) || V('i-name' + i)) items.push({sku: V('i-sku' + i), name: V('i-name' + i), qty: num(V('i-qty' + i)) || 1, price: num(V('i-price' + i)) || 0, cost: num(V('i-cost' + i))});
    const no = V('f-no'), twin = no && orders.find(o => o.orderNo === no && o.id !== id); if (!no) { toast('Add the Daraz order number first.'); return false; } if (twin) { toast('This order number is already on the list.'); return false; }
    const d = {orderNo: no, tracking: V('f-tr'), orderedAt: ts(V('f-at')), shipBy: ts(V('f-by')), supplier: V('f-sup'), supplierOrderNo: V('f-sno'), items, commission: num(V('f-com')), charge: finalCharge(num(V('f-ch')), items), other: num(V('f-ot')) || 0, darazNet: num(V('f-net')), payOn: V('f-on') || null, notes: V('f-nt')};
    if ($('f-dc')) Object.assign(d, {darazCharges: num(V('f-dc')) || 0, supplierRefund: num(V('f-rf')) || 0});
    if (id) await upd(id, d); else {
      if (files.awb) d.awb = {id: await put(files.awb, 'application/pdf'), name: files.awb.name};
      await db.collection('orders').add({...d, status: 'New', statusAt: {New: Date.now()}, paid: [], recv: [], refunds: [], tx: {}});
    }
    if (!(id && get(id)?.sample)) for (const i of items) if (/^[\w.-]+$/.test(i.sku)) { const p = {name: i.name, price: i.price, cost: products[i.sku]?.cost ?? null, commission: d.commission, supplier: d.supplier}; if (JSON.stringify(plain(products[i.sku] || {})) !== JSON.stringify(p)) await db.doc('products/' + i.sku).set(p); }
  },
  async pay({id, k}) {
    const o = get(id), m = L.money(o, cfg), amount = num(V('p-am')), at = ts(V('p-at')); if (amount == null || !at) { toast('Add the amount and the date.'); return false; }
    const e = {amount, at, ref: V('p-ref'), target: {paid: m.due, recv: m.net, refunds: o.supplierRefund || 0}[k]}, f = $('p-pf')?.files[0]; if (f) e.proof = await put(f);
    const d = {[k]: [...plain(o[k] || []), e]}; if (k === 'recv' && !L.DONE.includes(o.status)) Object.assign(d, {status: 'Delivered', statusAt: {Delivered: at}});
    await upd(id, d);
  },
  send: ({id}) => status(id, 'Sent to supplier'),
  end: ({id, st}) => upd(id, {status: st, statusAt: {[st]: Date.now()}, darazCharges: num(V('e-dc')) || 0, supplierRefund: num(V('e-rf')) || 0}),
  async del({id}) { const o = get(id), ids = [o.awb?.id, ...(o.paid || []).map(p => p.proof)].filter(Boolean); await db.doc('orders/' + id).delete(); if (assets) for (const a of ids) if (!orders.some(x => x.id !== id && (x.awb?.id === a))) await assets.delete(a).catch(() => 0); },
  pdf() {}, proof() {}
};
const status = (id, s) => upd(id, {status: s, statusAt: {[s]: Date.now()}});
function open(name, args = {}, vals) {
  dlg = {name, args}; if (args.id && !get(args.id)) { dlg = null; return; }
  $('dlg').innerHTML = `<form method="dialog" novalidate>${forms[name](args)}</form>`; if (!$('dlg').open) $('dlg').showModal();
  if (vals) for (const [k, v] of Object.entries(vals)) if ($(k) && $(k).type !== 'file') $(k).value = v;
  if (name === 'pdf') show(get(args.id).awb.id); if (name === 'proof') show(args.v);
}
const vals = () => Object.fromEntries([...$('dlg').querySelectorAll('input,select,textarea')].filter(e => e.type !== 'file').map(e => [e.id, e.value]));
function close() { $('dlg').close(); }
$('dlg').addEventListener('close', () => { dlg = null; delete files.awb; snap(); next(); });
$('dlg').addEventListener('submit', async e => {
  e.preventDefault(); const b = $('dlg').querySelector('.end button.go'), d = dlg; if (b.disabled) return; b.disabled = true; let r;
  const ok = await save(async () => { r = await submit[d.name](d.args); }); if (ok && r !== false) { toast('Saved'); close(); } else b.disabled = false;
});

// ---- PDF ----
const need = {}, script = u => need[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete need[u]; no(new Error('A helper file did not load. Check your connection.')); }; document.head.append(s); });
const P = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
async function pdf(buf) { await script(P + 'pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = P + 'pdf.worker.min.js'; return pdfjsLib.getDocument({data: buf, isEvalSupported: false}).promise; }
const blob = async id => { if (assets?.read) return assets.read(id); const r = await fetch('/_blob/' + id); if (!r.ok) throw new Error('The file could not be opened.'); return r.blob(); };
async function show(id) {
  const box = $('pages');
  try {
    const b = await blob(id); if (/^image\//.test(b.type)) { const i = new Image(); i.src = URL.createObjectURL(b); i.style.maxWidth = '100%'; box.replaceChildren(i); return; }
    const d = await pdf(await b.arrayBuffer()); box.replaceChildren();
    for (let n = 1; n <= Math.min(d.numPages, 10); n++) { const p = await d.getPage(n), v = p.getViewport({scale: 2}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; box.append(c); await p.render({canvasContext: c.getContext('2d'), viewport: v}).promise; }
  } catch (e) { box.textContent = 'The PDF could not be shown here: ' + e.message; }
}
async function read(f) { try { const d = await pdf(await f.arrayBuffer()); let t = ''; for (let n = 1; n <= Math.min(d.numPages, 5); n++) t += ' ' + (await (await d.getPage(n)).getTextContent()).items.map(i => i.str).join(' '); return L.readAwb(t); } catch { return {orderNo: '', tracking: '', skus: []}; } }
let target = null;
async function next() { // one PDF at a time: attach to its order, or open a filled-in new order
  if (dlg || !queue.length || !ready) return; const f = queue.shift();
  if (!assets) { toast('PDFs can only be added by the owner of this page.'); return; }
  const to = target; target = null; const a = to ? null : await read(f), o = to ? get(to) : a.orderNo && orders.find(x => x.orderNo === a.orderNo);
  if (o) { const old = o.awb?.id; await save(async () => { await upd(o.id, {awb: {id: await put(f, 'application/pdf'), name: f.name}, ...(a?.tracking && !o.tracking ? {tracking: a.tracking} : {})}); if (old && !orders.some(x => x.id !== o.id && x.awb?.id === old)) await assets.delete(old).catch(() => 0); }, 'AWB saved on order ' + o.orderNo); next(); }
  else { files.awb = f; open('order', {awb: a}); }
}
$('pdfs').onchange = e => { queue.push(...e.target.files); e.target.value = ''; next(); };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); const l = [...e.dataTransfer.files].filter(f => /\.pdf$/i.test(f.name)); if (l.length) { queue.push(...l); next(); } });

// ---- Daraz transactions ----
$('txf').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  await save(async () => {
    await script('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
    const wb = XLSX.read(await f.arrayBuffer(), {type: 'array', raw: true}); let lines = null;
    for (const n of wb.SheetNames) { lines = L.readTx(XLSX.utils.sheet_to_json(wb.Sheets[n], {header: 1, raw: false})); if (lines) break; }
    if (!lines) throw new Error('no order number and amount columns were found in this file');
    const by = {}; for (const l of lines) (by[l.order] ||= []).push(l); let hits = 0, miss = [];
    for (const no in by) { const o = no && orders.find(x => x.orderNo === no); if (!o) { miss.push(...by[no]); continue; } const d = L.applyTx(o, by[no], cfg); if (d) { await upd(o.id, d); hits++; } }
    const keys = new Set(lines.map(l => l.key)), keep = [...loose.filter(l => !keys.has(l.key)), ...miss].slice(-800); await db.doc('daraz/loose').set({lines: plain(keep)});
    toast(`${plural(lines.length, 'line')} read, ${plural(hits, 'order')} updated${miss.length ? ', ' + miss.length + ' not matched' : ''}`);
  });
};

// ---- clicks ----
const act = {
  go(d) { $('find').value = ''; render(); $('o-' + d.id)?.scrollIntoView({block: 'start'}); },
  examples() { save(async () => { for (const [k, v] of Object.entries(window.exampleOrders())) await db.doc('orders/' + k).set(v); }, 'Examples added'); },
  pick() { target = null; $('pdfs').click(); }, attach(d) { if (dlg) close(); target = d.id; $('pdfs').click(); }, tx() { $('txf').click(); }, close,
  open(d) { open(d.n, {id: d.id, k: d.k}); }, pdf(d) { open('pdf', {id: d.id}); }, proof(d) { open('proof', {v: d.v}); },
  additem() { const v = vals(); open('order', {...dlg.args, rows: dlg.args.rows + 1}, v); },
  async copy(d) { try { await navigator.clipboard.writeText(d.v); toast('Copied'); } catch { toast('Copy this by hand: ' + d.v); } },
  async savepdf(d) { const o = get(d.id); try { await dl.save({filename: `AWB-${o.orderNo}.pdf`, data: await blob(o.awb.id)}); } catch (e) { if (e.code !== 'declined') toast('The PDF was not saved: ' + (e.message || '')); } },
  undo(d) { const l = plain(get(d.id)[d.k]), e = l.pop(); if (e.payout) return toast('This came with a whole payout. Undo it under Past payouts.'); save(() => upd(d.id, {[d.k]: l}), 'Undone'); },
  async payout(d) {
    const g = L.groups(orders, payouts, cfg).dated.find(x => x.date === d.v), a = num(V('pa-' + d.v)), at = ts(V('pt-' + d.v)) || Date.now(); if (a == null) { toast('Write the amount you actually received first.'); $('pa-' + d.v).focus(); return; }
    const id = 'daraz-' + d.v;
    await save(async () => { for (const {o, amount} of g.list) await upd(o.id, {recv: [...plain(o.recv || []), {amount, at, target: L.net(o, cfg), payout: id}]}); await db.doc('payouts/' + id).set({date: d.v, actual: a, at, ...(g.list.every(x => x.o.sample) ? {sample: true} : {})}); delete drafts['pa-' + d.v]; delete drafts['pt-' + d.v]; }, `Payout received. ${plural(g.list.length, 'order')} updated.`);
  },
  unpayout(d) { save(async () => { for (const o of orders.filter(o => o.recv?.some(e => e.payout === d.v))) await upd(o.id, {recv: plain(o.recv.filter(e => e.payout !== d.v))}); await db.doc('payouts/' + d.v).delete(); }, 'Payout undone'); },
  clear() { save(async () => { const ids = new Set(); for (const o of orders.filter(o => o.sample)) { if (o.awb) ids.add(o.awb.id); await db.doc('orders/' + o.id).delete(); } for (const [k, p] of Object.entries(payouts)) if (p.sample) await db.doc('payouts/' + k).delete(); if (assets) for (const a of ids) if (!orders.some(o => !o.sample && o.awb?.id === a)) await assets.delete(a).catch(() => 0); }, 'Examples removed'); },
  addsup() { cfg = {...readSetup(), suppliers: [...readSetup().suppliers, {name: '', pct: 0, min: 0, cutoff: '', link: ''}]}; render(); },
  setup() { const c = readSetup(); c.suppliers = c.suppliers.filter(s => s.name); save(() => db.doc('config/main').set(plain(c)), 'Setup saved'); },
  async csv() {
    const q = s => '"' + String(s ?? '').replace(/^([=+@-])(?!\d)/, "'$1").replace(/"/g, '""') + '"', R = [['Daraz order', 'SKU', 'Product', 'Supplier', 'Status', 'Tracking', 'Ordered', 'Paid supplier', 'Paid on', 'Received', 'Received on', 'Refunds', 'Other costs', 'Profit', 'State']];
    for (const {o, m} of M()) R.push([o.orderNo, skuOf(o), o.items.map(i => i.name).join('; '), o.supplier, o.status, o.tracking, when(o.orderedAt), m.paid, when(L.last(o.paid)?.at), m.got, when(L.last(o.recv)?.at), m.back, o.other || 0, Math.round(m.profit), m.closed ? 'Closed' : 'Open']);
    try { await dl.save({filename: 'daraz-orders.csv', data: '\ufeff' + R.map(r => r.map(q).join(',')).join('\r\n')}); } catch (e) { if (e?.code !== 'declined') toast('The file was not saved.'); }
  }
};
function readSetup() { return {...cfg, cycleEnd: +V('s-end'), delay: +V('s-delay') || 0, commission: +V('s-com') || 0, suppliers: cfg.suppliers.map((s, i) => ({...s, name: V('s-n' + i), cutoff: V('s-c' + i), pct: +V('s-p' + i) || 0, min: +V('s-m' + i) || 0}))}; }
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const r = act[b.dataset.a](b.dataset); if (r?.then) { b.disabled = true; try { await r; } finally { b.disabled = false; } } });
document.addEventListener('change', e => {
  const id = e.target.dataset.st; if (id) { const s = e.target.value; if (L.DEAD.includes(s)) { e.target.value = get(id).status; open('end', {id, st: s}); } else save(() => status(id, s), 'Status saved').then(ok => { if (!ok && $('st-' + id)) $('st-' + id).value = get(id).status; }); }
  const m = /^i-sku(\d+)$/.exec(e.target.id); if (m) { const k = known(e.target.value.trim()); for (const f of ['name', 'price', 'cost']) if (k[f] != null && !V('i-' + f + m[1])) $('i-' + f + m[1]).value = k[f]; }
});
document.addEventListener('input', e => { if (/^p[at]-/.test(e.target.id)) drafts[e.target.id] = e.target.value; if (e.target.id === 'find') render(); snap(); });
const snap = () => window.claude?.hot?.snapshot?.(() => ({drafts, find: $('find').value, dlg: dlg && !files.awb && {name: dlg.name, args: dlg.args, vals: vals()}}));
function tab() { const t = ['open', 'closed', 'overall', 'daraz', 'setup'].find(x => '#' + x === location.hash) || 'open'; for (const a of document.querySelectorAll('nav a')) { const on = a.hash === '#' + t; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); $('v-' + a.hash.slice(1)).hidden = !on; } }
addEventListener('hashchange', tab); tab();

// ---- live status from Daraz: the feed document is written by the fetcher, never by this page ----
let busy = false;
async function reconcile() {
  if (busy || !ready || !Array.isArray(feed?.orders)) return; busy = true;
  try { for (const f of feed.orders) { if (!/^[\w-]{4,40}$/.test(f.orderNo || '')) continue;
    const o = orders.find(x => x.orderNo === String(f.orderNo)), d = L.merge(o, f, known); if (!d) continue;
    if (o) await upd(o.id, d); else await db.doc('orders/d' + f.orderNo).set(d); } }
  catch (e) { toast('Daraz status not saved: ' + (e.message || '')); } finally { busy = false; }
}

// ---- start ----
async function start(was = {}) {
  drafts = was.drafts || {}; $('find').value = was.find || ''; $('olist').innerHTML = '<p class="soft">Loading your orders…</p>';
  const slow = setTimeout(() => { if (!ready) $('olist').innerHTML = '<p class="bad">Your saved orders can’t be reached yet. Still trying. Open this page signed in to Claude.</p>'; }, 10000);
  const C = window.claude; [db, assets, dl] = await Promise.all(['db', 'assets', 'downloads'].map(n => C?.use ? C.use(n).catch(() => null) : null));
  if (!db) { clearTimeout(slow); $('olist').innerHTML = '<p class="bad">Saved orders can’t be opened here. Open this page signed in to Claude.</p>'; return; }
  const live = {}, on = (path, fn) => (db[path.includes('/') ? 'doc' : 'collection'](path)).onSnapshot(s => { fn(s); if (!s.metadata.fromCache) live[path] = 1; if (!ready && Object.keys(live).length === 6) { ready = true; clearTimeout(slow); setTimeout(reconcile); if (was.dlg) try { open(was.dlg.name, was.dlg.args, was.dlg.vals); } catch {} next(); } render(); }, e => { ready = false; toast('Connection to saved data lost. Reopen the page. ' + (e.message || '')); });
  on('orders', s => orders = s.docs.map(d => ({...d.data(), id: d.id})));
  on('payouts', s => payouts = Object.fromEntries(s.docs.map(d => [d.id, d.data()])));
  on('products', s => products = Object.fromEntries(s.docs.map(d => [d.id, d.data()])));
  on('daraz/loose', s => loose = s.exists ? s.data().lines : []);
  on('daraz/feed', s => { feed = s.exists ? s.data() : null; if (ready) setTimeout(reconcile); });
  on('config/main', s => cfg = s.exists ? {...L.CONFIG, ...s.data()} : L.CONFIG);
}
const hot = window.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}

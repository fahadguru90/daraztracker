/* What opens under a product's "Details" button: its Daraz comparison, the supplier's price list entry and its price changes.
   Used by both pages (site/index.html and site/web/index.html). r: a row of data.json, k: calc(r) of the page, D: data.json. */
window.itemDetails = (r, k, D) => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), rs = n => n == null ? '-' : 'Rs ' + Math.round(n).toLocaleString('en-PK');
  const pc = (x, d = 0) => (x * 100).toFixed(d).replace(/\.0+$/, '') + '%', num = n => n == null ? '-' : Math.round(n).toLocaleString('en-PK');
  const link = u => /^https:\/\//.test(u || '') ? esc(u) : '#', adId = u => (/-i(\d+)/.exec(u || '') || [])[1], a = (u, t) => `<a href="${link(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const who = s => String(s || '').replace(' Dropshipping', '');
  const day = t => new Date(t * 1000).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const seen = x => { if (!x.ck) return '-'; const t = new Date(x.ck * 1000), late = (new Date(D.updated) / 1000 - x.ck) / 60 > 2 * x.ce;   // against the time of this data, not of your clock
    return `${t.toLocaleString('en-GB', {...(new Date(D.updated) - t > 72e6 ? {day: 'numeric', month: 'short'} : {}), hour: 'numeric', minute: '2-digit', hour12: true})}${late ? ' <b>old price</b>' : ''}` };
  const costNote = s => D.costnote?.[s] ? ` <span class="small">(${esc(D.costnote[s])})</span>` : '';
  const STOCK = {in: 'in stock', low: 'almost sold out', out: 'out of stock'}, SURE = {c: 'you said same product', j: 'checked by picture', p: 'same picture'};
  const table = rows => `<table class="fees dt"><tbody>${rows.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</tbody></table>`;
  const top = new Map((r.top || []).map(t => [adId(t.url), t])), used = new Set((r.lowi || []).map(x => adId(x.url)));
  const ads = (r.lowi || []).map(x => { const t = top.get(adId(x.url)) || {}, sold = x.k ?? t.sold;
    return `<li>${a(x.url, x.n || t.name || 'Daraz ad')}<br><b>${rs(x.p)}</b>${sold != null ? ` · ${num(sold)} sold` : ''} · ${esc(x.s)}${x.v ? ' · ' + esc(x.v) : ''}${SURE[x.st] ? ' · ' + SURE[x.st] : ''}</li>` }).join('');
  const others = (r.top || []).filter(t => !used.has(adId(t.url))).map(t => `<li>${a(t.url, t.name)}<br><b>${rs(t.price)}</b> · ${num(t.sold)} sold · ${num(t.reviews)} reviews · ${esc(t.seller)}${t.sponsored ? ' · sponsored' : ''}</li>`).join('');
  const minus = v => '− ' + rs(v), H = r.hist || {s: [], d: []}, ch = [];
  H.s.forEach((x, i, l) => { const o = l[i - 1]; if (!o) return; if (o[1] !== x[1]) ch.push([x[0], `${esc(r.shop)}: ${rs(o[1])} → <b>${rs(x[1])}</b>`]); if (!o[2] !== !x[2]) ch.push([x[0], `${esc(r.shop)}: <b>${x[2] ? 'back in stock' : 'out of stock'}</b>`]) });
  H.d.forEach((x, i, l) => { const o = l[i - 1]; if (o && o[1] !== x[1]) ch.push([x[0], `Daraz price: ${rs(o[1])} → <b>${rs(x[1])}</b>`]) });
  (r.sw || []).forEach(([t, from, to, total, why]) => ch.push([t, `Cheapest supplier: ${esc(who(from))} → <b>${esc(who(to))}</b>, ${rs(total)} in total (${why === 'out' ? esc(who(from)) + ' ran out' : why === 'nd' ? esc(who(from)) + ' doesn\'t send it to Daraz' : 'cheaper now'})`]));
  (D.changes || []).filter(o => o.h === (r.dh || r.h) && o.k[0] === 'd').forEach(o => ch.push([o.t, `${a(o.u, o.w || 'Daraz ad')}: ` + (o.k === 'dp' ? `${rs(o.a)} → <b>${rs(o.b)}</b>${o.f ? ' (flash sale)' : ''}` : `<b>${STOCK[o.b] || ''}</b>`)]));
  ch.sort((x, y) => y[0] - x[0]);
  const w = r.want, NOT = 'Oshi doesn\'t send this one to Daraz', by = r.nd ? r.by : r;   // by: who sends it, none when only Oshi has it
  const sellers = o => {   // every supplier of this product, the cheapest in stock first
    if (!o) return '';
    const b = o[0], next = o.find(x => x.stock && x.shop !== b.shop), gap = next ? next.total - b.total : 0;
    const note = !b.stock ? o.every(x => x.nd) ? 'No supplier sends this to Daraz.' : o.some(x => x.nd) ? 'No supplier that sends to Daraz has it in stock now.' : 'None of them has it in stock now.' : b.cu && next ? `${esc(who(b.shop))}'s charge per order isn't known. ${gap > 0 ? next.cu ? `It stays the cheapest unless that charge is over ${rs(gap)} more than ${esc(who(next.shop))}\'s, which isn\'t known either` : `It stays the cheapest while that charge is under ${rs(gap)}` : `${esc(who(next.shop))} costs the same`}.` : b.cu ? `${esc(who(b.shop))}'s charge per order isn't known.` : '';
    return `<h3>Every supplier of this product</h3><table class="fees dt"><thead><tr><th>Supplier</th><th>Price, charges included</th><th>Stock</th><th>Checked</th></tr></thead><tbody>${o.map(x => `<tr><td>${a(x.url, who(x.shop))}${x.sku ? ' ' + esc(x.sku) : ''}</td><td>${x === b && x.stock ? `<b>${rs(x.total)}</b>` : rs(x.total)}${x.cu ? ' + its charge (not known)' : ''}${costNote(x.shop)}</td>${x.nd ? `<td>${NOT}</td>` : `<td>${x.stock ? (x.qty != null ? num(x.qty) : 'Yes') : 'No'}</td>`}<td>${seen(x)}</td></tr>`).join('')}</tbody></table>${note ? `<p class="small">${note}</p>` : ''}`;
  };
  return `${w ? `<p class="small"><b>In demand on Daraz${w.l ? ` (${esc(w.l)})` : ''}:</b> profit at ${rs(w.p)} (${w.u ? 'usual Daraz price' : 'in-demand card'}): <b>${rs(w.pr)}</b>. In-demand card price: ${rs(w.c)}</p>` : ''}<h3>Daraz comparison</h3><ul>${ads}</ul>${others ? `<p class="small">Other matches, not used for the price:</p><ul>${others}</ul>` : ''}
  ${table([['Price where most units sell', rs(r.dlow5)], ['Lowest match', rs(r.dmin)], ['Median of matches', rs(r.dmed)], ['Typical price', rs(r.dtyp)], ['Sold (matches)', num(r.sold)], ['Sold per seller', num(r.us)], ['Sellers', num(r.sellers)]])}
  ${!k ? '' : `<h3>From the price to your profit</h3>${table([['Daraz price', rs(k.price)], [`Commission ${pc(k.com / k.price, 2)}${r.cest ? ' (estimate)' : ''}`, minus(k.com)], [`Payment fee ${pc(D.fees.payment, 2)}`, minus(k.pay)], ['Handling fee', minus(k.h)],
    [`Sales tax ${pc(D.fees.tax_on_fees)} on those fees`, minus(k.tax)], ['Withholding tax', minus(k.wht)], ['Dropshipper, all in', minus(r.cost + k.sf + k.pack) + (r.cu ? ', its charge isn\'t known' : '')],
    [`<b>${k.profit < 0 ? 'Loss' : 'Profit'}</b>`, `<b>${rs(Math.abs(k.profit))}</b>`]])}`}
  <h3>Supplier price list</h3>${table([...(r.nd ? [['Oshi\'s price', `${rs(r.ot ?? r.oc)}. <b>${NOT}</b>`]] : []), ...(by ? [['Shop', a(by.url, by.shop)], ['Price, charges included', rs(Sheet.fin(r)) + costNote(by.shop)], ['In stock', r.stock ? (r.qty != null ? num(r.qty) : 'Yes') : 'No']] : [['Shop', a(r.url, r.shop)]]), ...(r.ck ? [['Last checked', seen(r)]] : []), ...(D.returns?.[by?.shop] ? [['Returns', esc(D.returns[by.shop])]] : []), ...(r.sku ? [['Your SKU', esc(r.sku) + (r.also ? ', also ' + esc(r.also.join(', ')) : '')]] : []), ['Daraz category', `${esc(r.cat)} ${pc(r.rate, 2)}${r.cest ? ' (estimate)' : ''}`]])}
  ${sellers(r.offers)}${r.check ? `<p class="small"><b>Check before first order:</b> ${esc(r.check)}</p>` : ''}${(r.maybe || []).map(x => `<p class="small">${a(x.url, who(x.shop))} at ${rs(x.total ?? x.cost)}: maybe the same, ${esc(x.why)}. Not counted as a supplier of this product.</p>`).join('')}
  <h3>Price and stock changes</h3>${ch.length ? `<ul>${ch.slice(0, 15).map(([t, x]) => `<li>${x} <span class="small">${day(t)}</span></li>`).join('')}</ul>` : '<p class="small">No changes seen yet.</p>'}`;
};

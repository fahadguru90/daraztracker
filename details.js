/* What opens under a product's "Details" button: its Daraz comparison, the supplier's price list entry and its price changes.
   Used by both pages (site/index.html and site/web/index.html). r: a row of data.json, k: calc(r) of the page, D: data.json. */
window.itemDetails = (r, k, D) => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), rs = n => n == null ? '-' : 'Rs ' + Math.round(n).toLocaleString('en-PK');
  const pc = (x, d = 0) => (x * 100).toFixed(d).replace(/\.0+$/, '') + '%', num = n => n == null ? '-' : Math.round(n).toLocaleString('en-PK');
  const link = u => /^https:\/\//.test(u || '') ? esc(u) : '#', adId = u => (/-i(\d+)/.exec(u || '') || [])[1], a = (u, t) => `<a href="${link(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
  const day = t => new Date(t * 1000).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const STOCK = {in: 'in stock', low: 'almost sold out', out: 'out of stock'}, SURE = {c: 'you said same product', j: 'checked by picture', p: 'same picture'};
  const table = rows => `<table class="fees dt"><tbody>${rows.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</tbody></table>`;
  const top = new Map((r.top || []).map(t => [adId(t.url), t])), used = new Set((r.lowi || []).map(x => adId(x.url)));
  const ads = (r.lowi || []).map(x => { const t = top.get(adId(x.url)) || {}, sold = x.k ?? t.sold;
    return `<li>${a(x.url, x.n || t.name || 'Daraz ad')}<br><b>${rs(x.p)}</b>${sold != null ? ` · ${num(sold)} sold` : ''} · ${esc(x.s)}${x.v ? ' · ' + esc(x.v) : ''}${SURE[x.st] ? ' · ' + SURE[x.st] : ''}</li>` }).join('');
  const others = (r.top || []).filter(t => !used.has(adId(t.url))).map(t => `<li>${a(t.url, t.name)}<br><b>${rs(t.price)}</b> · ${num(t.sold)} sold · ${num(t.reviews)} reviews · ${esc(t.seller)}${t.sponsored ? ' · sponsored' : ''}</li>`).join('');
  const minus = v => '− ' + rs(v), H = r.hist || {s: [], d: []}, ch = [];
  H.s.forEach((x, i, l) => { const o = l[i - 1]; if (!o) return; if (o[1] !== x[1]) ch.push([x[0], `${esc(r.shop)}: ${rs(o[1])} → <b>${rs(x[1])}</b>`]); if (!o[2] !== !x[2]) ch.push([x[0], `${esc(r.shop)}: <b>${x[2] ? 'back in stock' : 'out of stock'}</b>`]) });
  H.d.forEach((x, i, l) => { const o = l[i - 1]; if (o && o[1] !== x[1]) ch.push([x[0], `Daraz price: ${rs(o[1])} → <b>${rs(x[1])}</b>`]) });
  (D.changes || []).filter(o => o.h === r.h && o.k[0] === 'd').forEach(o => ch.push([o.t, `${a(o.u, o.w || 'Daraz ad')}: ` + (o.k === 'dp' ? `${rs(o.a)} → <b>${rs(o.b)}</b>${o.f ? ' (flash sale)' : ''}` : `<b>${STOCK[o.b] || ''}</b>`)]));
  ch.sort((x, y) => y[0] - x[0]);
  const w = r.want;
  return `${w ? `<p class="small"><b>In demand on Daraz${w.l ? ` (${esc(w.l)})` : ''}:</b> profit at ${rs(w.p)} (${w.u ? 'usual Daraz price' : 'in-demand card'}): <b>${rs(w.pr)}</b>. In-demand card price: ${rs(w.c)}</p>` : ''}<h3>Daraz comparison</h3><ul>${ads}</ul>${others ? `<p class="small">Other matches, not used for the price:</p><ul>${others}</ul>` : ''}
  ${table([['Price where most units sell', rs(r.dlow5)], ['Lowest match', rs(r.dmin)], ['Median of matches', rs(r.dmed)], ['Typical price', rs(r.dtyp)], ['Sold (matches)', num(r.sold)], ['Sold per seller', num(r.us)], ['Sellers', num(r.sellers)]])}
  <h3>From the price to your profit</h3>${table([['Daraz price', rs(k.price)], [`Commission ${pc(k.com / k.price, 2)}${r.cest ? ' (estimate)' : ''}`, minus(k.com)], [`Payment fee ${pc(D.fees.payment, 2)}`, minus(k.pay)], ['Handling fee', minus(k.h)],
    [`Sales tax ${pc(D.fees.tax_on_fees)} on those fees`, minus(k.tax)], ['Withholding tax', minus(k.wht)], ['Source price', minus(r.cost)], ...(k.sf ? [['Supplier\'s charge per order', minus(k.sf)]] : []), ['Packing', minus(k.pack)],
    [`<b>${k.profit < 0 ? 'Loss' : 'Profit'}</b>`, `<b>${rs(Math.abs(k.profit))}</b>`]])}
  <h3>Supplier price list</h3>${table([['Shop', a(r.url, r.shop)], ['Price', rs(r.cost)], ['In stock', r.stock ? (r.qty != null ? num(r.qty) : 'Yes') : 'No'], ...(r.sku ? [['Your SKU', esc(r.sku)]] : []), ['Daraz category', `${esc(r.cat)} ${pc(r.rate, 2)}${r.cest ? ' (estimate)' : ''}`]])}
  <h3>Price and stock changes</h3>${ch.length ? `<ul>${ch.slice(0, 15).map(([t, x]) => `<li>${x} <span class="small">${day(t)}</span></li>`).join('')}</ul>` : '<p class="small">No changes seen yet.</p>'}`;
};

// Price history popup: supplier price and Daraz price over time, from /history?id=N (history.db on this PC).
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), rs = n => n == null ? '-' : 'Rs ' + Math.round(n).toLocaleString('en-PK');
const day = t => new Date(t * 1000).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
const url = u => /^https:\/\//.test(u || '') ? esc(u) : '#';
const D = document.createElement('dialog');
D.style.cssText = 'width:min(860px,94vw);max-height:90vh;overflow:auto;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);padding:18px';
document.body.append(D);
D.addEventListener('click', e => { if (e.target === D || e.target.closest('[data-x]')) D.close(); });
const st = document.createElement('style');
st.textContent = '.ph{min-height:0;padding:2px 9px;font-size:12px;border-radius:999px;margin-top:6px}'; document.head.append(st);

function chart(h) {
  const end = Math.max(h.seen || 0, ...h.daraz.map(r => r[0]), ...h.supplier.map(r => r[0]));
  const dz = h.daraz.map(r => ({t: r[0], v: r[1] ?? null, r})).filter(p => p.v != null), sp = h.supplier.map(r => ({t: r[0], v: r[1]}));
  const all = [...dz, ...sp]; if (!all.length) return '<p class="small">No prices recorded yet.</p>';
  let t0 = Math.min(...all.map(p => p.t)), t1 = Math.max(end, t0 + 3600); const max = Math.max(...all.map(p => p.v));
  const step = [1, 2, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(max / 4 || 1))).find(s => s * 4 >= max) || max / 4, top = step * Math.ceil(max * 1.02 / step);
  const W = 800, H = 280, L = 66, R = 14, T = 12, B = 30, x = t => L + (t - t0) / (t1 - t0) * (W - L - R), y = v => H - B - v / top * (H - T - B);
  let g = ''; for (let v = 0; v <= top + 1e-6; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${rs(v)}</text>`;
  for (let i = 0; i < 4; i++) { const t = t0 + (t1 - t0) * i / 3; g += `<text x="${x(t)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}">${new Date(t * 1000).toLocaleString('en-GB', t1 - t0 < 3 * 86400 ? {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'} : {day: 'numeric', month: 'short'})}</text>`; }
  const path = sp.length ? 'M' + sp.map((p, i) => (i ? `H${x(p.t)}V` : `${x(p.t)},`) + y(p.v)).join('') + `H${x(end)}` : '';
  const dots = (a, c) => a.length > 40 ? '' : a.map(p => `<circle cx="${x(p.t)}" cy="${y(p.v)}" r="4" fill="var(${c})" stroke="var(--panel)" stroke-width="2"/>`).join('');
  h._pick = px => { const t = t0 + (px - L) / (W - L - R) * (t1 - t0), ts = [...new Set(all.map(p => p.t))]; const n = ts.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a);
    return {t: n, x: x(n), s: sp.filter(p => p.t <= n).pop(), d: dz.filter(p => p.t <= n).pop()}; };
  return `<div class="legend" style="position:static"><span><i style="background:var(--s1)"></i>${esc(h.shop)} price</span><span><i style="background:var(--s2)"></i>Daraz price where most units sell (average of 5 lowest before 24 Dec 2026)</span></div>
  <div style="position:relative"><svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block" role="img" aria-label="Price history; the same numbers are in the table below"><g fill="var(--mute)" font-size="12">${g}</g>
  <path d="${path}" fill="none" stroke="var(--s1)" stroke-width="2"/>${dz.length > 1 ? `<polyline points="${dz.map(p => x(p.t) + ',' + y(p.v)).join(' ')}" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linejoin="round"/>` : ''}${dots(sp, '--s1')}${dots(dz, '--s2')}
  <line data-c y1="${T}" y2="${H - B}" stroke="var(--mute)" visibility="hidden"/></svg><div data-tip class="small" style="position:absolute;top:0;pointer-events:none;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px 9px;display:none;white-space:nowrap"></div></div>`;
}

async function open(id) {
  D.innerHTML = '<p>Loading...</p>'; D.showModal();
  let h; try { const r = await fetch('history?id=' + id); if (!r.ok) throw Error(r.status); h = await r.json(); } catch (e) { D.innerHTML = '<p>Could not load the price history.</p><button data-x>Close</button>'; return; }
  const ev = [...h.supplier.map(r => [r[0], `${esc(h.shop)}: ${rs(r[1])}${r[2] ? '' : ', out of stock'}`]), ...h.daraz.map(r => [r[0], r[4] === 0 ? 'Daraz: no match' : r[1] == null ? `Daraz: median ${rs(r[3])} (older check, median only)` : `Daraz: price used ${rs(r[1])}, lowest ${rs(r[2])}, median ${rs(r[3])}, ${esc(r[4])} listings`])].sort((a, b) => b[0] - a[0]);
  D.innerHTML = `<div style="display:flex;justify-content:space-between;gap:12px;align-items:start"><h2>${esc(h.name)}</h2><button data-x>Close</button></div>${chart(h)}
  <details><summary>All ${ev.length} recorded prices</summary><table><thead><tr><th>When</th><th>Price</th></tr></thead><tbody>${ev.map(e => `<tr><td style="white-space:nowrap">${day(e[0])}</td><td>${e[1]}</td></tr>`).join('')}</tbody></table></details>
  ${h.listings.length ? `<details><summary>${h.listings.length} Daraz listings, each with its own price changes</summary><table><thead><tr><th>Listing</th><th>Price changes, oldest first</th></tr></thead><tbody>${h.listings.map(l => `<tr><td><a href="${url(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a><div class="small">${esc(l.seller)}</div></td><td>${l.prices.map(p => `${rs(p[1])}${p[2] ? ' (flash sale)' : ''} <span class="small">${day(p[0])}</span>`).join('<br>')}${(l.stock || []).filter((s, i, a) => i || s[1] !== 'in' || s[3] != null).map(s => `<br>${({in: 'In stock', low: 'Almost sold out', out: 'Out of stock'})[s[1]]}${s[3] != null ? `, flash sale ${esc(s[2])} of ${esc(s[3])} sold` : ''} <span class="small">${day(s[0])}</span>`).join('')}</td></tr>`).join('')}</tbody></table></details>` : ''}`;
  const svg = D.querySelector('svg'), tip = D.querySelector('[data-tip]'), cr = D.querySelector('[data-c]'); if (!svg) return;
  svg.onpointermove = e => { const b = svg.getBoundingClientRect(), p = h._pick((e.clientX - b.left) / b.width * 800), px = p.x / 800 * b.width;
    cr.setAttribute('x1', p.x); cr.setAttribute('x2', p.x); cr.setAttribute('visibility', 'visible'); tip.style.display = 'block';
    tip.innerHTML = `<b>${day(p.t)}</b><br>${esc(h.shop)}: ${rs(p.s?.v)}<br>Daraz: ${rs(p.d?.v)}`; tip.style.left = px > b.width / 2 ? 'auto' : px + 10 + 'px'; tip.style.right = px > b.width / 2 ? b.width - px + 10 + 'px' : 'auto'; };
  svg.onpointerleave = () => { tip.style.display = 'none'; cr.setAttribute('visibility', 'hidden'); };
}
document.addEventListener('click', e => { const b = e.target.closest('.ph'); if (b) open(+b.dataset.h); });
})();

/* "Let's publish" in Suggested (fkay1, 1 Jan 2027): puts a product on the list to prepare (actions.py). The photo tool, the page reader and the writing follow;
   it stands in the Review tab at once. Nothing is published on Daraz by it. Loaded after sheet.js and before the page's own script: gives Sheet.cols.go. */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LS = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
const key = o => { const u = String(o.url || ''); return o.shop === 'Oshi Dropshipping' ? u.split('/').pop() : o.shop + '|' + u.split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase() };
const pend = LS.get('goPend', {}), ask = {}, msg = {}, copied = {}; let by = new Map();
const find = r => by.get(key(r)) || (r.offers || []).map(o => by.get(key(o))).find(Boolean);
const rows = new Map();
function inner(id) { const r = rows.get(id), p = find(r), w = pend[id], m = msg[id] ? `<small>${esc(msg[id])}</small>` : '', b = (k, t, c = '') => `<button type="button" data-go="${k}" class="${c}">${t}</button>`;
  if (ask[id]) return `<small><b>${esc(r.j.v)}:</b> ${esc(r.j.why)}</small>${b('yes', 'Publish anyway', 'gb')}${b('no', 'No')}`;
  const on = w ? w.on : !!p?.asked;
  if (on) { const s = p?.steps || {}, done = Object.values(s).filter(x => x.state === 'done').length, bad = Object.entries(s).find(([, x]) => x.state === 'failed'), all = 8;
    return `<small><b>Preparing</b>${p?.asked ? ` ${done} of ${all}` : ''}${bad ? `. <span class="neg">${esc(bad[1].reason || 'One step failed')}</span>` : ''}</small>${p ? `<a href="#review" data-see="${esc(p.id)}">See it in Review</a>` : ''}${s.draft?.state === 'done' ? '' : b('undo', 'Undo')}${m}` }
  if (p) return `<small><b>Already being prepared</b></small><a href="#review" data-see="${esc(p.id)}">See it in Review</a>`;
  if (r.nd && !r.by) return '';
  return b('go', 'Let\'s publish', 'gb') + m }
Sheet.cols.go = {k: 'go', l: 'Let\'s publish', blk: 1, fix: 1, sort: 0, csv: null, t: 'Gets it ready: review photos, pictures, descriptions, text and draft. It goes live only after you approve it in Review and publish it on Daraz',
  h: r => { const id = r.shop + '|' + r.url; rows.set(id, r); return `<div class="goB" data-k="${esc(id)}">${inner(id)}</div>` }};
document.head.append(Object.assign(document.createElement('style'), {textContent: `
.sheet .goB{margin-top:4px;display:flex;flex-wrap:wrap;gap:3px 6px;align-items:center}.sheet .goB small{flex-basis:100%;font-size:var(--ls);line-height:1.25}.sheet .goB button{min-height:28px;padding:2px 8px;font-size:var(--fs);border-radius:6px}.sheet .goB .gb{background:#00795f;border-color:#00795f;color:#fff;font-weight:600;width:100%}.sheet .goB a{font-size:var(--ls)}.sheet.S .goB button{min-height:44px}.sheet.S .goB a{min-height:44px;display:inline-flex;align-items:center}`}));
const show = id => { for (const e of document.querySelectorAll('.goB')) if (e.dataset.k === id) e.innerHTML = inner(id) };
async function press(id, on) { const was = pend[id]; delete ask[id]; if (!Act.ready()) { const r = rows.get(id), s = r.sku || find(r)?.sku; msg[id] = Act.add('p:' + id, `${on ? 'Publish' : 'Undo publish'} ${s ? s + ' ' : ''}${Act.name(r.n)}${s ? '' : ` (code ${Act.code(id)})`}`); copied[id] = on; return show(id) }
  msg[id] = Act.local ? '' : 'Sending to the Asus…';
  pend[id] = {on, t: Date.now()}; show(id); const r = await Act.send(on ? 'publish' : 'unpublish', id);
  if (!r.ok) { if (was) pend[id] = was; else delete pend[id] } msg[id] = r.ok && !r.late ? '' : r.why; LS.set('goPend', pend); show(id); if (Act.local) setTimeout(() => window.reviewLoad?.(), 4000) }
document.addEventListener('click', e => { const a = e.target.closest('[data-see]'); if (a) { e.preventDefault(); location.hash = '#review'; window.reviewGo?.(a.dataset.see); return }
  const b = e.target.closest('.goB button'); if (!b) return; const id = b.closest('.goB').dataset.k, r = rows.get(id), g = b.dataset.go;
  if (g === 'go' && r.j.v !== 'Post') { ask[id] = 1; show(id); document.querySelector(`.goB[data-k="${CSS.escape(id)}"] button`)?.focus() } else if (g === 'no') { delete ask[id]; show(id) } else press(id, g !== 'undo') });
document.addEventListener('DOMContentLoaded', () => window.onReview?.(d => { by = new Map(d.items.flatMap(p => [[p.key, p], ...(p.sup || []).filter(s => !/^Maybe/.test(s.note)).map(s => [key({shop: s.shop === 'Reseller Hub' ? s.shop : s.shop + ' Dropshipping', url: s.u}), p])]));
  for (const [id, w] of Object.entries(pend)) { const r = rows.get(id), p = r && find(r); if (r && w.on === !!p?.asked || Date.now() - w.t > 864e5) delete pend[id] } LS.set('goPend', pend);
  for (const id in copied) { const r = rows.get(id); if (r && !!find(r)?.asked === copied[id]) { delete copied[id]; delete msg[id] } }
  for (const e of document.querySelectorAll('.goB')) e.innerHTML = inner(e.dataset.k) }));
})();

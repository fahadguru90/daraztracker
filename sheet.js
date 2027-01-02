/* The spreadsheet of Suggested and Posted, and the bigger picture that opens over the page. Used by both pages.
   Sheet(host, o) draws every row in one list over the full width of the page, which itself scrolls; the header stays at the top of the window and
   nothing scrolls sideways. Figures that belong together are stacked in one cell (o.layouts). In the header, a figure's name sorts by it and the
   group's button opens its explanations, sorting and filters. Columns menu, CSV of what is shown. Sort, filters and columns are kept in this browser.
   o: id, label, file, cols, layouts {L, M, S: [{t title, w width, c [column keys], two: in two columns, rest: [groups under the row on a phone]}]}, rowId(r), sort, dir,
      cmp {key: (x, y, dir)}, tie(x, y), open(r) (what Details shows), totals() ({key: html}), onSort(key, dir), empty(), active() and clear() (the page's own filters above the table).
   A column: k key, l label (CSV, Columns menu), s short label in the cell, v(r) value (sorting, filter, CSV), h(r) html, n number, t explanation, f filter: 'num', 'text', 'set' or none,
      blk 1: drawn without a label, fix always shown, off hidden at first, csv(r) other text for the CSV (null: not in it), sort 0: can't be sorted. */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), url = u => /^https:\/\//.test(u || '') ? esc(u) : '';
const LS = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
document.head.append(Object.assign(document.createElement('style'), {textContent: `
#darazView>main:has(.sheet){max-width:none;padding-inline:8px}#darazView section:has(.sheet){background:none;border:0;border-radius:0;padding:4px 0 0}#darazView>main>section:not(:has(.sheet)){max-width:1240px;margin-inline:auto}
.sheet{--fs:12px;--ls:11px;background:var(--panel);border:1px solid var(--line)}.sheet.big{--fs:13px;--ls:12px}
.sheet>table{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:var(--fs);line-height:1.28}
.sheet>table>*>tr>*{padding:4px 5px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);vertical-align:top;background:var(--panel);overflow-wrap:anywhere;white-space:normal}.sheet>table>*>tr>:last-child{border-right:0}
.sheet>table>tbody>tr>td{border-bottom:2px solid var(--line)}.sheet>table>tbody>tr:hover>td{background:var(--bg)}
.sheet>table>thead{position:sticky;top:var(--hd,57px);z-index:4}.sheet>table>thead>tr>th{position:static;cursor:default;background:var(--bg);border-bottom:2px solid var(--line);padding:3px 4px;font-size:var(--ls)}
.sheet th button{all:unset;box-sizing:border-box;cursor:pointer;color:var(--ink);font-size:var(--ls);line-height:17px}.sheet th button:focus-visible{outline:2px solid var(--acc)}
.sheet th .g{display:block;width:100%;font-weight:700;font-size:var(--fs);line-height:20px;border-radius:4px}.sheet th .g::after{content:' ▾';color:var(--mute)}.sheet th .g:hover{background:var(--line)}.sheet th .g.on,.sheet th .g.on::after{color:var(--acc)}
.sheet th .hs{display:flex;flex-wrap:wrap;gap:0 7px}.sheet th .hs button{color:var(--mute)}.sheet th .hs button:hover{text-decoration:underline}.sheet th .hs button[aria-pressed=true]{color:var(--acc);font-weight:700}
.sheet .ln{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 3px;break-inside:avoid;min-height:16px}.sheet .small{font-size:var(--ls);line-height:1.25}.sheet .dx .small{font-size:13px}.sheet [class*="k-at-"] i{flex:none}.sheet .ln i{font-style:normal;color:var(--mute);font-size:var(--ls)}.sheet .ln>span{margin-left:auto;text-align:right;font-variant-numeric:tabular-nums}
.sheet .two{columns:2;column-gap:12px;column-rule:1px solid var(--line)}.sheet .k-profit>span,.sheet .k-cprofit>span{font-weight:700}.sheet .k-cprofit i{color:var(--ink);font-weight:600}
.sheet .bk+.bk,.sheet .bk+.lns,.sheet .lns+.bk{margin-top:3px}.sheet .bk:empty{display:none}
.sheet .c-pic{text-align:center}.sheet .b-sku{font-weight:700;margin-top:2px;margin-inline:-4px;overflow-wrap:normal}.sheet [class*="k-at-"]{flex-wrap:nowrap}.sheet .b-sku i{font-style:normal;font-weight:400;color:var(--mute);font-size:var(--ls)}.sheet .b-n{font-weight:600}
.sheet .cl{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sheet .b-n a{color:var(--ink);text-decoration:none}.sheet .b-n a:hover{text-decoration:underline}
.sheet .det,.sheet .ph{margin:0 4px 3px 0;min-height:26px;padding:1px 7px;font-size:var(--fs);border-radius:6px}.sheet .b-det .det,.sheet .b-det .ph{width:100%}
.sheet .ic{padding:0 5px;margin:0 3px 3px 0;font-size:var(--ls);line-height:18px;gap:2px}.sheet .tag{display:inline-block;padding:0 6px;border-radius:999px;background:var(--acc);color:#fff;font-size:var(--ls);font-weight:600}
.sheet .stk{margin:2px 0;height:14px}
.sheet .pz{all:unset;display:block;width:50px;height:50px;margin:0 auto;border-radius:4px;overflow:hidden;cursor:zoom-in;background:var(--line)}.sheet .pz:focus-visible{outline:3px solid var(--acc)}.sheet .pz img,.sheet .no{display:block;width:50px;height:50px;object-fit:cover;margin:0 auto}.sheet .no{background:var(--line);border-radius:4px}
.sheet>table>tbody>tr.dx>td{white-space:normal;background:var(--panel)}.sheet .dx .more{margin:0;padding:8px 10px;font-size:13px;max-width:1100px}.sheet .dx .more th{position:static}.sheet .dx .more table{font-size:13px}
.sheet>table>tbody>tr.tot>td{background:var(--bg);font-weight:600}.sheet .lite td{color:var(--mute)}
.sheet .c-pic>.phx{margin:3px 0 0}.sheet .c-pic>.phx .row,.sheet .c-pic>.phx .top>:not(.openf){display:none}.sheet .c-pic>.phx .top{justify-content:center}.sheet .c-pic>.phx .openf{font-size:0;padding:1px 7px;min-height:24px}.sheet .c-pic>.phx .openf::before{content:'\\1F4C1';font-size:13px}
.sheet .fl{display:flex;flex-wrap:wrap;gap:0 10px;padding:3px 0;border-top:1px dashed var(--line)}.sheet .fl em{font-style:normal;font-weight:700;flex-basis:100%}.sheet .fl .lns{display:contents}.sheet .fl .ln{flex-wrap:nowrap}.sheet .fl .bk{flex-basis:100%;margin:0}.sheet .fl .b-bar{padding:3px 0}
.sheet.S{--fs:13px;--ls:12px;margin-inline:-8px;border-inline:0}.sheet.S>table,.sheet.S>table>thead,.sheet.S>table>tbody{display:block}.sheet.S colgroup{display:none}
.sheet.S>table>tbody>tr{display:grid;grid-template-columns:62px minmax(0,1fr) 112px;border-bottom:3px solid var(--line)}.sheet.S>table>tbody>tr>td{border-bottom:0}.sheet.S>table>tbody>tr>td:nth-child(3){border-right:0}.sheet.S>table>tbody>tr>td.rest,.sheet.S>table>tbody>tr.dx>td{grid-column:1/-1;border-right:0}
.sheet.S>table>thead>tr{display:grid;grid-template-columns:repeat(4,1fr)}.sheet.S th .g{min-height:44px;line-height:44px;text-align:center}.sheet.S th .hs,.sheet.M th .hs{display:none}.sheet.M th .g{min-height:32px;line-height:16px;padding:6px 0}.sheet th .g[aria-sort]{color:var(--acc)}
.sheet.S .ic{min-height:36px;min-width:44px;justify-content:center;margin:0 5px 5px 0}.sheet.S .det,.sheet.S .ph{min-height:44px}.sheet.S .b-det{display:flex;gap:8px}.sheet.S .fl .b-bar{flex:1 1 180px;align-self:center}.sheet.S .fl .b-det,.sheet.S .fl .b-sup{flex:0 0 auto}.sheet.S .fl .b-det button{padding-inline:18px;width:auto;margin:0}.sheet.S .b-li a,.sheet.S .b-sup a,.sheet.S .b-find a{display:inline-flex;align-items:center;min-height:44px;margin-right:12px}
.fpop{position:fixed;z-index:20;width:min(400px,calc(100vw - 16px));max-height:min(70dvh,560px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.3);padding:8px 12px 12px;overscroll-behavior:contain}
.fpop .fr{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,110px);gap:2px 8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line);font-size:14px}.fpop .fr p{grid-column:1/-1;margin:0;font-size:12px;color:var(--mute);line-height:1.35}
.fpop .fr span{display:flex;gap:4px}.fpop .fr button{min-height:36px;min-width:36px;padding:0;font-size:13px}.fpop input,.fpop select{width:100%;min-height:36px;padding:2px 6px;font-size:14px}.fpop input[aria-invalid=true]{border-color:var(--bad)}.fpop .on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.sbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px;position:relative}.sbar b{margin-right:auto}.sbar button,.sbar summary{min-height:40px;padding:6px 12px;font-size:14px}
.sbar details{margin:0}.sbar summary{display:flex;align-items:center;border:1px solid var(--line);border-radius:8px;color:var(--ink);background:var(--panel);list-style:none}.sbar summary::after{content:'▾';margin-left:6px}
.sbar .pop{position:absolute;right:0;top:100%;z-index:6;width:min(560px,100%);max-height:60dvh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.25)}.sbar details[open] .pop{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0 12px}
.sbar .pop label{display:flex;flex-direction:row;align-items:center;gap:8px;min-height:36px;color:var(--ink);font-size:14px;}.sbar .pop input{width:18px;height:18px;min-height:0}.sbar .pop p{grid-column:1/-1;margin:0 0 6px;display:flex;gap:8px}
@media(max-width:600px){.sbar button,.sbar summary,.fpop .fr button{min-height:44px;min-width:44px}.fpop input,.fpop select{min-height:44px;font-size:16px}}
#big{border:0;padding:0;margin:auto;max-width:none;max-height:none;width:min(96vw,1000px);background:var(--panel);color:var(--ink);border-radius:12px;overflow:hidden}#big::backdrop{background:rgba(5,10,25,.8)}
#big .f{position:relative;background:#fff}#big img{display:block;width:100%;height:calc(100dvh - 170px);object-fit:contain}
#big .x,#big .go{position:absolute;min-width:48px;min-height:48px;border-radius:50%;background:rgba(11,31,75,.85);color:#fff;border:0;font-size:22px;line-height:1;padding:0}#big .x{top:8px;right:8px}#big .go{top:calc(50% - 24px)}#big .prev{left:8px}#big .next{right:8px}#big [hidden]{display:none}
#big p{margin:0;padding:10px 14px;font-size:15px;max-height:96px;overflow:auto}#big small{color:var(--mute)}
#reviewView .pic{cursor:zoom-in}`}));

function test(c, f, r) {   // one column's filter; true when the row stays
  if (f == null || f === '') return true;
  const v = c.v(r);
  if (c.f === 'set') return String(v ?? '') === f;
  if (c.f === 'text') return String(v ?? '').toLowerCase().includes(f.trim().toLowerCase());
  const m = range(f); if (!m) return true;   // still typing
  return v != null && m(+v);
}
function range(s) {   // "100" or ">=100": 100 or more; "<50"; "=5"; "50-100"
  const m = /^\s*(<=|>=|<|>|=)?\s*(-?[\d,]*\.?\d+)\s*%?\s*(?:(?:-|to)\s*(-?[\d,]*\.?\d+)\s*%?)?\s*$/.exec(s); if (!m) return null;
  const a = +m[2].replace(/,/g, ''), b = m[3] == null ? null : +m[3].replace(/,/g, '');
  return b != null ? v => v >= a && v <= b : {'<': v => v < a, '<=': v => v <= a, '>': v => v > a, '=': v => Math.round(v) === a}[m[1]] || (v => v >= a);
}
const TALL = {L: 110, M: 190, S: 360};   // a row's height until one has been measured
window.Sheet = (host, o) => {
  const KEY = 'sheet-' + o.id, st = {sort: o.sort, dir: o.dir ?? -1, hide: [], show: [], f: {}, ...LS.get(KEY, {})}, by = new Map(o.cols.map(c => [c.k, c]));
  if (o.v && st.v !== o.v) { if ([].concat(o.was).includes(st.sort)) { st.sort = o.sort; st.dir = o.dir ?? -1 } st.v = o.v }   // a new first sorting; a sorting somebody chose stays
  for (const k of Object.keys(st.f)) if (!by.get(k)?.f) delete st.f[k];
  if (!by.has(st.sort) && !o.cmp?.[st.sort]) { st.sort = o.sort; st.dir = o.dir ?? -1 }
  const save = () => LS.set(KEY, st), opened = new Set(), tall = new Map(); let all = [], list = [], sig = '', lay = '', groups = [], rowH = 0, cols = [];
  const shown = c => c.fix || (c.off ? st.show.includes(c.k) : !st.hide.includes(c.k));
  host.innerHTML = `<div class="sbar"><b aria-live="polite"></b><button type="button" class="clr" hidden>Clear filters</button><details><summary>Columns</summary><div class="pop"></div></details><button type="button" class="csv" title="Every row and column shown now, as a file for Excel">Download CSV</button></div>
    <div class="sheet"><table aria-label="${esc(o.label)}"><colgroup></colgroup><thead></thead><tbody></tbody><tbody></tbody></table></div><p class="small none" hidden></p><div class="fpop" hidden></div>`;
  const q = s => host.querySelector(s), box = q('.sheet'), tb = q('table'), [tot, body] = tb.tBodies, pop = q('.pop'), fp = q('.fpop');
  const wide = () => box.clientWidth || innerWidth - 32, which = () => { const w = wide(); return w >= 1270 ? 'L' : w >= 740 ? 'M' : 'S' };
  const name = c => c.s || c.l, html = (c, r) => c.h ? c.h(r) : esc(c.v(r) ?? '');
  const figure = (c, h) => c.blk ? `<div class="bk b-${c.k}">${c.k === 'det' ? h : h ?? ''}</div>` : `<div class="ln k-${c.k}" data-k="${c.k}"><i>${esc(name(c))}</i><span>${h === '' || h == null ? '-' : h}</span></div>`;
  function stack(g, get) {   // the figures of one group; the lines that follow each other share a box, so that they can stand in two columns
    let out = '', lines = ''; const end = () => { if (lines) out += `<div class="lns${g.two ? ' two' : ''}">${lines}</div>`; lines = '' };
    for (const c of g.cols) { const h = get(c); if (h === undefined) continue; if (c.blk) { end(); out += figure(c, h) } else lines += figure(c, h) } end(); return out }
  const cells = get => groups.map(g => g.rest ? `<td class="rest">${g.rest.map(x => { const s = stack(x, get); return s ? `<div class="fl">${x.t ? `<em>${esc(x.t)}</em>` : ''}${s}</div>` : '' }).join('')}</td>` : `<td class="${g.cls}">${stack(g, get)}</td>`).join('');
  const line = r => { const id = o.rowId(r), on = opened.has(id);
    return `<tr data-item="${esc(id)}">${cells(c => c.k === 'det' ? `<button type="button" class="det" aria-expanded="${on}">Details</button>` + html(c, r) : html(c, r))}</tr>${on ? dx(r, id) : ''}` };
  const dx = (r, id) => `<tr class="dx"><td colspan="${groups.length}"><div class="more small" data-item="${esc(id)}">${o.open(r)}</div></td></tr>`;
  const inside = g => g.rest ? g.rest.flatMap(x => x.cols) : g.cols, sorts = c => c.v && c.sort !== 0;
  function head() {
    const l = which(), bigger = l === 'L' && wide() >= 1600; cols = o.cols.filter(shown);
    const now = JSON.stringify([l, bigger, cols.map(c => c.k)]); if (now === sig) return; sig = now; lay = l; rowH = 0; tall.clear(); fp.hidden = true;
    box.className = `sheet ${l}${bigger ? ' big' : ''}`; document.documentElement.style.setProperty('--hd', (document.querySelector('.views')?.offsetHeight || 0) + 'px');
    const ok = new Set(cols.map(c => c.k)), used = new Set(), take = g => ({...g, cols: g.c.filter(k => { used.add(k); return ok.has(k) }).map(k => by.get(k))});
    groups = o.layouts[l].map(g => g.rest ? {...g, rest: g.rest.map(take)} : take(g));
    const left = cols.filter(c => !used.has(c.k)), last = groups[groups.length - 1]; if (left.length) (last.rest ? last.rest[last.rest.length - 1] : last).cols.push(...left);   // never lose a figure
    groups = groups.filter(g => g.rest || g.cols.length); for (const g of groups) g.cls = [g.cols?.some(c => c.k === 'pic') && 'c-pic', g.cols?.some(c => c.k === 'post') && 'c-post'].filter(Boolean).join(' ');
    const sum = groups.reduce((s, g) => s + (g.w || 0), 0); q('colgroup').innerHTML = groups.map(g => `<col style="width:${(100 * g.w / sum).toFixed(3)}%">`).join('');
    tb.tHead.innerHTML = `<tr>${groups.map((g, i) => `<th scope="col"><button type="button" class="g" data-g="${i}" aria-haspopup="dialog" title="Explanations, sorting and filters">${esc(g.t)}</button><div class="hs">${inside(g).filter(sorts).map(c => `<button type="button" data-k="${c.k}" title="${esc(c.l + (c.t ? '. ' + c.t : '') + '. Click to sort')}">${esc(name(c))}<span></span></button>`).join('')}</div></th>`).join('')}</tr>`;
    pop.innerHTML = `<p><button type="button" data-all="1">Show all</button><button type="button" data-all="0">Back to normal</button></p>` + o.cols.filter(c => !c.fix).map(c => `<label><input type="checkbox" value="${c.k}"${shown(c) ? ' checked' : ''}>${esc(c.l)}</label>`).join('');
  }
  function marks() {
    for (const b of tb.tHead.querySelectorAll('.hs button')) { const on = b.dataset.k === st.sort; b.setAttribute('aria-pressed', on); b.lastChild.textContent = on ? st.dir < 0 ? ' ▼' : ' ▲' : '' }
    for (const b of tb.tHead.querySelectorAll('.g')) { const c = inside(groups[b.dataset.g]); b.classList.toggle('on', c.some(c => st.f[c.k])); lay !== 'L' && c.some(c => c.k === st.sort) ? b.setAttribute('aria-sort', 'other') : b.removeAttribute('aria-sort') }
    for (const e of fp.querySelectorAll('[data-f]')) { const v = st.f[e.dataset.f]; e.classList.toggle('on', !!v); if (by.get(e.dataset.f).f === 'num') e.setAttribute('aria-invalid', !!v && !range(v)) }
    for (const b of fp.querySelectorAll('[data-s]')) b.setAttribute('aria-pressed', b.dataset.s === st.sort && +b.dataset.d === st.dir);
  }
  function menu(i, at) {   // a group's figures: what they mean, sorting and filters
    if (!fp.hidden && fp.dataset.g === i) { fp.hidden = true; return }
    const sets = c => [...new Set([...all.map(r => String(c.v(r) ?? '')).filter(Boolean), ...(st.f[c.k] ? [st.f[c.k]] : [])])].sort();
    fp.dataset.g = i; fp.setAttribute('role', 'dialog'); fp.setAttribute('aria-label', groups[i].t);
    fp.innerHTML = inside(groups[i]).filter(c => c.v && (sorts(c) || c.f)).map(c => { const v = st.f[c.k] ?? '', L = `aria-label="Filter ${esc(c.l)}" data-f="${c.k}"`;
      return `<div class="fr"><b>${esc(c.l)}</b><span>${sorts(c) ? `<button type="button" data-s="${c.k}" data-d="1" aria-label="${esc(c.l)}, lowest first">▲</button><button type="button" data-s="${c.k}" data-d="-1" aria-label="${esc(c.l)}, highest first">▼</button>` : ''}</span>${c.f === 'set' ? `<select ${L}><option value="">All</option>${sets(c).map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : c.f ? `<input ${L} value="${esc(v)}" placeholder="${c.f === 'num' ? 'min' : 'contains'}" autocomplete="off">` : '<i></i>'}${c.t ? `<p>${esc(c.t)}</p>` : ''}</div>` }).join('') + '<p class="small" style="margin:8px 0 0">Number filters: 100 = 100 or more, &lt;100 = under 100, 50-100 = between.</p>';
    fp.hidden = false; let b = at.getBoundingClientRect(); if (b.bottom > innerHeight - 320) { scrollBy(0, b.top - 140); b = at.getBoundingClientRect() } fp.style.top = b.bottom + 4 + 'px'; fp.style.left = Math.max(8, Math.min(b.left, document.documentElement.clientWidth - fp.offsetWidth - 8)) + 'px'; fp.style.maxHeight = Math.max(200, innerHeight - b.bottom - 16) + 'px'; marks();
  }
  function sorted(a) {
    const {sort: k, dir: d} = st, c = by.get(k), own = o.cmp?.[k], tie = o.tie || (() => 0); if (own) return a.sort((x, y) => own(x, y, d));
    const v = new Map(a.map(r => [r, c.v(r) ?? null]));
    return a.sort((x, y) => { const p = v.get(x), s = v.get(y); if ((p === null || p === '') !== (s === null || s === '')) return p === null || p === '' ? 1 : -1; return (typeof p === 'string' ? p.localeCompare(s) : p - s) * d || tie(x, y) });   // blanks last
  }
  const high = r => tall.get(o.rowId(r)) || rowH || TALL[lay];
  const measure = trs => { const hs = trs.map(tr => tr.offsetHeight); trs.forEach((tr, i) => { if (hs[i]) tall.set(tr.dataset.item, hs[i]) }); return hs };
  function draw(rows) {
    if (rows) all = rows;
    head(); marks();
    const on = cols.filter(c => c.f && st.f[c.k]); list = sorted(all.filter(r => on.every(c => test(c, st.f[c.k], r))));
    const n = on.length + (o.active?.() || 0), t = o.totals?.();
    q('.sbar b').textContent = list.length === all.length ? `${list.length.toLocaleString()} product${list.length === 1 ? '' : 's'}` : `${list.length.toLocaleString()} of ${all.length.toLocaleString()} products`;
    q('.clr').hidden = !n; q('.clr').textContent = `Clear filters (${n})`; q('.none').hidden = !!list.length; q('.none').textContent = list.length ? '' : o.empty?.() || 'No products match these filters.';
    tot.innerHTML = t ? `<tr class="tot">${cells(c => t[c.k])}</tr>` : '';
    // the rows near the view in full; the others only with SKU and name (so that the scrollbar and the browser's own find cover the whole list) until they come near
    near.disconnect(); let from = 0, y = -body.getBoundingClientRect().top - 900; while (y > 0 && from < list.length - 1) y -= high(list[from++]);
    let to = from, room = innerHeight + 1800; if (list.length <= 60) { from = 0; to = list.length } else while (room > 0 && to < list.length) room -= high(list[to++]);
    body.innerHTML = list.map((r, i) => i >= from && i < to || opened.has(o.rowId(r)) ? line(r) : `<tr class="lite" data-i="${i}" style="height:${high(r)}px"><td>${esc(r.sku || '')}</td><td colspan="${groups.length - 1}">${esc(r.n)}</td></tr>`).join('');
    const hs = measure([...body.querySelectorAll('tr[data-item]')]).filter(Boolean); if (!rowH && hs.length) { rowH = Math.round(hs.reduce((a, b) => a + b, 0) / hs.length); for (const tr of body.querySelectorAll('.lite')) tr.style.height = high(list[tr.dataset.i]) + 'px' }
    for (const tr of body.querySelectorAll('.lite')) near.observe(tr);
  }
  const near = new IntersectionObserver(es => { const ids = []; for (const e of es) if (e.isIntersecting && e.target.isConnected) { near.unobserve(e.target); const r = list[e.target.dataset.i], p = e.target.previousElementSibling; e.target.outerHTML = line(r); ids.push(p ? p.nextElementSibling : body.firstElementChild) } if (ids.length) measure(ids) }, {rootMargin: '1200px 0px'});
  new ResizeObserver(() => { if (all.length && box.clientWidth) { const s = sig; head(); if (s !== sig) draw() } }).observe(box);
  function top() { const y = host.getBoundingClientRect().top - (document.querySelector('.views')?.offsetHeight || 0); if (y < 0) scrollBy(0, y) }
  function sort(k, d) { st.sort = k; st.dir = d; save(); o.onSort?.(k, d) }
  tb.tHead.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) return menu(b.dataset.g, b); const k = b.dataset.k, c = by.get(k); sort(k, k === st.sort ? -st.dir : c.n || o.cmp?.[k] ? -1 : 1); top(); draw() });
  fp.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sort(b.dataset.s, +b.dataset.d); top(); draw() });
  let wait; fp.addEventListener('input', e => { const k = e.target.dataset.f; if (!k) return; if (e.target.value) st.f[k] = e.target.value; else delete st.f[k]; save(); clearTimeout(wait); wait = setTimeout(() => { top(); draw() }, e.target.matches('select') ? 0 : 200) });
  document.addEventListener('click', e => { if (!fp.hidden && !e.composedPath().some(x => x === fp || x === tb.tHead)) fp.hidden = true });
  host.addEventListener('keydown', e => { if (e.key === 'Escape' && !fp.hidden) { fp.hidden = true; tb.tHead.querySelector(`[data-g="${fp.dataset.g}"]`)?.focus() } });
  addEventListener('hashchange', () => { fp.hidden = true });
  body.addEventListener('mouseover', e => { const l = e.target.closest('.ln'); if (l && !l.title) { const c = by.get(l.dataset.k); l.title = c.l + (c.t ? '. ' + c.t : '') } });
  body.addEventListener('click', e => { const b = e.target.closest('.det'); if (!b) return; const tr = b.closest('tr'), id = tr.dataset.item, on = !opened.has(id);
    if (on) { opened.add(id); tr.insertAdjacentHTML('afterend', dx(all.find(r => o.rowId(r) === id), id)) } else { opened.delete(id); if (tr.nextElementSibling?.matches('.dx')) tr.nextElementSibling.remove() } b.setAttribute('aria-expanded', on) });
  const pick = (k, on) => { const c = by.get(k); st.hide = st.hide.filter(x => x !== k); st.show = st.show.filter(x => x !== k); if (c.off && on) st.show.push(k); if (!c.off && !on) st.hide.push(k); if (!on) delete st.f[k] };
  pop.addEventListener('change', e => { pick(e.target.value, e.target.checked); save(); draw(); pop.querySelector(`[value="${e.target.value}"]`)?.focus() });
  pop.addEventListener('click', e => { const a = e.target.dataset.all; if (a == null) return; if (a === '1') { st.hide = []; st.show = o.cols.filter(c => c.off).map(c => c.k) } else { st.hide = []; st.show = []; for (const c of o.cols) if (c.off) delete st.f[c.k] } save(); draw() });
  document.addEventListener('click', e => { const d = q('details'); if (d.open && !e.composedPath().includes(d)) d.open = false });
  q('details').addEventListener('keydown', e => { if (e.key === 'Escape') { e.currentTarget.open = false; q('summary').focus() } });
  q('.clr').onclick = () => { st.f = {}; save(); fp.hidden = true; o.clear?.(); draw() };
  q('.csv').onclick = () => {
    const c = cols.filter(c => (c.v || c.csv) && c.csv !== null), cell = v => { v = v == null ? '' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v); if (/^[=+\-@\t]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v };
    const text = '\ufeff' + [c.map(c => c.l), ...list.map(r => c.map(c => (c.csv || c.v)(r)))].map(l => l.map(cell).join(',')).join('\r\n'), d = new Date(), z = n => String(n).padStart(2, '0');
    const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'})), download: `${o.file}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.csv`}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };
  return {draw, sort, state: st, top};
};

/* ---- the columns that both tables share ---- */
const rs = n => n == null ? '' : 'Rs ' + Math.round(n).toLocaleString('en-PK'), pic = r => /^pics\/\d+\.jpg$/.test(r.pic || '') ? r.pic : /^https:\/\//.test(r.pic || '') ? r.pic : '';
const MARK = {c: ['✓', 'you said: same product'], j: ['☑', 'judged the same product from the ad'], p: ['📷', 'same photo']};
const ads = r => (r.lowi || []).filter(x => url(x.url)), search = r => 'https://www.daraz.pk/catalog/?q=' + encodeURIComponent(r.kw || r.n) + '&sort=priceasc';
const ad = r => ads(r)[0]?.url || (r.top || []).find(t => !t.sponsored)?.url;
/* What one order costs at the supplier, its charge and the packing included: the only supplier price that is shown (fkay1, 2 Jan 2027). */
Sheet.fin = r => r.cost == null ? null : r.cost + (r.hf || 0) + (r.hk || 0) + (r.np ? 0 : 30);
Sheet.cols = {
  pic: {k: 'pic', l: 'Picture', blk: 1, fix: 1, csv: null, h: r => { const p = pic(r), t = `${r.sku || 'No SKU yet'} · ${r.n}`; return p ? `<button type="button" class="pz" data-cap="${esc(t)}" aria-label="Bigger picture of ${esc(t)}"><img src="${esc(p)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>` : '<span class="no"></span>' }},
  sku: {k: 'sku', l: 'SKU', blk: 1, fix: 1, f: 'text', v: r => r.sku || '', h: r => `${r.sku ? esc(r.sku) : '<i>No SKU yet</i>'}`},
  n: {k: 'n', l: 'Product', s: 'Name', blk: 1, f: 'text', v: r => r.n, h: r => { const a = url(ad(r)); return `<div class="cl" title="${esc(r.n)}">${a ? `<a href="${a}" target="_blank" rel="noopener">${esc(r.n)}</a>` : esc(r.n)}</div>` }},
  ads: {k: 'ads', l: 'Daraz ads', blk: 1, t: 'The Daraz ads of the same product, with their price in Rs. ✓ you said same, ☑ checked by picture, 📷 same photo', v: r => ads(r).length || null, n: 0, sort: 0, csv: r => ads(r).map(x => x.url).join(' '),
    h: r => { const a = ads(r), t = !a.length && url(ad(r)); return a.map((x, i) => `<a class="ic dz" href="${url(x.url)}" target="_blank" rel="noopener" title="Daraz ad ${i + 1}: ${rs(x.p)}${x.v ? ' · variant ' + esc(x.v) : ''}${x.h && x.h !== 'listing' ? ' · ' + esc(x.h) : ''}${x.s ? ' · ' + esc(x.s) : ''}${MARK[x.st] ? ' · ' + MARK[x.st][1] : ''}">${rs(x.p).slice(3)}${MARK[x.st] ? ' ' + MARK[x.st][0] : ''}</a>`).join('') + (t ? `<a href="${t}" target="_blank" rel="noopener">Daraz ad</a>` : '') }},
  find: {k: 'find', l: 'Daraz search', blk: 1, t: 'Searches Daraz for this product, cheapest first', csv: search, h: r => `<a href="${esc(search(r))}" target="_blank" rel="noopener">Search Daraz</a>`},
  bar: calc => ({k: 'bar', l: 'Where the price goes', blk: 1, t: 'Blue: dropshipper, charges included. Orange: Daraz fees. Green: profit. Red line: the Daraz price, when costs go past it', csv: null, h: r => { const k = calc(r); if (!k) return '';
    const used = r.cost + k.charges + k.pack + k.sf, W = Math.max(k.price, used), seg = (v, c, l) => v > 0 ? `<div style="width:${(v / W * 100).toFixed(1)}%;background:var(${c})" title="${l}: ${rs(v)}"></div>` : '';
    return `<div class="stk">${seg(r.cost + k.sf + k.pack, '--s1', 'Dropshipper, all in')}${seg(k.charges, '--s2', 'Daraz fees')}${seg(k.profit, '--s4', 'Profit')}${k.profit < 0 ? `<span class="mk" style="left:${(k.price / W * 100).toFixed(1)}%"></span>` : ''}</div>` }}),
  det: {k: 'det', l: 'Details', blk: 1, fix: 1, csv: null, h: r => r.h ? `<button type="button" class="ph" data-h="${+r.h}">History</button>` : ''}};
/* The lowest price without a loss: the fees that follow the price, and Daraz's handling fee of that price band. */
Sheet.breakEven = (k, cost, fees) => { if (!k) return null; const t = 1 + fees.tax_on_fees, part = (k.charges - k.h * t) / k.price;
  for (const [cap, h] of [[500, 10], [1000, 15], [2000, 20], [Infinity, 60]]) { const p = Math.ceil((cost + k.sf + k.pack + h * t) / (1 - part) - 1e-9); if (p <= cap) return p } return null };

/* ---- to post or not: Post, Maybe or Skip for a product, from the numbers on the page ---- */
const RULES = {   // the only place with the limits; the Rules box changes them for this browser
  upProfit: [20, 'Skip when the profit at the competing price is under Rs', 1], upDemand: [15, 'Post needs at least this many sold a month per seller', 1], upStock: [5, 'Post needs at least this many at the supplier, when the number is known', 1],
  skipProfit: [30, 'Skip when the profit is under Rs'], skipMargin: [5, 'Skip when the profit % is under'], skipUnits: [10, 'Skip when this many sold below your break-even price, and that is most of the sales'],
  postProfit: [100, 'Post needs a profit of at least Rs'], postRough: [2000, 'or, with less profit per sale, a rough profit a month of at least Rs'], postMargin: [15, 'Post needs a profit % of at least'], postUnits: [10, 'Post needs at least this many sold'], postRecent: [1, 'Post needs at least this many sold in 30 days, when that is known'],
  postRoom: [10, 'Post needs a price that can fall by this % before a loss'], postStock: [5, 'Post needs at least this many at the supplier, when the number is known']};
const WAY = () => LS.get('post-way', 'up') === 'old' ? 'old' : 'up';   // 'up': Upload first, at the competing price; 'old': at the usual Daraz price
const limits = () => { const own = LS.get('post-rules', {}), out = {}; for (const k in RULES) out[k] = Number.isFinite(own?.[k]) ? own[k] : RULES[k][0]; return out };
let L = limits();
const int = n => Math.round(n).toLocaleString('en-PK'), sureAd = x => 'cjp'.includes(x.st || '-');
Sheet.VERDICTS = ['Post', 'Maybe', 'Skip']; Sheet.byUp = (x, y, d = -1) => (Sheet.VERDICTS.indexOf(x.j.v) - Sheet.VERDICTS.indexOf(y.j.v)) * -d || ((x.cmp?.d ?? -1) - (y.cmp?.d ?? -1)) * d || (y.cmp?.g ?? -1e9) - (x.cmp?.g ?? -1e9); Sheet.search = search;
Sheet.unsure = r => !r.ss && (r.lowi || []).some(x => !sureAd(x) && x.k > 0);   // ads that sold, but nobody has confirmed that they are this product
/* The whole sum in whole rupees that add up exactly: the parts are rounded so that price - parts = the profit shown. */
Sheet.sum = (k, cost) => { if (!k || cost == null) return null;
  const P = Math.round(k.price), g = Math.round(k.profit), x = [cost + k.sf + k.pack, k.com, k.pay, k.h, k.tax, k.wht].map(v => Math.round(v * 1e6) / 1e6), y = x.map(Math.floor); let left = P - g - y.reduce((a, b) => a + b, 0);
  for (const i of x.map((v, i) => i).sort((a, b) => (x[b] - y[b]) - (x[a] - y[a]))) { if (left <= 0) break; y[i]++; left-- }
  const [c, com, pay, h, tax, wht] = y; return {P, g, c, com, pay, h, tax, wht, f: com + pay + h + tax + wht, t: P - g} };
/* v: the verdict, why: one plain line, be: break-even, room: how far the price can fall in %, low: cheapest ad that is surely the same, rough: profit a month */
Sheet.judge = (r, k, fees) => {
  const be = k ? Sheet.breakEven(k, r.cost, fees) : null, room = be ? (k.price - be) / k.price * 100 : null, ads = (r.lowi || []).filter(sureAd), low = ads.length ? Math.min(...ads.map(x => x.p)) : null;
  const under = be ? ads.filter(x => x.p < be).reduce((s, x) => s + (x.k || 0), 0) : 0, sold = r.ss || 0, m = k ? k.margin * 100 : 0, p = k ? Math.round(k.profit) : 0, unsure = Sheet.unsure(r) || r.m > 0 && !r.ver;
  const rough = k && r.s30 != null && r.sn ? k.profit * r.s30 / (r.sn + 1) : null, out = (v, why) => ({v, why, be, room, low, rough});
  const c = r.cmp;
  if (WAY() === 'up' && c) {   // the same rule as competing.verdict(): change both together
    const thin = c.g < 50 ? '; thin: one return can eat several sales' : '', say = (v, why) => out(v, why + (v !== 'Skip' && r.check ? '; check before the first order' : ''));
    if (r.nd && !r.by || !r.stock || r.cost == null || c.no) return out(c.v, c.w);
    if (c.g == null) return out('Maybe', 'Daraz commission not known');
    if (c.g < 0) return out('Skip', `Loses Rs ${int(-c.g)} at the competing price`);
    if (c.g < L.upProfit) return out('Skip', `Only Rs ${int(c.g)} profit at the competing price`);
    if (r.qty != null && r.qty < L.upStock) return say('Maybe', `Supplier has only ${int(r.qty)} left`);
    return c.d < L.upDemand ? say('Maybe', `Weak demand: ${c.d} a month per seller, Rs ${int(c.g)} profit${thin}`) : say('Post', `${c.d} a month per seller, Rs ${int(c.g)} profit${thin}`);
  }
  const none = r.nd && !r.by ? 'No supplier sends it to Daraz' : !r.stock ? 'Out of stock at the supplier' : !k ? 'No Daraz price to compare with' : !sold && !unsure ? 'No sales yet' : p < 0 ? `Loses Rs ${int(-p)} per sale` : p < L.skipProfit ? `Only Rs ${int(p)} profit` : m < L.skipMargin ? `Only ${m.toFixed(1)}% profit`
    : under >= L.skipUnits && under > sold / 2 ? `Most buyers pay less than your break-even price (Rs ${int(be)})` : '';
  if (none) return out('Skip', none);
  const hold = [   // [how near it is to the limit, 0 to 1; what holds it back]
    [unsure ? 0 : 1, 'Not sure the Daraz ad is the same product'], [sold / L.postUnits, `Only ${int(sold)} sold so far`], [r.s30 == null || r.s30 >= L.postRecent ? 1 : r.s30 / L.postRecent * .5 + .2, r.s30 ? `Only ${int(r.s30)} sold in 30 days` : 'None sold lately'], [rough >= L.postRough ? 1 : p / L.postProfit, `Profit is only Rs ${int(p)}`], [m / L.postMargin, `Profit is only ${m.toFixed(1)}%`],
    [room / L.postRoom, `A price drop of ${room.toFixed(0)}% makes a loss`], [r.qty == null ? 1 : r.qty / L.postStock, `Supplier has only ${int(r.qty)} left`], [r.cchk ? .99 : 1, 'Daraz category needs a check']].filter(x => x[0] < 1).sort((a, b) => a[0] - b[0]);
  return hold.length ? out('Maybe', hold[0][1]) : out('Post', `${r.s30 ? int(r.s30) + ' sold in 30 days' : int(sold) + ' sold so far'}, Rs ${int(p)} profit${r.check ? '; check before the first order' : ''}`) };

/* ---- the columns of that, for both tables. A row has j (judge), w (sum), be (break-even at the price of the sum) and rt (commission used) ---- */
const SHOPS = [['Oshi Dropshipping', 'Oshi'], ['DZ Dropshipping', 'DZ'], ['Reseller Hub', 'Reseller Hub']];
const col = (k, l, w, v, x = {}) => ({k, l, w, n: 1, f: 'num', v, h: r => { const n = v(r); return n == null ? '-' : n < 0 ? `<span class="neg">−${int(-n)}</span>` : int(n) }, ...x}), pct = (v, d = 0) => v == null ? '-' : v.toFixed(d) + '%';
function offer(r, shop, by) {   // what this supplier asks: {cost, state, why, used, url}
  const o = (r.offers || []).filter(o => o.shop === shop), at = by(r), x = o.find(o => at && o.url === at.url) || o[0], me = at && at.shop === shop && at.url;
  if (x) return {cost: x.total, url: x.url, used: !!me && x.url === me, state: x.nd ? 'not sent to Daraz' : x.stock ? '' : 'out'};
  if (r.nd && r.shop === shop) return {cost: r.ot ?? r.oc, url: r.url, state: 'not sent to Daraz'};
  if (me) return {cost: Sheet.fin(r), url: me, used: true, state: r.gone ? 'not listed any more' : r.stock ? '' : 'out'};
  const y = (r.maybe || []).find(y => y.shop === shop); return y ? {cost: y.total ?? y.cost, url: y.url, state: '?', why: 'Maybe the same: ' + y.why} : null;
}
Object.assign(Sheet.cols, {
  post: x => ({k: 'post', l: 'Post?', blk: 1, t: 'Post, Maybe or Skip, by the rules in the Rules box', v: r => r.j.v, h: r => `<span class="v${r.j.v}">${r.j.v}</span>`, ...x}),
  why: {k: 'why', l: 'Reason', blk: 1, f: 'text', v: r => r.j.why, h: r => esc(r.j.why)},
  rough: col('rough', 'Rough profit a month', 160, r => r.j.rough, {s: 'Est./month', t: 'An estimate: profit x what the same product sold in 30 days, shared between its sellers and you. Empty when the 30-day sales are not known'}),
  s30: col('s30', 'Sold in 30 days', 120, r => r.s30 ?? null, {s: '30 days', t: 'Sold in the last 30 days by the ads that are surely the same product'}),
  sn: col('sn', 'Sellers', 78, r => r.sn ?? null, {t: 'How many sellers have an ad that is surely the same product'}),
  shops: by => SHOPS.map(([shop, l]) => ({k: 'at-' + l, l: l + ' price', w: l.length > 6 ? 150 : 128, n: 1, f: 'num', t: 'Green tick: the supplier used for the profit. The price includes the supplier\'s charges',
    v: r => { const x = offer(r, shop, by); return x && !x.state ? x.cost : null }, csv: r => { const x = offer(r, shop, by); return !x ? '' : x.state ? `${x.cost ?? ''} (${x.state === '?' ? x.why : x.state})` : x.cost },
    s: {'Reseller Hub': 'R. Hub'}[l] || l, h: r => { const x = offer(r, shop, by); if (!x) return '-'; const u = url(x.url), n = x.cost == null ? '' : int(x.cost), t = x.why || (n ? 'Its charges are included' : ''), s = x.state;
      return `<span class="sp" title="${esc(t)}">${u ? `<a href="${u}" target="_blank" rel="noopener">${n || 'Open'}${s === '?' ? ' ?' : ''}</a>` : n}${x.used ? ' <b class="ok" aria-label="used for the profit">✓</b>' : ''}${s && s !== '?' ? `<small>${s}</small>` : ''}</span>` }})),
  sum: (first, at) => [col('cprice', first, 110, r => r.w?.P, {s: 'Price', t: 'The calculation starts here, ' + at}), col('cost', 'Dropshipper, all in', 140, r => r.w?.c ?? Sheet.fin(r), {s: '− Dropship.', t: 'What one order costs at the dropshipper, all its charges included'}),
    col('rate', 'Commission %', 118, r => r.rt * 100, {s: 'Comm.', t: 'est. = an estimate, Daraz\'s own rate for this category is not confirmed', h: r => (r.rt * 100).toFixed(1) + '%' + (r.cest ? ' est.' : '')}), col('com', 'Commission Rs', 120, r => r.w?.com, {s: '− Commiss.'}), col('payf', 'Payment fee', 106, r => r.w?.pay, {s: '− Payment', t: 'Daraz payment fee, 2.25%'}), col('hand', 'Handling fee', 108, r => r.w?.h, {s: '− Handling', t: 'Daraz handling fee, by price'}), col('tax', 'Tax on fees', 100, r => r.w?.tax, {s: '− Fee tax', t: 'Sales tax of 15% on commission, payment and handling fees'}), col('wht', 'Tax held back', 112, r => r.w?.wht, {s: '− Tax held', t: 'Income tax that Daraz holds back'}),
    col('costs', 'Total costs', 100, r => r.w?.t, {s: 'All costs', t: 'Dropshipper, all in, and everything Daraz takes'}), col('cprofit', 'PROFIT', 92, r => r.w?.g, {s: '= Profit', t: 'Price minus total costs', cls: 'pos'}),
    col('roi', 'Profit on money put in', 166, r => r.w && r.w.c ? r.w.g / r.w.c * 100 : null, {s: 'Return', t: 'Profit as a share of what you pay the dropshipper, charges included', h(r) { return pct(this.v(r)) }}), col('be', 'Break-even price', 132, r => r.be ?? null, {s: 'Break-even', t: 'The lowest price without a loss'})],
  comp: [col('cp', 'Competing price', 130, r => r.cmp?.p, {s: 'Competing', t: 'The price of the same ad that sells most in 30 days. Yours has to stand just under it', h: r => { const c = r.cmp; return c?.p == null ? '-' : url(c.url) ? `<a href="${url(c.url)}" target="_blank" rel="noopener" title="${esc(`${c.s}, ${c.bu} sold in 30 days`)}">${int(c.p)}</a>` : int(c.p) }}),
    col('cg', 'Profit at that price', 130, r => r.cmp?.g, {s: 'Profit there', t: 'Profit when you sell Rs 1 under the competing price'}), col('cl', 'Cheapest ad that sells', 150, r => r.cmp?.lp, {s: 'Low, sold', t: 'The lowest price at which the same product sold in the last 30 days'}),
    col('cd', 'Sold a month per seller', 150, r => r.cmp?.d ?? null, {s: 'Per seller/mo', t: 'Demand per seller: sold in 30 days by the same ads, shared between their sellers and you', h: r => r.cmp?.d ?? '-'}), col('cn', 'Sellers that sold it', 130, r => r.cmp?.n ?? null, {s: 'Active sellers', t: 'Sellers that sold the same product in the last 30 days'}),
    {k: 'cs', l: 'Seller note', blk: 1, f: 'text', t: 'One strong seller: has over 70% of the last 30 days and 1,000 reviews or more', v: r => r.cmp?.st ? `One strong seller: ${r.cmp.sh}% of sales` : '', h: r => r.cmp?.st ? `<span class="small">One strong seller: ${r.cmp.sh}% of sales</span>` : ''}],
  market: [col('low', 'Cheapest same ad', 176, r => r.j.low, {s: 'Cheapest', t: 'The cheapest Daraz ad that is surely the same product. Red with ▼: under your break-even price', h: r => r.j.low == null ? '-' : (r.j.be && r.j.low < r.j.be ? `<span class="neg" title="Under your break-even price">${int(r.j.low)} ▼</span>` : int(r.j.low))}), col('room', 'Price can fall by', 128, r => r.j.room, {s: 'Can fall', t: 'How far the usual Daraz price can fall before you lose money', h: r => pct(r.j.room)})]});
/* The buttons All, Post, Maybe, Skip and the Rules box above Suggested; the table itself goes into #sheetBox. Returns draw(rows). */
Sheet.postBar = (host, now, pick, changed) => {
  host.innerHTML = `<div class="vb"><span></span><details><summary>Rules</summary><div class="rules"><label>Judge by<select data-way="1"><option value="up">Upload first: profit at the competing price, demand per seller</option><option value="old">The earlier rule: profit at the usual Daraz price</option></select></label>${Object.entries(RULES).map(([k, [d, l, n]]) => `<label data-for="${n ? 'up' : 'old'}">${esc(l)}<input type="number" min="0" step="any" inputmode="decimal" data-r="${k}"></label>`).join('')}<button type="button">Back to normal</button></div></details></div><div id="sheetBox"></div>`;
  const box = host.querySelector('.rules'), fill = () => { for (const i of box.querySelectorAll('input')) i.value = L[i.dataset.r]; box.querySelector('select').value = WAY(); for (const l of box.querySelectorAll('[data-for]')) l.hidden = l.dataset.for !== WAY() }; fill();
  box.addEventListener('input', e => { if (e.target.dataset.way) { LS.set('post-way', e.target.value); fill(); changed(); return } const own = LS.get('post-rules', {}), v = parseFloat(e.target.value); if (v >= 0) own[e.target.dataset.r] = v; else delete own[e.target.dataset.r]; LS.set('post-rules', own); L = limits(); changed() });
  box.addEventListener('focusout', fill);
  box.querySelector('button').onclick = () => { LS.set('post-rules', {}); LS.set('post-way', 'up'); L = limits(); fill(); changed() };
  const bar = host.querySelector('.vb span'); bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; pick(b.dataset.v); bar.querySelector(`[data-v="${b.dataset.v}"]`)?.focus() };
  return rows => { bar.innerHTML = ['', ...Sheet.VERDICTS].map(v => `<button type="button" data-v="${v}" aria-pressed="${now() === v}">${v || 'All'} <b>${rows.filter(r => !v || r.j.v === v).length.toLocaleString()}</b></button>`).join('') };
};
document.head.append(Object.assign(document.createElement('style'), {textContent: `
.vb{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;margin:0 0 12px}.vb>span{display:flex;flex-wrap:wrap;gap:8px}.vb details{margin:0}.vb summary{display:flex;align-items:center;min-height:44px;padding:6px 12px;font-size:15px}.vb details[open]{flex-basis:100%}
.vb .rules [hidden]{display:none}.vb .rules{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px 16px;align-items:end;border:1px solid var(--line);border-radius:8px;padding:12px}
.sheet td.c-post .b-post{font-weight:700;text-align:center;border-radius:4px;padding:2px 0;margin-bottom:2px}.sheet .b-post:has(.vPost){background:light-dark(#c9efe0,#14574a)}.sheet .b-post:has(.vMaybe){background:light-dark(#ffeab0,#574712)}.sheet .b-post:has(.vSkip){background:light-dark(#e3e7ee,#28345a);color:var(--mute)}
.sheet .sp small{display:block;font-size:11px;color:var(--mute);line-height:1.15}.sheet .sp .ok{color:light-dark(#007a63,#3fd0b4)}.sheet.S .sp small{display:inline}`}));

/* ---- the bigger picture ---- */
const big = Object.assign(document.createElement('dialog'), {id: 'big'}); big.setAttribute('aria-label', 'Bigger picture');
big.innerHTML = '<div class="f"><img alt="" referrerpolicy="no-referrer"><button type="button" class="x" aria-label="Close">✕</button><button type="button" class="go prev" aria-label="Previous picture">‹</button><button type="button" class="go next" aria-label="Next picture">›</button></div><p></p>'; document.body.append(big);
let set = [], pos = 0, cap = ''; const im = big.querySelector('img');
function see(i) { pos = (i + set.length) % set.length; const x = set[pos], many = set.length > 1; if (x.small) im.src = x.small; else im.removeAttribute('src');
  const l = new Image(); l.referrerPolicy = 'no-referrer'; l.onload = () => { if (set[pos] === x) im.src = x.src }; l.onerror = () => { if (set[pos] === x && !x.small) im.alt = 'This picture did not load' }; im.alt = cap; l.src = x.src;   // the small one shows until the big one is there, and stays if there is none
  big.querySelector('p').innerHTML = esc(cap) + (many || x.t ? ` <small>${[x.t && esc(x.t), many && `${pos + 1} of ${set.length}`].filter(Boolean).join(' · ')}</small>` : ''); for (const b of big.querySelectorAll('.go')) b.hidden = !many }
window.bigPic = (list, i, title) => { if (!list.length) return; set = list; cap = title; see(i); document.documentElement.style.overflow = 'hidden'; big.showModal() };
big.addEventListener('close', () => { document.documentElement.style.overflow = ''; im.removeAttribute('src') });
big.addEventListener('click', e => { if (e.target === big || e.target.closest('.x')) big.close(); else if (e.target.closest('.prev')) see(pos - 1); else if (e.target.closest('.next')) see(pos + 1) });
big.addEventListener('keydown', e => { if (set.length > 1 && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); see(pos + (e.key === 'ArrowLeft' ? -1 : 1)) } });
const bigger = u => u.replace(/^(pics\/\d+)\.jpg$/, '$1-600.jpg');
document.addEventListener('click', e => {
  const z = e.target.closest('.pz'), a = e.target.closest('.phx .row a'), v = e.target.closest('#reviewView img.pic');
  if (z) { const u = z.firstChild.getAttribute('src'), mine = {src: bigger(u), small: u}, more = window.localPics?.(z.closest('tr').dataset.item) || []; bigPic(more.length ? more : [mine], 0, z.dataset.cap) }
  else if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const l = [...a.parentElement.querySelectorAll('a')]; bigPic(l.map(x => ({src: x.href, small: x.firstChild.src, t: x.title})), l.indexOf(a), [...a.closest('.phx').querySelectorAll('.sku, .sku+span')].map(x => x.textContent).join(' · ')) }
  else if (v && v.getAttribute('src') !== '#') { const c = v.closest('.card'), l = [...c.querySelectorAll('img.pic')]; bigPic(l.map(x => ({src: x.src, t: x.alt})), l.indexOf(v), c.querySelector('.nm')?.textContent || '') }
});
})();

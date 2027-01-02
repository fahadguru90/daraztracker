// Saves the Orders tab's data. Used only on the website (the page itself holds no data and no key).
// Not connected: this browser only. Connected: a PRIVATE GitHub repository, so every device sees the same orders.
//   orders.json  written by this page     daraz.json  written by the PC with live Daraz status     awb/*  PDFs and payment screenshots
if (!window.claude) {
  const ls = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { localStorage.setItem(k, v); }, del(k) { try { localStorage.removeItem(k); } catch {} }};
  let conn = null; try { conn = JSON.parse(ls.get('ordersRepo')); } catch {}
  const copy = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x)), subs = [], wait = ms => new Promise(r => setTimeout(r, ms));
  const mix = (a, b) => { for (const k in b) if (k !== '__proto__') b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? mix(a[k], b[k]) : a[k] = b[k]; return a; };
  let state = {}, sha = null, feed = null, loaded = false, dead = null, wrote = 0;
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
  async function api(path, opt = {}, c = conn) {
    let r; try { r = await fetch('https://api.github.com/repos/' + c.repo + path, {cache: 'no-store', ...opt, headers: {Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', ...opt.headers}}); } catch { throw new Error('no internet connection'); }
    if (r.ok) return r.status === 204 ? null : r.json();
    const e = new Error({401: 'the storage key is wrong or has expired', 403: 'GitHub refused this for now, try again shortly', 404: 'not found in the storage'}[r.status] || 'GitHub answered ' + r.status); e.status = r.status; throw e;
  }
  async function getFile(path, c = conn) { // {bytes, sha} or null
    try { let f = await api('/contents/' + path, {}, c); const s = f.sha; if (!f.content) f = await api('/git/blobs/' + s, {}, c); return {bytes: un64(f.content), sha: s}; } catch (e) { if (e.status === 404) return null; throw e; }
  }
  const text = f => JSON.parse(new TextDecoder().decode(f.bytes));
  const putFile = (path, bytes, s, msg) => api('/contents/' + path, {method: 'PUT', body: JSON.stringify({message: msg, content: b64(bytes), ...(s ? {sha: s} : {})})});
  const fire = () => { if (loaded) subs.forEach(f => f()); };
  async function pull() {
    const f = await getFile('orders.json'), d = await getFile('daraz.json');
    if (queue.length || running || Date.now() - wrote < 8000 && loaded) return; // our own newer change wins
    state = f ? text(f) : {}; sha = f?.sha || null; feed = d ? text(d) : null; loaded = true; fire();
  }
  const apply = (s, {op, path, data}) => {
    if (op === 'delete') delete s[path]; else if (op === 'set') s[path] = copy(data); else { if (!s[path]) throw new Error('this order was deleted on another device'); mix(s[path], copy(data)); }
  };
  const queue = []; let running = false;
  async function run() { // one save at a time; if another device saved first, read its copy and add our change to it
    if (running) return; running = true;
    while (queue.length) {
      const jobs = queue.splice(0);
      try {
        for (let n = 0; ; n++) {
          const next = copy(state), bad = []; for (const j of jobs) try { apply(next, j); } catch (e) { bad.push([j, e]); }
          try {
            if (conn) { sha = (await putFile('orders.json', new TextEncoder().encode(JSON.stringify(next)), sha, 'Orders update')).content.sha; wrote = Date.now(); } else ls.set('ordersData', JSON.stringify(next));
            state = next; for (const j of jobs) { const b = bad.find(x => x[0] === j); b ? j.no(b[1]) : j.ok(); } fire(); break;
          } catch (e) { if (!conn || ![409, 422].includes(e.status) || n > 4) throw e; await wait(400 * (n + 1)); const f = await getFile('orders.json'); state = f ? text(f) : {}; sha = f?.sha || null; }
        }
      } catch (e) { jobs.forEach(j => j.no(e)); }
    }
    running = false;
  }
  const change = (op, path, data) => new Promise((ok, no) => { queue.push({op, path, data, ok, no}); run(); });
  const snap = (path, id) => { const v = path === 'daraz/feed' ? feed : state[path]; return {id, exists: v != null, data: () => copy(v ?? undefined), metadata: {fromCache: false}}; };
  const doc = path => ({set: d => change('set', path, d), update: d => change('update', path, d), delete: () => change('delete', path), onSnapshot: (f, no) => on(() => f(snap(path, path.split('/')[1])), no)});
  const on = (f, no) => { subs.push(f); if (dead) no?.(dead); else if (loaded) setTimeout(f); };
  const db = {doc, collection: c => ({add: d => doc(c + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).set(d), onSnapshot: (f, no) => on(() => f({docs: Object.keys(state).filter(k => k.startsWith(c + '/')).map(k => snap(k, k.slice(c.length + 1))), metadata: {fromCache: false}}), no)})};

  const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('orders', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onerror = () => no(new Error('this browser cannot keep files')); o.onsuccess = () => { const t = o.result.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => { o.result.close(); ok(q.result); }; t.onerror = () => no(new Error('the file could not be kept')); }; });
  const EXT = {'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp'}, okId = id => /^awb\/[\w.-]+$/.test(id);
  const assets = {
    async upload(b, o = {}) { const type = o.type || b.type, ext = EXT[type]; if (!ext) throw new Error('use a PDF, PNG or JPG file'); const id = 'awb/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext; conn ? await putFile(id, new Uint8Array(await b.arrayBuffer()), null, 'File') : await idb('readwrite', s => s.put(b, id)); return {id}; },
    async read(id) { if (!okId(id)) throw new Error('The file could not be opened.'); if (!conn) { const b = await idb('readonly', s => s.get(id)); if (!b) throw new Error('The file is not on this device.'); return b; } const f = await getFile(id); if (!f) throw new Error('The file is missing.'); const e = id.split('.').pop(); return new Blob([f.bytes], {type: Object.keys(EXT).find(k => EXT[k] === e) || 'application/pdf'}); },
    async delete(id) { if (!okId(id)) return; if (!conn) return idb('readwrite', s => s.delete(id)); const f = await getFile(id); if (f) await api('/contents/' + id, {method: 'DELETE', body: JSON.stringify({message: 'Remove file', sha: f.sha})}); }
  };
  const downloads = {async save({filename, data}) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }};
  window.claude = {use: async n => ({db, assets, downloads})[n] || null};

  // Moves what this browser holds into the private repository, then switches to it.
  async function connect(repo, token) {
    repo = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$|\/$/g, ''); token = token.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w-]{20,}$/.test(token)) throw new Error('check the repository name and the key');
    const c = {repo, token}, info = await api('', {}, c); if (!info.private) throw new Error('that repository is public. Orders hold buyer addresses, so it must be private');
    if (info.permissions && !info.permissions.push) throw new Error('the key can only read. Give it Contents: read and write');
    const mine = conn ? {} : state, f = await getFile('orders.json', c), there = f ? text(f) : {}, old = conn; conn = c;
    try {
      const add = Object.entries(mine).filter(([k, v]) => !v.sample && !(k in there) && !(k.startsWith('orders/') && Object.values(there).some(o => o.orderNo && o.orderNo === v.orderNo)));
      for (const [, v] of add) for (const id of [v.awb?.id, ...(v.paid || []).map(p => p.proof)].filter(Boolean)) { const b = await idb('readonly', s => s.get(id)).catch(() => null); if (b && !await getFile(id)) await putFile(id, new Uint8Array(await b.arrayBuffer()), null, 'File'); }
      if (add.length || !f) await putFile('orders.json', new TextEncoder().encode(JSON.stringify({...there, ...Object.fromEntries(add)})), f?.sha, 'Orders update');
      ls.set('ordersRepo', JSON.stringify(c)); ls.del('ordersData');
    } catch (e) { conn = old; throw e; }
  }
  const E = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
  const box = E('<div class="note" style="display:block"></div>'); document.querySelector('main').prepend(box);
  function status(err) {
    box.replaceChildren(); const say = (t, b) => { const p = document.createElement('span'); p.textContent = t; if (b) p.className = 'bad'; box.append(p); };
    if (conn && !err) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    if (err) say('Your saved orders could not be opened: ' + err.message + '. ', 1); else say('Orders are saved in this browser only for now. Connect your private storage to see them on every device and to get live Daraz status. ');
    const b = E('<button type="button">Connect storage</button>'); b.onclick = form; box.append(b);
  }
  function form() {
    box.replaceChildren(E(`<form><h3>Connect private storage</h3><p class="soft" style="margin:6px 0">Make a private repository on GitHub, then a key that can read and write only that repository. The key stays in this browser.</p>
<p style="margin:0 0 10px"><a href="https://github.com/new?name=daraz-orders&visibility=private" target="_blank" rel="noopener">Make the private repository</a>, then <a href="https://github.com/settings/personal-access-tokens/new?name=daraz-orders&contents=write" target="_blank" rel="noopener">make the key</a> (Only select repositories: daraz-orders. Contents: read and write)</p>
<div class="fg"><label>Repository<input id="c-repo" value="fahadguru90/daraz-orders" autocomplete="off"></label><label>Key<input id="c-key" type="password" autocomplete="off"></label></div><p class="bad" id="c-err" role="alert"></p><div class="end"><button class="go">Connect</button></div></form>`));
    box.firstElementChild.onsubmit = async e => { e.preventDefault(); const b = box.querySelector('.go'); b.disabled = true; try { await connect(document.getElementById('c-repo').value, document.getElementById('c-key').value); location.reload(); } catch (x) { document.getElementById('c-err').textContent = 'Not connected: ' + x.message; b.disabled = false; } };
  }
  status();
  if (!conn) { try { state = JSON.parse(ls.get('ordersData')) || {}; } catch { state = {}; } loaded = true; addEventListener('storage', e => { if (e.key === 'ordersData') { state = JSON.parse(e.newValue || '{}'); fire(); } if (e.key === 'ordersRepo') location.reload(); }); }
  else {
    const go = () => pull().then(() => status(), e => { status(e); if (e.status === 401) dead = e; });
    go(); setInterval(() => document.hidden || go(), 60000); document.addEventListener('visibilitychange', () => document.hidden || go());
  }
  window.exampleOrders = () => {
    const at = (d, h) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return +x; }, step = (d, h, text) => ({at: at(d, h), text});
    const mk = (n, d, status, x) => ({orderNo: '10000000000000' + n, tracking: 'EXAMPLE-00000000' + n, orderedAt: at(d, 9), supplier: 'Oshi', status, statusAt: {[status]: at(d + 2, 12)}, items: [{sku: 'FK-0061', name: 'Fridge storage boxes', qty: 1, price: 1659, cost: 866}], paid: [], recv: [], refunds: [], tx: {}, sample: true, ...x});
    const paid = d => [{amount: 909, target: 909, at: at(d, 13), ref: 'EXAMPLE'}];
    return {ex1: mk(1, 0, 'New', {shipBy: at(2, 18), live: {status: 'Pending', detail: '', at: at(0, 9), steps: []}}),
      ex2: mk(2, -4, 'Shipped', {paid: paid(-4), live: {status: 'Shipped', detail: 'At the Lahore hub', at: at(-1, 16), steps: [step(-3, 12, 'Dropped at the Karachi warehouse'), step(-2, 9, 'Left Karachi'), step(-1, 16, 'At the Lahore hub')]}}),
      ex3: mk(3, -8, 'Delivered', {paid: paid(-8), statusAt: {Delivered: at(-1, 15)}, live: {status: 'Delivered', detail: '', at: at(-1, 15), steps: []}}),
      ex4: mk(4, -18, 'Delivered', {paid: paid(-18), statusAt: {Delivered: at(-15, 15)}, live: {status: 'Delivered', detail: '', at: at(-15, 15), steps: []}})};
  };
}

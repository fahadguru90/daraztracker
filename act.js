/* Sends what fkay1 presses to the Asus (actions.py). On the Asus's own page straight to it; from a phone as a signed message through ntfy.sh.
   A phone is set up once with a link made on the Asus's own page (#phone=<id>.<topic>.<key>); the key stays in this browser and is never sent.
   Act.send(act, item, note) -> {ok, why}; Act.local: this is the Asus's own page; Act.ready(): this browser can send; Act.pend: presses on their way. */
(() => {
const LS = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }};
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), enc = new TextEncoder();
function setup() { const m = /^#phone=([0-9a-f]{4})\.([A-Za-z0-9]{16})\.([\w-]{22})$/.exec(location.hash); if (!m) return; if (!local) { LS.set('actPhone', {d: m[1], topic: m[2], key: m[3]}); window.Act && (Act.fresh = true) } history.replaceState(null, '', '#review'); dispatchEvent(new HashChangeEvent('hashchange')) }
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sign = async (key, text) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(key), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']), enc.encode(text)));
const wait = ms => new Promise(r => setTimeout(r, ms));
const PHONES = false;   // 1 Jan 2027: ntfy.sh refuses messages from this website (403 "blocked"), so phone presses wait for another way
const HOW = 'Here the buttons collect in a bar at the bottom. "Send with GitHub" opens GitHub with everything filled in: sign in with the account this website belongs to and tap Create. The Asus does it within about 2 minutes. On the Asus itself (localhost:8095) one tap is enough.';
// the line for the chat (chat_press.py reads it back)
const name = s => String(s || '').replace(/\s+/g, ' ').replace(/[()"]/g, '').trim().slice(0, 60).trim();
const code = s => { let h = 0x811c9dc5; for (const b of enc.encode(s)) h = Math.imul(h ^ b, 0x01000193) >>> 0; return h.toString(16).padStart(8, '0') };
async function copy(line) { line = line.replace(/[^\S\n]+/g, ' ').trim(); let ok = false; try { await navigator.clipboard.writeText(line); ok = true } catch (e) {
    const t = Object.assign(document.createElement('textarea'), {value: line, readOnly: true}); t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy') } catch (e) {} t.remove() }
  return ok ? 'Copied. Paste it in the chat with Claude.' : 'Copying didn\'t work here. Write this in the chat with Claude: ' + line }
async function send(act, item, note = '') {
  if (local) { try { return await (await fetch('/act', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({act, item, note})})).json() } catch (e) { return {ok: false, why: 'The Asus did not answer. Try again in a minute.'} } }
  const p = LS.get('actPhone', null); if (!p) return {ok: false, why: HOW, setup: true};
  const n = hex(crypto.getRandomValues(new Uint8Array(12))), m = JSON.stringify({act, item, note, n, t: Date.now()});
  try { const r = await fetch('https://ntfy.sh/' + p.topic, {method: 'POST', body: JSON.stringify({d: p.d, m, s: await sign(p.key, m)})}); if (!r.ok) throw r.status }
  catch (e) { return {ok: false, why: 'Not sent: no connection, or the relay is busy. Try again in a minute.'} }
  for (const s of [2, 2, 3, 4, 6, 8]) {   // the Asus answers, signed too
    await wait(s * 1000);
    try { const t = await (await fetch(`https://ntfy.sh/${p.topic}A/json?poll=1&since=10m`, {cache: 'no-store'})).text();
      for (const l of t.split('\n')) { if (!l) continue; try { const b = JSON.parse(JSON.parse(l).message), a = JSON.parse(b.m); if (a.n === n && b.s === await sign(p.key, b.m)) return {ok: a.ok === true, why: String(a.why || '').slice(0, 200)} } catch (e) {} } } catch (e) {}
  }
  return {ok: true, late: true, why: 'Sent. The Asus hasn\'t answered yet: it is off or busy. It takes the press when it is back, within 12 hours.'};
}
window.Act = {local, send, copy, code, name, PHONES, ready: () => local || PHONES && !!LS.get('actPhone', null), HOW, forget: () => localStorage.removeItem('actPhone')};
addEventListener('hashchange', setup); setup();

/* Off the Asus (fkay1, 1 Jan 2027: use GitHub, where the website is): presses collect in a bar at the bottom. "Send with GitHub" opens GitHub's own "new issue"
   page with them filled in; gh_press.py on the Asus runs it when the repository's owner sent it, answers and closes it. The copy line for the chat stays as second way. */
if (!local) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), owner = location.hostname.split('.')[0], repo = owner + '/' + location.pathname.split('/')[1];
  let B = LS.get('actBar', {l: {}, n: '', sent: 0}), told = '', polls = 0, timer = null;
  const bar = document.createElement('div'); bar.id = 'actBar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Presses to send');
  document.head.append(Object.assign(document.createElement('style'), {textContent: `
#actBar{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--panel,#fff);color:var(--ink,#111);border-top:2px solid #00795f;box-shadow:0 -4px 16px #0002;padding:10px 12px;font-size:15px;line-height:1.35}#actBar[hidden]{display:none}#actBar>div{max-width:900px;margin:0 auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center}#actBar p{margin:0;flex:1 1 260px}
#actBar a,#actBar button{min-height:44px;padding:8px 14px;border-radius:8px;font:inherit;font-weight:600;display:inline-flex;align-items:center}#actBar a{background:#00795f;color:#fff;text-decoration:none}body.actb{padding-bottom:var(--acth,120px)}body.actb #rvPairs .ans{bottom:var(--acth,120px)}`}));
  const lines = () => Object.values(B.l), fresh = () => { B.n = hex(crypto.getRandomValues(new Uint8Array(12))); B.sent = 0 }, keep = () => LS.set('actBar', B);
  const href = () => `https://github.com/${repo}/issues/new?title=${encodeURIComponent(`Daraz buttons: ${lines().length} press${lines().length > 1 ? 'es' : ''}`)}&body=${encodeURIComponent(lines().join('\n') + '\n\nNo. ' + B.n)}`;
  function draw() { const n = lines().length; bar.hidden = !n && !told; document.body.classList.toggle('actb', !bar.hidden); if (bar.hidden) return;
    bar.innerHTML = `<div>${n ? `<p>${told ? `<b>${esc(told)}</b><br>` : ''}${B.sent ? 'On GitHub tap <b>Create</b>, then come back. It says here when the Asus has done it, in about 2 minutes.' : `<b>${n} press${n > 1 ? 'es' : ''} ready.</b> Opens GitHub, tap Create there. Anyone can read it.`}</p><a href="${esc(href())}" target="_blank" rel="noopener" data-b="send">${B.sent ? 'Open GitHub again' : 'Send with GitHub'}</a><button type="button" data-b="copy">No GitHub here? Copy instead</button><button type="button" data-b="clear">Clear</button>`
      : `<p role="status"><b>${esc(told)}</b></p><button type="button" data-b="ok">OK</button>`}</div>`;
    document.body.style.setProperty('--acth', bar.offsetHeight + 'px') }
  Act.add = (k, line) => { const l = {...B.l, [k]: line.replace(/\s+/g, ' ').trim()}, was = B; B = {l, n: '', sent: 0}; fresh();
    if (Object.keys(l).length > 40 || href().length > 7000) { B = was; return 'That is enough for one time. Send the ones in the bar below first.' } told = ''; keep(); draw(); return 'Ready to send, in the bar below.' };
  Act.drop = k => { if (!(k in B.l)) return false; delete B.l[k]; fresh(); told = ''; keep(); draw(); return true };
  bar.addEventListener('click', async e => { const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return;
    if (b === 'send') { B.sent = Date.now(); polls = 0; keep(); setTimeout(draw, 300); next(25000); return }
    if (b === 'copy') { told = await copy(lines().join('\n')); if (/^Copied/.test(told)) { B.l = {}; fresh() } }
    else { told = ''; if (b === 'clear') { B.l = {}; fresh() } } keep(); draw() });
  // has the Asus answered? Read from GitHub's public list, only while this page is looked at
  const next = ms => { clearTimeout(timer); timer = setTimeout(ask, ms) };
  async function ask() { if (!B.sent || document.hidden || polls++ > 14) return; const n = B.n;
    try { const api = 'https://api.github.com/repos/' + repo + '/issues', l = await (await fetch(`${api}?state=all&creator=${owner}&per_page=10&sort=created`, {cache: 'no-store'})).json(), x = l.find(i => String(i.body).includes('No. ' + n));
      if (x?.state === 'closed') { const c = await (await fetch(`${api}/${x.number}/comments`, {cache: 'no-store'})).json(), a = c.filter(i => i.user?.id === x.user.id).pop();
        if (B.n === n) { told = a ? a.body === 'Done' ? 'Done on the Asus. The website shows it in a few minutes.' : String(a.body).slice(0, 400) : 'Closed without an answer.'; B.l = {}; fresh(); keep(); draw() } return } } catch (e) {}
    next(20000) }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && B.sent) { polls = 0; next(1500) } });
  const put = () => { document.body.append(bar); draw(); if (B.sent && Date.now() - B.sent < 36e5) next(1500) }; if (document.body) put(); else addEventListener('DOMContentLoaded', put);
}

/* A QR code for the setup link: version 5, level L, mask 0, up to 106 letters. Returns an svg. */
Act.qr = text => {
  const data = [...enc.encode(text)], N = 37; if (data.length > 106) return '';
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1) };
  put(4, 4); put(data.length, 8); data.forEach(b => put(b, 8)); for (let i = 0; i < 4 && bits.length < 864; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; cw.length < 108; i++) cw.push(i % 2 ? 17 : 236);
  const E = [], G = []; let x = 1; for (let i = 0; i < 255; i++) { E[i] = x; G[x] = i; x <<= 1; if (x > 255) x ^= 285 } const mul = (a, b) => a && b ? E[(G[a] + G[b]) % 255] : 0;
  let g = [1]; for (let i = 0; i < 26; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, E[i]) }); g = h }
  const r = [...cw, ...Array(26).fill(0)]; for (let i = 0; i < 108; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f) }) } const all = [...cw, ...r.slice(108)];
  const M = Array.from({length: N}, () => Array(N).fill(null)), set = (y, c, v) => { if (y >= 0 && c >= 0 && y < N && c < N) M[y][c] = v ? 1 : 0 };
  for (const [y, c] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) set(y + i, c + j, i >= 0 && i < 7 && j >= 0 && j < 7 && (i % 6 === 0 || j % 6 === 0 || i > 1 && i < 5 && j > 1 && j < 5));
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(30 + i, 30 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < N - 8; i++) { M[6][i] = 1 - i % 2; M[i][6] = 1 - i % 2 }
  const F = [...'111011111000100'].map(Number); for (let i = 0; i < 15; i++) { const [a, b] = i < 6 ? [8, i] : i === 6 ? [8, 7] : i === 7 ? [8, 8] : i === 8 ? [7, 8] : [14 - i, 8]; M[a][b] = F[i]; if (i < 7) M[N - 1 - i][8] = F[i]; else M[8][N - 15 + i] = F[i] } M[N - 8][8] = 1;
  let k = 0, up = true; const at = i => (all[i >> 3] ?? 0) >> (7 - i % 8) & 1;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const y = up ? N - 1 - i : i; for (const d of [c, c - 1]) if (M[y][d] === null) { M[y][d] = at(k++) ^ ((y + d) % 2 === 0 ? 1 : 0) } } up = !up }
  return `<svg viewBox="0 0 45 45" width="270" height="270" role="img" aria-label="Setup code" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h45v45H0z"/><path fill="#000" d="${M.flatMap((l, y) => l.map((v, c) => v ? `M${c + 4} ${y + 4}h1v1h-1z` : '')).join('')}"/></svg>`;
};
})();

// Money rules. No page code in here, so it can be tested on its own.
const Logic = (() => {
  const DEAD = ['Returned', 'Failed delivery', 'Cancelled'], DONE = ['Delivered', ...DEAD];
  const STATUS = ['New', 'Sent to supplier', 'Shipped', ...DONE];
  const CONFIG = {commission: 14.8, cycleEnd: 0, delay: 5,
    suppliers: [{name: 'Oshi', pct: 5, min: 30, cutoff: '14:00', link: 'https://portal.oshidropship.com/checkout_daraz'}, {name: 'DZ', pct: 0, min: 40, cutoff: '11:00', link: ''}, {name: 'Reseller Hub', pct: 0, min: 0, cutoff: '', link: ''}]};
  const UNSET = 'Supplier not set'; // never guess who to pay
  const sum = (a, f) => (a || []).reduce((t, x) => t + (+f(x) || 0), 0), r = Math.round;
  const sale = o => sum(o.items, i => i.price * i.qty);
  const cost = o => sum(o.items, i => i.cost * i.qty);
  const supplier = (o, c) => c.suppliers.find(s => s.name === o.supplier) || {name: o.supplier, pct: 0, min: 0, cutoff: '', link: ''};
  const charge = (o, c) => { if (o.charge != null) return o.charge; const s = supplier(o, c), k = cost(o); return k ? r(Math.max(s.min || 0, k * (s.pct || 0) / 100)) : 0; };
  // Daraz fee estimate: same rates as the profit tracker (commission, 2.25% payment fee, handling per item, 15% tax on fees, 2% withholding).
  function fees(o, c) {
    const pct = (o.commission ?? c.commission) / 100, s = sale(o);
    const com = s * pct, pay = s * .0225, hand = sum(o.items, i => i.qty * (i.price <= 500 ? 10 : i.price <= 1000 ? 15 : i.price <= 2000 ? 20 : 60));
    return {Commission: r(com), 'Payment fee': r(pay), Handling: hand, 'Tax on fees': r((com + pay + hand) * .15), 'Withholding tax': r(s * .02)};
  }
  const txs = o => Object.values(o.tx || {});
  const dead = o => DEAD.includes(o.status);
  const real = o => txs(o).length > 0 && (dead(o) || txs(o).some(t => t.amount > 0));
  function net(o, c) { // what Daraz should pay for this order in total
    if (real(o)) return Math.round(sum(txs(o), t => t.amount) * 100) / 100;
    if (dead(o)) return -(o.darazCharges || 0);
    if (o.darazNet != null) return o.darazNet;
    return r(sale(o) - sum(Object.values(fees(o, c)), x => x));
  }
  const last = a => a && a.length ? a[a.length - 1] : null;
  const left = (target, list) => { const l = last(list), d = target - (l ? l.target : 0); return Math.abs(d) < .5 ? 0 : d; };
  const due = (o, c) => o.status === 'Cancelled' ? (last(o.paid)?.target || 0) : cost(o) + charge(o, c);
  function money(o, c) {
    const D = due(o, c), T = net(o, c), F = o.supplierRefund || 0;
    const paid = sum(o.paid, p => p.amount), got = sum(o.recv, p => p.amount), back = sum(o.refunds, p => p.amount);
    const toPay = left(D, o.paid), toGet = left(T, o.recv), toRefund = left(F, o.refunds);
    const spent = paid + toPay + (o.status === 'Cancelled' && !paid ? 0 : o.other || 0), income = got + toGet + back + toRefund;
    const noCost = o.status !== 'Cancelled' && (o.items || []).some(i => i.cost == null);
    return {due: D, net: T, paid, got, back, toPay, toGet, toRefund, noCost, invested: paid + (o.paid?.length ? o.other || 0 : 0), profit: income - spent, spent,
      told: !!o.recv?.length, closed: DONE.includes(o.status) && !!o.recv?.length && !noCost && !toPay && !toGet && !toRefund};
  }
  // Daraz's own wording -> our step. Unknown wording is shown as it is and moves nothing.
  function stage(t) {
    t = String(t || '').replace(/_/g, ' ');
    return /cancel/i.test(t) ? 'Cancelled' : /fail|lost|damaged/i.test(t) ? 'Failed delivery' : /return|shipped back/i.test(t) ? 'Returned' : /not delivered|undelivered|out for delivery/i.test(t) ? 'Shipped' : /delivered/i.test(t) ? 'Delivered' : /ready to ship|to be shipped|to ship/i.test(t) ? '' : /shipped|transit|hub|dispatched|handed/i.test(t) ? 'Shipped' : '';
  }
  // One order from the Daraz feed -> the fields to change on ours (or a whole new order). null when nothing is new.
  function merge(o, f, known) {
    const live = {status: String(f.status || ''), detail: String(f.detail || ''), at: +f.at || 0, steps: (f.steps || []).slice(-40).map(s => ({at: +s.at || 0, text: String(s.text || '')}))};
    const st = stage(live.status), at = live.at || Date.now(), out = {};
    if (!o) return {orderNo: String(f.orderNo), tracking: f.tracking || '', orderedAt: +f.orderedAt || at, shipBy: +f.shipBy || null, supplier: f.supplier || UNSET, status: st || 'New', statusAt: {[st || 'New']: at}, live,
      items: (f.items || []).map(i => { const k = known(i.sku || ''); return {sku: i.sku || '', name: i.name || k.name || '', qty: +i.qty || 1, price: +i.price || k.price || 0, cost: i.cost ?? k.cost ?? null}; }), commission: null, charge: f.charge ?? null, other: 0, darazNet: null, payOn: null, notes: '', paid: [], recv: [], refunds: [], tx: {}, ...(f.awb ? {awb: {id: f.awb, name: 'AWB.pdf'}} : {})};
    if (JSON.stringify([o.live?.status, o.live?.detail, o.live?.at, o.live?.steps]) !== JSON.stringify([live.status, live.detail, live.at, live.steps])) out.live = live;
    if (st && st !== o.status && live.status !== (o.live?.status || '')) { out.status = st; out.statusAt = {[st]: at}; }
    if (f.tracking && !o.tracking) out.tracking = f.tracking;
    if (f.shipBy && !o.shipBy) out.shipBy = +f.shipBy;
    if (f.awb && !o.awb) out.awb = {id: f.awb, name: 'AWB.pdf'};
    return Object.keys(out).length ? out : null;
  }
  // What fkay1 has to do for an order. Empty when it only has to wait.
  function needs(o, c, payouts = {}) {
    const m = money(o, c), a = [], s = o.supplier, rs = n => 'Rs ' + Math.abs(r(n)).toLocaleString('en-US'), early = ['New', 'Sent to supplier'].includes(o.status);
    if (m.closed) return a;
    if (s === UNSET) a.push('Choose the supplier with Edit');
    else if (m.noCost) a.push(`Add ${s}’s price for this product`);
    if (m.toPay > 0 && !m.noCost && s !== UNSET) a.push(`Pay ${s} ${rs(m.toPay)}`);
    if (!o.awb && early) a.push('Add the AWB PDF');
    if (o.status === 'New' && !m.toPay && !m.noCost && o.awb) a.push(`Send the order and AWB to ${s}`);
    if (early && o.shipBy && o.shipBy < Date.now()) a.push('Shipping is late, check with ' + s);
    if (m.toRefund > 0) a.push(`Get ${rs(m.toRefund)} back from ${s}`);
    if (DONE.includes(o.status) && (m.toGet || !m.told)) {
      const g = groups([o], payouts, c).dated[0];
      if (dead(o) && !m.toGet) a.push('Enter what Daraz paid, 0 if nothing');
      else if (!g || g.date <= iso(new Date())) a.push(m.toGet < 0 ? `Daraz takes back ${rs(m.toGet)}, confirm it` : 'Enter how much Daraz paid you');
    }
    return a;
  }
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  function payDay(ts, c) { // weekly cycle; money lands `delay` days after it ends, weekend moves to Monday
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (c.cycleEnd - d.getDay() + 7) % 7 + c.delay);
    if (d.getDay() === 6) d.setDate(d.getDate() + 2); else if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    return iso(d);
  }
  function groups(orders, payouts, c) { // [{date, list:[{o, amount}], total}], plus orders with no date yet
    const by = {}, waiting = [];
    for (const o of orders) {
      const m = money(o, c); if (!m.toGet) continue;
      if (!DONE.includes(o.status) && !o.payOn) { waiting.push({o, amount: m.toGet}); continue; }
      let at = o.statusAt?.[o.status] || o.orderedAt || Date.now(), d = o.payOn || payDay(at, c);
      while (payouts['daraz-' + d]) { const n = day(d); n.setDate(n.getDate() + 7); d = iso(n); }
      (by[d] ||= []).push({o, amount: m.toGet});
    }
    return {waiting, dated: Object.keys(by).sort().map(date => ({date, list: by[date], total: sum(by[date], x => x.amount)}))};
  }
  const gap = (p, id, orders) => p.actual - sum(orders, o => sum((o.recv || []).filter(e => e.payout === id), e => e.amount));
  function readAwb(t) { // best guess from the PDF text; the person checks it before saving
    t = t.replace(/\s+/g, ' ');
    const skus = [...new Set(t.match(/FK-\d{4}(?:-[A-Z0-9]+)*/g) || [])];
    const order = (t.match(/order\s*(?:no|number|id|#)?\.?\s*[:#]?\s*(\d{9,18})\b/i) || t.match(/\b(\d{14,16})\b/) || [])[1] || '';
    let tr = '';
    for (const m of [...t.matchAll(/(?:tracking|awb|air ?way ?bill|consignment|\bCN)\s*(?:no|number|id|#)?\.?[\s:#]{0,4}([A-Z0-9][A-Z0-9-]{8,28})/gi), ...t.matchAll(/\b(PK-?[A-Z0-9-]{9,28})\b/g)])
      if ((m[1].match(/\d/g) || []).length >= 6 && m[1] !== order) { tr = m[1]; break; }
    return {orderNo: order, tracking: tr, skus};
  }
  // Column names differ between Daraz exports, so match on what each one means.
  const COLS = {order: [/^order\s*(no|number|id)\b/i, /^order$/i], amount: [/^amount/i, /net amount|payout amount/i], type: [/fee name|transaction type|fee type/i, /^type$|description/i],
    date: [/transaction date/i, /date/i], no: [/transaction (no|number|id)/i], item: [/order item/i], statement: [/statement/i], paid: [/paid/i]};
  function readTx(rows) {
    let h = -1, map = {};
    for (let i = 0; i < Math.min(rows.length, 25) && h < 0; i++) {
      const m = {}, cells = (rows[i] || []).map(x => String(x ?? '').trim());
      for (const k in COLS) for (const rx of COLS[k]) { const j = cells.findIndex((x, n) => rx.test(x) && !(k === 'order' && /item/i.test(x)) && !(k === 'amount' && /VAT|WHT/i.test(x) && !/includ/i.test(x))); if (j >= 0) { m[k] = j; break; } }
      if (m.order != null && m.amount != null) { h = i; map = m; }
    }
    if (h < 0) return null;
    const seen = {}, out = [], v = (row, k) => map[k] == null ? '' : String(row[map[k]] ?? '').trim();
    for (const row of rows.slice(h + 1)) {
      const raw = v(row, 'amount'), n = parseFloat(raw.replace(/[^\d.\-()]/g, '').replace(/^\((.*)\)$/, '-$1'));
      if (!raw || isNaN(n)) continue;
      const t = {order: v(row, 'order').replace(/\.0$/, ''), amount: n, type: v(row, 'type') || 'Transaction', date: v(row, 'date'), statement: v(row, 'statement')};
      const base = [v(row, 'no'), v(row, 'item'), t.order, t.type, t.date, n].join('|');
      seen[base] = (seen[base] || 0) + 1;
      out.push({...t, key: hash(base + '#' + seen[base])});
    }
    return out;
  }
  function hash(s) { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); a = (a * 33) ^ x; b = (b * 31) ^ x; } return 't' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function applyTx(o, lines, c) { // returns the changed fields, or null when nothing is new
    const add = lines.filter(l => !(o.tx || {})[l.key]); if (!add.length) return null;
    const was = real(o), tx = {...o.tx}; for (const {key, order, ...l} of add) tx[key] = l;
    const n = {...o, tx}, out = {tx};
    if (!was && real(n) && o.recv?.length) { // payment was logged from the estimate: replace it with the real figure
      const recv = o.recv.map(e => ({...e})), l = last(recv), T = net(n, c);
      if (l.payout) l.amount = Math.round((T - sum(recv.slice(0, -1), e => e.amount)) * 100) / 100; l.target = T; // an amount typed for this order stays as typed
      out.recv = recv;
    }
    return out;
  }
  return {CONFIG, STATUS, DEAD, DONE, sum, sale, cost, due, supplier, charge, fees, txs, real, net, money, needs, stage, merge, groups, gap, payDay, iso, day, last, readAwb, readTx, applyTx, hash};
})();
if (typeof module !== 'undefined') module.exports = Logic;

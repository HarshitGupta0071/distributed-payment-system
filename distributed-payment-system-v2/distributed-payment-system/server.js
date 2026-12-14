// Distributed Payment System v2 - zero dependencies. Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, DB = path.join(__dirname, 'data.json');
const QUORUM = 2, FRAUD_LIMIT = 10000, VELOCITY = 3, VELOCITY_MS = 10000;
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a));
const hash = (prev, e) => crypto.createHash('sha256').update(prev + e.idx + e.tx + e.from + e.to + e.amount).digest('hex');

const seed = () => ({
  accounts: { Harshit: { name: 'Harshit', balance: 5000 }, Mayank: { name: 'Mayank', balance: 2000 }, azad: { name: 'azad', balance: 3500 } },
  nodes: ['Node-A', 'Node-B', 'Node-C'].map(id => ({ id, up: true, chain: [] })),
  height: 0, txns: [], idem: {}, chaos: false
});
let S; try { S = JSON.parse(fs.readFileSync(DB, 'utf8')); } catch { S = seed(); }
const recent = {}; // sender -> timestamps (velocity rule, memory only)
const save = () => { try { fs.writeFileSync(DB, JSON.stringify(S)); } catch {} };

// ---- Ledger helpers (each node keeps its own hash-chained ledger) ----
function validChain(c) {
  let prev = '0';
  for (const e of c) { if (e.prev !== prev || e.hash !== hash(prev, e)) return false; prev = e.hash; }
  return true;
}
const status = n => !n.up ? 'offline' : !validChain(n.chain) ? 'corrupt' : n.chain.length < S.height ? 'stale' : 'synced';
const eligible = n => n.up && n.chain.length === S.height && validChain(n.chain);

// ---- Payment pipeline: gateway -> fraud -> prepare -> quorum ledger write -> commit -> notify ----
function pay({ from, to, amount, key }) {
  if (key && S.idem[key]) return { ...S.idem[key], duplicate: true };
  const steps = [], id = 'TX' + (1000 + S.txns.length + 1);
  const step = (svc, msg, ok = true) => steps.push({ svc, msg, ok, ms: rnd(20, 90) + (S.chaos ? rnd(0, 120) : 0) });
  const finish = (st, reason, h) => {
    const tx = { id, from, to, amount, status: st, reason, hash: h, time: new Date().toISOString(), steps };
    S.txns.unshift(tx); const res = { tx, steps }; if (key) S.idem[key] = res; save(); return res;
  };
  amount = Number(amount);
  step('Gateway', `Request received, key ${key ? key.slice(0, 8) : 'none'} registered`);
  if (!S.accounts[from] || !S.accounts[to] || from === to || !(amount > 0)) { step('Gateway', 'Invalid request', false); return finish('REJECTED', 'Invalid sender, receiver or amount'); }
  if (amount > FRAUD_LIMIT) { step('Fraud', `Amount is above the ${FRAUD_LIMIT} limit`, false); return finish('REJECTED', 'Blocked by fraud check: amount limit'); }
  const now = Date.now(); recent[from] = (recent[from] || []).filter(t => now - t < VELOCITY_MS);
  if (recent[from].length >= VELOCITY) { step('Fraud', `${recent[from].length} payments in 10s, too fast`, false); return finish('REJECTED', 'Blocked by fraud check: too many payments, wait 10 seconds'); }
  recent[from].push(now);
  step('Fraud', 'Amount and velocity checks passed');
  if (S.accounts[from].balance < amount) { step('Account', 'Prepare failed: insufficient balance', false); return finish('FAILED', 'Insufficient balance'); }
  step('Account', `Prepare: ${amount} locked on ${S.accounts[from].name}`);

  const entry = { idx: S.height, tx: id, from, to, amount }, writers = [];
  S.nodes.forEach(n => {
    if (!n.up) return step(n.id, 'Offline, skipped', false);
    if (!eligible(n)) return step(n.id, `${status(n)}: out of sync, skipped (needs Sync)`, false);
    if (S.chaos && Math.random() < 0.3) {
      step(n.id, 'Network timeout, retrying...', false);
      if (Math.random() < 0.5) return step(n.id, 'Retry failed, node falls behind', false);
      step(n.id, 'Retry succeeded');
    }
    writers.push(n); step(n.id, 'Ledger entry written (hash-chained)');
  });
  if (writers.length < QUORUM) {
    step('Coordinator', `Quorum not reached (${writers.length}/${QUORUM}). Rolled back, lock released`, false);
    return finish('ROLLED BACK', 'Not enough healthy ledger nodes');
  }
  let h = '';
  writers.forEach(n => { const prev = n.chain.length ? n.chain[n.chain.length - 1].hash : '0'; h = hash(prev, entry); n.chain.push({ ...entry, prev, hash: h }); });
  S.height++;
  step('Coordinator', `Quorum reached (${writers.length}/3). Committing`);
  S.accounts[from].balance -= amount; S.accounts[to].balance += amount;
  step('Account', 'Commit: debit and credit applied');
  step('Notify', `Receipt sent to ${S.accounts[from].name} and ${S.accounts[to].name}`);
  return finish('SUCCESS', '', h);
}

function view() {
  const ok = S.txns.filter(t => t.status === 'SUCCESS');
  return {
    accounts: S.accounts, chaos: S.chaos, height: S.height, limit: FRAUD_LIMIT,
    nodes: S.nodes.map(n => ({ id: n.id, up: n.up, status: status(n), height: n.chain.length, tail: n.chain.slice(-3).map(e => ({ idx: e.idx, h: e.hash.slice(0, 10) })) })),
    txns: S.txns.slice(0, 20),
    stats: { total: S.txns.length, success: ok.length, volume: ok.reduce((s, t) => s + t.amount, 0), series: ok.slice(0, 10).reverse().map(t => t.amount) }
  };
}
function verify() {
  return S.nodes.map(n => { const v = validChain(n.chain); return { id: n.id, ok: v, msg: v ? `${n.chain.length} entries, all hashes valid` : 'Hash mismatch: ledger was tampered with' }; });
}
function sync(n) { // anti-entropy: copy the longest valid chain from a healthy peer
  const src = S.nodes.filter(x => x !== n && validChain(x.chain)).sort((a, b) => b.chain.length - a.chain.length)[0];
  if (src) n.chain = JSON.parse(JSON.stringify(src.chain));
}

const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
http.createServer((req, res) => {
  let body = ''; req.on('data', c => body += c);
  req.on('end', () => {
    try {
      const url = req.url.split('?')[0], P = req.method === 'POST';
      if (url === '/api/state') return send(res, 200, view());
      if (url === '/api/pay' && P) return send(res, 200, { ...pay(JSON.parse(body || '{}')), state: view() });
      if (url === '/api/reset' && P) { S = seed(); save(); return send(res, 200, view()); }
      if (url === '/api/chaos' && P) { S.chaos = !S.chaos; save(); return send(res, 200, view()); }
      if (url === '/api/verify') return send(res, 200, { results: verify(), state: view() });
      const m = url.match(/^\/api\/node\/([^/]+)\/(toggle|sync|tamper)$/);
      if (m && P) {
        const n = S.nodes.find(x => x.id === decodeURIComponent(m[1]));
        if (n && m[2] === 'toggle') n.up = !n.up;
        if (n && m[2] === 'sync') sync(n);
        if (n && m[2] === 'tamper' && n.chain.length) n.chain[0].amount += 1;
        save(); return send(res, 200, view());
      }
      const file = path.join(__dirname, 'public', url === '/' ? 'index.html' : url);
      if (!file.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'text/plain' }); res.end(fs.readFileSync(file));
    } catch (e) { send(res, 500, { error: e.message }); }
  });
}).listen(PORT, () => console.log(`Distributed Payment System v2 running at http://localhost:${PORT}`));

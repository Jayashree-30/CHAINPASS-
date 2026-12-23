'use strict';
// REST API + static frontend. Wallets are held server-side for demo purposes (custodial).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Blockchain } = require('./blockchain');
const id = require('./identity');

const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, '..', 'data', 'state.json');
let bc, wallets, creds;

function reset() { bc = new Blockchain(3); wallets = {}; creds = {}; }
function load() {
  try { const s = JSON.parse(fs.readFileSync(DATA)); bc = Blockchain.fromJSON(s.bc); wallets = s.wallets; creds = s.creds; }
  catch { reset(); }
}
function save() { fs.mkdirSync(path.dirname(DATA), { recursive: true }); fs.writeFileSync(DATA, JSON.stringify({ bc: bc.toJSON(), wallets, creds })); }

function status(c) {
  const reg = bc.registry();
  if (reg.revoked[c.hash]) return 'revoked';
  return reg.issued[c.hash] ? 'anchored' : 'pending';
}
const state = () => ({
  chain: bc.chain, pool: bc.pool, validation: bc.validate(),
  identities: Object.values(wallets).map(({ name, role, did }) => ({ name, role, did })),
  credentials: Object.values(creds).map((c) => ({ ...c, status: status(c) })),
});

const routes = {
  'POST /api/reset': () => { reset(); },
  'POST /api/identities': ({ name, role }) => {
    if (!name || !['holder', 'issuer'].includes(role)) throw new Error('name and role (holder|issuer) required');
    const w = id.createWallet(name, role); wallets[w.did] = w; bc.addTransaction(id.registerTx(w));
  },
  'POST /api/credentials': ({ issuer, holder, type, value }) => {
    if (!wallets[issuer] || !wallets[holder]) throw new Error('unknown issuer or holder');
    const { credential, tx } = id.issueCredential(wallets[issuer], holder, type, value);
    bc.addTransaction(tx); creds[credential.hash] = credential;
  },
  'POST /api/revoke': ({ hash }) => { const c = creds[hash]; if (!c) throw new Error('unknown credential'); bc.addTransaction(id.revokeTx(wallets[c.issuer], hash)); },
  'POST /api/mine': () => { bc.mine(); },
  'POST /api/tamper': ({ index }) => { const b = bc.chain[index]; if (!b || index < 1) throw new Error('pick a block above 0'); b.txs[0].payload.altered = true; },
  'POST /api/verify': ({ hash }) => { const c = creds[hash]; if (!c) throw new Error('unknown credential'); return bc.verifyCredential(c, id.proveControl(wallets[c.holder])); },
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  if (req.url === '/api/state' && req.method === 'GET') return send(200, state());
  const handler = routes[req.method + ' ' + req.url];
  if (handler) {
    let raw = '';
    req.on('data', (d) => (raw += d));
    return req.on('end', () => {
      try { const out = handler(raw ? JSON.parse(raw) : {}) || {}; save(); send(200, { ...out, state: state() }); }
      catch (e) { send(400, { error: e.message }); }
    });
  }
  const file = path.join(__dirname, '..', 'public', req.url === '/' ? 'index.html' : path.normalize(req.url).replace(/^(\.\.[/\\])+/, ''));
  fs.readFile(file, (err, data) => err ? send(404, 'Not found', 'text/plain') : send(200, data, types[path.extname(file)] || 'text/plain'));
}).listen(PORT, () => console.log(`IdentiChain running at http://localhost:${PORT}`));
load();

'use strict';
const { sha256, verify, didFromKey } = require('./crypto');

const txMessage = (tx) => tx.type + JSON.stringify(tx.payload);

class Blockchain {
  constructor(difficulty = 3) {
    this.difficulty = difficulty;
    this.chain = [this.#genesis()];
    this.pool = [];
  }

  #genesis() {
    const b = { index: 0, timestamp: 0, txs: [], prev: '0'.repeat(64), nonce: 0 };
    b.hash = Blockchain.hashBlock(b);
    return b;
  }

  static hashBlock(b) { return sha256(JSON.stringify([b.index, b.timestamp, b.txs, b.prev, b.nonce])); }

  // Apply one transaction to a registry. Returns an error string, or null if valid.
  static applyTx(reg, tx) {
    const p = tx.payload;
    if (tx.type === 'REGISTER') {
      if (reg.ids[p.did]) return 'DID already registered';
      if (didFromKey(p.publicKey) !== p.did) return 'DID does not match public key';
      if (!verify(p.publicKey, tx.sig, txMessage(tx))) return 'bad signature';
      reg.ids[p.did] = { name: p.name, role: p.role, publicKey: p.publicKey };
      return null;
    }
    const sender = reg.ids[tx.from];
    if (!sender) return 'unknown sender';
    if (!verify(sender.publicKey, tx.sig, txMessage(tx))) return 'bad signature';
    if (tx.type === 'ISSUE') {
      if (sender.role !== 'issuer' || p.issuer !== tx.from) return 'sender is not an issuer';
      if (!reg.ids[p.holder]) return 'unknown holder';
      if (reg.issued[p.credHash]) return 'duplicate credential';
      reg.issued[p.credHash] = p.issuer;
      return null;
    }
    if (tx.type === 'REVOKE') {
      if (reg.issued[p.credHash] !== tx.from) return 'only the issuer can revoke';
      reg.revoked[p.credHash] = true;
      return null;
    }
    return 'unknown transaction type';
  }

  registry(includePool = false) {
    const reg = { ids: {}, issued: {}, revoked: {} };
    const txs = this.chain.flatMap((b) => b.txs).concat(includePool ? this.pool : []);
    for (const tx of txs) Blockchain.applyTx(reg, tx);
    return reg;
  }

  addTransaction(tx) {
    const err = Blockchain.applyTx(this.registry(true), tx);
    if (err) throw new Error('Transaction rejected: ' + err);
    this.pool.push(tx);
  }

  mine() {
    if (!this.pool.length) throw new Error('No pending transactions');
    const prev = this.chain[this.chain.length - 1];
    const b = { index: prev.index + 1, timestamp: Date.now(), txs: [...this.pool], prev: prev.hash, nonce: 0 };
    const target = '0'.repeat(this.difficulty);
    do { b.nonce++; b.hash = Blockchain.hashBlock(b); } while (!b.hash.startsWith(target));
    this.chain.push(b);
    this.pool = [];
    return b;
  }

  // Re-checks every hash, link, proof of work and signature from genesis.
  validate() {
    const reg = { ids: {}, issued: {}, revoked: {} };
    for (let i = 0; i < this.chain.length; i++) {
      const b = this.chain[i];
      if (Blockchain.hashBlock(b) !== b.hash) return { valid: false, block: i, reason: 'block hash does not match contents' };
      if (i > 0) {
        if (b.prev !== this.chain[i - 1].hash) return { valid: false, block: i, reason: 'previous-hash link broken' };
        if (!b.hash.startsWith('0'.repeat(this.difficulty))) return { valid: false, block: i, reason: 'proof of work missing' };
      }
      for (const tx of b.txs) {
        const err = Blockchain.applyTx(reg, tx);
        if (err) return { valid: false, block: i, reason: 'invalid transaction: ' + err };
      }
    }
    return { valid: true };
  }

  // Verifier-side check of a credential presented by a holder.
  // proof = { challenge, signature } where the holder signed the verifier's challenge.
  verifyCredential(cred, proof) {
    const checks = [];
    const add = (name, ok) => checks.push({ name, ok: !!ok });
    const body = { issuer: cred.issuer, holder: cred.holder, type: cred.type, value: cred.value, issuedAt: cred.issuedAt, salt: cred.salt };
    const reg = this.registry();
    const issuer = reg.ids[cred.issuer];
    const holder = reg.ids[cred.holder];
    add('Credential contents match hash', sha256(JSON.stringify(body)) === cred.hash);
    add('Hash is anchored on chain by the issuer', reg.issued[cred.hash] === cred.issuer);
    add('Issuer is a registered issuer', issuer && issuer.role === 'issuer');
    add('Issuer signature is valid', issuer && verify(issuer.publicKey, cred.sig, cred.hash));
    add('Credential is not revoked', !reg.revoked[cred.hash]);
    add('Holder proved control of their DID', holder && proof && verify(holder.publicKey, proof.signature, proof.challenge));
    const v = this.validate();
    add('Whole chain is valid', v.valid);
    return { valid: checks.every((c) => c.ok), checks };
  }

  toJSON() { return { difficulty: this.difficulty, chain: this.chain, pool: this.pool }; }
  static fromJSON(o) { const bc = new Blockchain(o.difficulty); bc.chain = o.chain; bc.pool = o.pool; return bc; }
}

module.exports = { Blockchain, txMessage };

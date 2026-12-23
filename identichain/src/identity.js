'use strict';
const crypto = require('crypto');
const { sha256, generateKeyPair, sign, didFromKey } = require('./crypto');
const { txMessage } = require('./blockchain');

function makeTx(wallet, type, payload) {
  const tx = { type, payload, from: wallet.did };
  tx.sig = sign(wallet.privateKey, txMessage(tx));
  return tx;
}

function createWallet(name, role) {
  const kp = generateKeyPair();
  return { name, role, did: didFromKey(kp.publicKey), ...kp };
}

const registerTx = (w) => makeTx(w, 'REGISTER', { did: w.did, name: w.name, role: w.role, publicKey: w.publicKey });

// Returns the credential (kept by the holder) and the transaction (only the hash is public).
function issueCredential(issuer, holderDid, type, value) {
  const body = { issuer: issuer.did, holder: holderDid, type, value, issuedAt: new Date().toISOString().slice(0, 10), salt: crypto.randomBytes(8).toString('hex') };
  const hash = sha256(JSON.stringify(body));
  return {
    credential: { ...body, hash, sig: sign(issuer.privateKey, hash) },
    tx: makeTx(issuer, 'ISSUE', { issuer: issuer.did, holder: holderDid, credHash: hash }),
  };
}

const revokeTx = (issuer, credHash) => makeTx(issuer, 'REVOKE', { issuer: issuer.did, credHash });

// The verifier sends a random challenge; the holder signs it with their private key.
function proveControl(wallet) {
  const challenge = crypto.randomBytes(16).toString('hex');
  return { challenge, signature: sign(wallet.privateKey, challenge) };
}

module.exports = { createWallet, registerTx, issueCredential, revokeTx, proveControl };

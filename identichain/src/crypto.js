'use strict';
const c = require('crypto');

const sha256 = (s) => c.createHash('sha256').update(s).digest('hex');

function generateKeyPair() {
  const { publicKey, privateKey } = c.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  return {
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }),
    privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  };
}

const sign = (privateKey, msg) => c.sign('sha256', Buffer.from(msg), privateKey).toString('base64');

function verify(publicKey, signature, msg) {
  try { return c.verify('sha256', Buffer.from(msg), publicKey, Buffer.from(signature, 'base64')); }
  catch { return false; }
}

// A DID is derived from the public key, so nobody can claim someone else's identifier.
const didFromKey = (publicKey) => 'did:identichain:' + sha256(publicKey).slice(0, 20);

module.exports = { sha256, generateKeyPair, sign, verify, didFromKey };

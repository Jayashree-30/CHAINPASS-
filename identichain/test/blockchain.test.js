'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { Blockchain } = require('../src/blockchain');
const id = require('../src/identity');

function setup() {
  const bc = new Blockchain(2);
  const uni = id.createWallet('University', 'issuer');
  const alice = id.createWallet('Alice', 'holder');
  bc.addTransaction(id.registerTx(uni)); bc.addTransaction(id.registerTx(alice)); bc.mine();
  const { credential, tx } = id.issueCredential(uni, alice.did, 'Degree', 'BSc');
  bc.addTransaction(tx); bc.mine();
  return { bc, uni, alice, credential };
}

test('valid credential verifies', () => {
  const { bc, alice, credential } = setup();
  assert.ok(bc.validate().valid);
  assert.ok(bc.verifyCredential(credential, id.proveControl(alice)).valid);
});

test('revoked credential is rejected', () => {
  const { bc, uni, alice, credential } = setup();
  bc.addTransaction(id.revokeTx(uni, credential.hash)); bc.mine();
  assert.ok(!bc.verifyCredential(credential, id.proveControl(alice)).valid);
});

test('tampering breaks the chain', () => {
  const { bc } = setup();
  bc.chain[1].txs[0].payload.name = 'Mallory';
  const v = bc.validate();
  assert.ok(!v.valid); assert.strictEqual(v.block, 1);
});

test('a holder cannot issue credentials', () => {
  const { bc, alice } = setup();
  const { tx } = id.issueCredential(alice, alice.did, 'Degree', 'Fake');
  assert.throws(() => bc.addTransaction(tx), /not an issuer/);
});

test('forged credential contents fail verification', () => {
  const { bc, alice, credential } = setup();
  const forged = { ...credential, value: 'PhD' };
  assert.ok(!bc.verifyCredential(forged, id.proveControl(alice)).valid);
});

test('someone else cannot present a stolen credential', () => {
  const { bc, credential } = setup();
  const thief = id.createWallet('Thief', 'holder');
  assert.ok(!bc.verifyCredential(credential, id.proveControl(thief)).valid);
});

test('cannot revoke someone else\'s credential', () => {
  const { bc, alice, credential } = setup();
  assert.throws(() => bc.addTransaction(id.revokeTx(alice, credential.hash)), /only the issuer/);
});

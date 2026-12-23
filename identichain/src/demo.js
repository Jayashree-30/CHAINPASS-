'use strict';
const { Blockchain } = require('./blockchain');
const id = require('./identity');

const bc = new Blockchain(3);
const uni = id.createWallet('Anna University', 'issuer');
const alice = id.createWallet('Alice Rao', 'holder');
bc.addTransaction(id.registerTx(uni));
bc.addTransaction(id.registerTx(alice));
console.log('=== IdentiChain demo ===');
console.log('Mined block', bc.mine().index, '(identities registered)');

const { credential, tx } = id.issueCredential(uni, alice.did, 'Degree', 'B.Tech Computer Science');
bc.addTransaction(tx);
console.log('Mined block', bc.mine().index, '(credential anchored)');

const show = (title, r) => { console.log('\n' + title); r.checks.forEach((c) => console.log(' ', c.ok ? '✓' : '✗', c.name)); console.log(' =>', r.valid ? 'VERIFIED' : 'REJECTED'); };
show('Verify credential:', bc.verifyCredential(credential, id.proveControl(alice)));

bc.addTransaction(id.revokeTx(uni, credential.hash));
bc.mine();
show('After revocation:', bc.verifyCredential(credential, id.proveControl(alice)));

bc.chain[1].txs[0].payload.name = 'Mallory';
console.log('\nAfter tampering with block 1:', bc.validate());

# IdentiChain Architecture

## Roles
- **Issuer**: a registered authority that signs credentials (university, employer, government office).
- **Holder**: a person or organisation that owns a DID and stores credentials.
- **Verifier**: anyone who needs to check a credential. They only need read access to the chain.

## Components
```
 Holder wallet ──signed tx──▶ Pending pool ──mine()──▶ Blockchain (hash-linked blocks)
                                                         │
 Verifier ◀────── verifyCredential(credential, proof) ───┘
```
| Module | Responsibility |
|---|---|
| `crypto.js` | SHA-256, ECDSA P-256 key pairs, sign/verify, DID derivation |
| `blockchain.js` | Block structure, transaction rules, mining, chain validation, verification |
| `identity.js` | Wallet creation, building signed transactions, issuing credentials, proof of control |
| `server.js` | HTTP API, static dashboard, JSON persistence |

## Data structures
**Block**
```json
{ "index": 2, "timestamp": 1797350902844, "txs": [ ... ],
  "prev": "<hash of previous block>", "nonce": 4172, "hash": "000a91..." }
```
`hash = SHA-256( [index, timestamp, txs, prev, nonce] )`. Changing any field changes the hash and breaks the next block's `prev` link.

**Transaction**
```json
{ "type": "ISSUE", "from": "did:identichain:7ccc...", "payload": { ... }, "sig": "<base64 ECDSA signature>" }
```
The signature covers `type + JSON(payload)`.

**Credential** (held by the holder, never stored on-chain)
```json
{ "issuer": "did:...", "holder": "did:...", "type": "Degree", "value": "B.Tech CS",
  "issuedAt": "2026-12-15", "salt": "<random>", "hash": "<SHA-256 of the fields above>", "sig": "<issuer signature of hash>" }
```
The random `salt` stops anyone guessing a credential by hashing likely values.

## Transaction rules
| Type | Accepted when |
|---|---|
| `REGISTER` | DID equals the hash of the supplied public key, signature is valid, DID is new |
| `ISSUE` | Sender is a registered **issuer**, holder is registered, hash is not already issued |
| `REVOKE` | Sender is the **same issuer** that issued that credential hash |

The state ("registry") is rebuilt by replaying every transaction from genesis, so any node can re-derive the same truth.

## Verification flow
1. Recompute the hash from the credential fields and compare.
2. Confirm that hash was anchored on-chain by the stated issuer.
3. Confirm the issuer is registered with the `issuer` role.
4. Verify the issuer's signature using the on-chain public key.
5. Confirm the credential has not been revoked.
6. Send a random challenge; the holder signs it; verify with the holder's on-chain key (prevents someone presenting a stolen credential).
7. Validate the entire chain (hashes, links, proof of work, every signature).

## Why proof of work?
It makes rewriting history expensive: changing block *n* means re-mining every later block. Difficulty is configurable (`new Blockchain(3)`). Production identity networks usually use permissioned consensus instead (see SECURITY.md).

## Persistence
The server saves chain, pool, wallets and credentials to `data/state.json` after every change and reloads them at start-up. `data/` is git-ignored because it contains private keys.

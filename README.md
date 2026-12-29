Intern ID:CIS959

# IdentiChain: Blockchain for Identity Management

IdentiChain is a working blockchain-based identity management system written in plain Node.js with **zero dependencies**. It demonstrates how people and organisations can hold **decentralized identifiers (DIDs)**, receive **cryptographically signed credentials** and prove them to anyone, **without a central identity database**.

## The problem
Traditional identity systems (passwords, government portals, social logins) store personal data in central databases. That creates three problems: breaches expose everyone at once, users do not control their own data, and every verification needs a call back to the issuer. IdentiChain shows an alternative where the *chain* is the shared source of trust and the *user* holds their own credentials.

## Features
| Area | What IdentiChain does |
|---|---|
| Identity | DIDs derived from ECDSA P-256 public keys (`did:identichain:<hash>`), so identifiers can't be spoofed |
| Credentials | Issuers sign credentials; only the **hash** goes on-chain (privacy by design) |
| Trust model | `REGISTER`, `ISSUE`, `REVOKE` transactions, each verified against on-chain public keys |
| Consensus | SHA-256 proof of work with adjustable difficulty, hash-linked blocks |
| Verification | 7 checks: content hash, on-chain anchor, issuer role, issuer signature, revocation, holder proof of control, whole-chain validity |
| Integrity | Edit any block and validation reports the exact block where the chain breaks |
| Interfaces | Web dashboard, REST API, CLI demo |
| Quality | 7 automated tests (`node:test`) |

## Quick start
bash
node --version      # Node 18 or newer
npm run demo        # CLI walkthrough
npm test            # automated test suite
npm start           # dashboard at http://localhost:3000

No `npm install` is needed because there are no dependencies. Set `PORT=8080 npm start` to change the port.

## Project structure

identichain/
├── src/
│   ├── crypto.js        SHA-256, key generation, signing, DID derivation
│   ├── blockchain.js    blocks, transaction rules, mining, validation, credential verification
│   ├── identity.js      wallets, issuing, revoking, proof of control
│   ├── server.js        REST API + static server, persists to data/state.json
│   └── demo.js          end-to-end CLI demo
├── public/index.html    web dashboard
├── test/                automated tests
├── docs/
│   ├── ARCHITECTURE.md  design, data structures, flows
│   ├── API.md           REST reference with curl examples
│   ├── SECURITY.md      threat model and limitations
│   └── REPORT_OUTLINE.md  suggested internship report structure
├── CHANGELOG.md, LICENSE, package.json, .gitignore


## How it works (summary)
1. An **issuer** (university, employer, agency) and a **holder** (person) each generate a key pair and register their public key on the chain.
2. The issuer creates a credential, signs its hash and queues an `ISSUE` transaction. The holder keeps the credential.
3. Miners bundle pending transactions into a block by finding a nonce so the block hash starts with `000`.
4. A **verifier** checks the credential against the chain, then sends the holder a random challenge to sign, proving they own the DID.
5. The issuer can `REVOKE` a credential; verification then fails immediately.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for diagrams and details.

## Demo walkthrough (dashboard)
1. Create an **issuer** ("Anna University") and a **holder** ("Alice Rao").
2. Press **Mine block** to register them on the chain.
3. Issue a "Degree" credential, then mine again. The status turns `anchored`.
4. Press **Verify** and all 7 checks pass.
5. Press **Revoke**, mine, then Verify again. It is now `REJECTED`.
6. Press **Tamper** on a block and watch the chain turn red from that block onward.

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Security and limitations](docs/SECURITY.md)
- [Report outline](docs/REPORT_OUTLINE.md)

## Publish to GitHub
bash
git init && git add . && git commit -m "Initial commit: IdentiChain blockchain identity management"
git branch -M main
git remote add origin https://github.com/<your-username>/identichain.git
git push -u origin main




In the dashboard, Revoke queues a revoke transaction, so you must press **Mine block** before the status changes to `revoked`. That is why step 5 says "Revoke, mine, then Verify again".

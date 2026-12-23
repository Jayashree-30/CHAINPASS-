# Security Model and Limitations

## Threats IdentiChain defends against
| Threat | Defence |
|---|---|
| Editing recorded data | Block hashes and `prev` links; validation names the first broken block |
| Forging a credential | Issuer signature plus on-chain hash anchor; any changed field changes the hash |
| Fake issuer | `ISSUE` accepted only from registered issuers |
| Impersonating a holder | DID is derived from the public key; holder must sign a fresh challenge |
| Using a stolen credential | Thief cannot sign the challenge for the real holder's DID |
| Revoking others' credentials | Only the original issuer can `REVOKE` |
| Replay of old challenges | Challenge is random for every verification |
| Leaking personal data | Only hashes are on-chain; credentials stay with the holder |

## Known limitations
- **Single node.** No peer-to-peer network, fork choice or longest-chain rule.
- **Custodial wallets.** The demo server stores private keys. Real deployments keep keys on the user's device or in a hardware wallet.
- **Proof of work** is for demonstration. Permissioned chains (Hyperledger Indy/Fabric) are typical for identity.
- **No issuer governance.** Anyone can register as an issuer; production needs a trust registry or accreditation.
- **No key rotation or recovery** if a private key is lost.
- **Not audited.** Do not use it to protect real personal data.

## Future work
Peer-to-peer gossip and longest-chain consensus, W3C Verifiable Credentials format, selective disclosure with zero-knowledge proofs, key rotation, expiry dates, mobile wallet, and an issuer trust registry.

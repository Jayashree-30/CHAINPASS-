# REST API

Base URL: `http://localhost:3000`. All POST bodies are JSON. Every successful POST returns `{ ..., "state": { ... } }` with the full updated state. Errors return HTTP 400 with `{ "error": "..." }`.

| Method | Path | Body | Purpose |
|---|---|---|---|
| GET | `/api/state` | | Chain, pending pool, identities, credentials, validation result |
| POST | `/api/identities` | `{name, role}` | Create wallet and queue `REGISTER` (`role`: `holder` or `issuer`) |
| POST | `/api/credentials` | `{issuer, holder, type, value}` | Issue credential (DIDs for issuer and holder) and queue `ISSUE` |
| POST | `/api/mine` | | Mine pending transactions into a block |
| POST | `/api/verify` | `{hash}` | Run all verification checks; returns `{valid, checks[]}` |
| POST | `/api/revoke` | `{hash}` | Queue `REVOKE` (issuer only) |
| POST | `/api/tamper` | `{index}` | Demo: alter block `index` (1 or higher) to show detection |
| POST | `/api/reset` | | Start a fresh chain |

## Example
```bash
curl -XPOST localhost:3000/api/identities -d '{"name":"Anna University","role":"issuer"}'
curl -XPOST localhost:3000/api/identities -d '{"name":"Alice Rao","role":"holder"}'
curl -XPOST localhost:3000/api/mine -d '{}'
curl -s localhost:3000/api/state     # copy the two DIDs
curl -XPOST localhost:3000/api/credentials \
  -d '{"issuer":"<issuer-did>","holder":"<holder-did>","type":"Degree","value":"B.Tech CS"}'
curl -XPOST localhost:3000/api/mine -d '{}'
curl -XPOST localhost:3000/api/verify -d '{"hash":"<credential-hash>"}'
```

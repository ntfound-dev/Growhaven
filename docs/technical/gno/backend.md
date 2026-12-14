# Backend and HTTP API

Source baseline: 14 December 2026, cdad08a. Node ES modules under server/ implement reusable logic. The api/ directory exposes HTTP handlers on Vercel. No standalone production game simulation server or off-chain economic ledger is claimed.

## Services

| Service | Source | Responsibility |
| --- | --- | --- |
| Presence | [handler](../../../api/village-presence.mjs), [store](../../../server/village-presence.mjs), [rooms](../../../server/village-room.mjs) | Admission, room tickets, positions, chat, expiry and rate limiting |
| Wallet proof | [handler](../../../api/player-auth.mjs), [auth](../../../server/player-auth.mjs), [proof](../../../server/player-proof.mjs) | Nonce, signature verification, exact realm profile, private session |
| Social accounts | [handler](../../../api/social-accounts.mjs), [callback](../../../api/social-callback.mjs) | Gated provider link and unlink; no wallet custody |
| Chat report | [handler](../../../api/chat-report.mjs), [logic](../../../server/chat-report.mjs) | Signed evidence and bounded reports |
| Moderation | [handler](../../../api/chat-moderation.mjs), [logic](../../../server/chat-moderation.mjs) | Operator-only review and temporary mute |

## Endpoint reference

The following is a curated transport reference. Source validation, feature flags and environment settings are authoritative. Do not use an endpoint simply because its file exists.

| Route | Method | Input / operations | Authorization |
| --- | --- | --- | --- |
| /api/village-presence | POST | Join/update/leave protocol; room ticket, visitor token, optional estate scope | Same-origin, rate limit, signed room ticket; chain visit permission for estate update |
| /api/player-auth | POST | begin(wallet, world); finish(nonce, proof); status(wallet, world); logout | Same-origin; nonce-bound signature; HttpOnly session |
| /api/social-accounts | POST | status(wallet); link(wallet, provider); unlink(wallet, provider) | Gated, verified current-wallet session |
| /api/social-callback | GET | provider, state, code | Gated, one-time state bound to session |
| /api/chat-report | POST | token, evidence, reason | Gated, same-origin, signed evidence and rate limit |
| /api/chat-moderation | POST | list(day, offset); review(day, id, decision, seconds) | Gated operator token, not player cookie |

Presence, social accounts and moderation handlers enforce bounded input (1 KiB); player auth and report handlers use a 4 KiB limit. Individual fields have additional validation. Exact body rules and allowed operations are in the linked handlers. Social callback uses a fixed internal redirect and never reflects authorization codes into the response.

| Status | Typical interpretation |
| --- | --- |
| 400 | Malformed or invalid request, proof or scope |
| 403 | Origin, permission or operator rejection |
| 405 | Unsupported method |
| 409 | Existing social account link |
| 413 | Request too large |
| 415 | Unsupported content type where enforced |
| 429 | Rate or queue limit |
| 503 | Feature unavailable or dependency failure |

These are handler-specific responses, not a promise that all routes implement all codes. Authentication success returns the public character identifier and username; the browser receives a host-only HttpOnly Secure SameSite=Lax cookie. No seed or transaction permission is returned.

## Wallet verification sequence

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Player auth API
  participant D as Redis
  participant W as Adena
  participant R as Gno RPC
  B->>A: begin with wallet and realm
  A->>D: Store challenge with 300-second TTL
  A-->>B: Nonce and sign data
  B->>W: Explicit SignArbitrary
  W-->>B: Signature and public key
  B->>A: finish with nonce and proof
  A->>A: Check canonical bytes, origin, purpose and signer
  A->>D: Consume challenge once
  A->>R: Read exact CharacterProfile
  A->>D: Store private session for 3600 seconds
  A-->>B: Cookie and public character
```

The proof is non-broadcastable sign data. A connected address alone cannot establish ownership. The proof verifier checks Secp256k1 public key, address derivation, canonical document, signature and low-S form. A successful verification does not grant spending access. A missing or unavailable profile fails closed. See [social identity](social-accounts.md).

## Presence lifecycle and storage

The browser polls at five-second intervals. A signed ticket binds a visitor to a room; a room has 40 admission slots. Stale presence expires after 25 seconds. Text is limited to 100 Unicode code points; messages are excluded after 12 seconds. Reports require separate short-lived signed evidence. Redis stores ephemeral room state, rate keys, authentication challenges and sessions, with separate moderation storage when configured. Do not treat Redis as an asset ledger.

Public production evidence is limited to the dated [release status](current-status.md). Local fixtures test overflow, forged tickets, room isolation and expiration. No million-concurrent-player claim. See [multiplayer](multiplayer.md).

## Operations

Use the documented environment variables in [local development](local-development.md) and [social accounts](social-accounts.md). Keep REST credentials and HMAC/operator secrets server-only; separate preview and production. Inspect status codes, RPC availability, room occupancy, rate-limit volume and Redis quota before scaling. Do not log proofs, tokens, cookies, OAuth codes or secrets. The source-level protections do not constitute a penetration test.

Run `make test-be` and `make test-api` for unit coverage; use disposable Redis for integration targets. Never point integration fixtures at production data.

## Social account requests

The social accounts handler accepts JSON with op, wallet and optional provider. The provider is required for link and unlink, and must be supported. The verified session wallet must match the supplied wallet. Status returns provider states and configuration availability; link returns a provider authorization URL only after creating one-time state; unlink uses the verified identity binding. Existing links return 409; disabled or unavailable providers return 503. The callback is GET and redirects with HTTP 303 to a fixed launcher URL indicating linked or failed. No OAuth token becomes a wallet signing capability. See [handler](../../../api/social-accounts.mjs), [callback](../../../api/social-callback.mjs) and [social account linking](social-accounts.md).

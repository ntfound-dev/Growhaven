# Multiplayer and chat

Public Village joins anonymous presence automatically on entry. Players can leave from the Community menu and rejoin later. Presence remains presentation-only. The browser sends a random visitor token and approximate scene coordinates to /api/stellar-presence. Server-assigned namespaces separate Stellar Testnet profession rooms and Public Village from Gno and from deployment environments. Each room holds at most 40 visitors and receives a heartbeat every five seconds. Stale entries expire and leaving clears the local peers. The shared Redis limiter restricts request and token rotation rates. Room avatars do not affect collisions, ownership, access or production.

Public Village uses a fixed shared layout with a return portal. Only public facility panels are shown there; this is a UI distinction, not a contract-level location requirement.

## Public Village chat

Chat requires a SEP-53 public-key proof bound to origin, room, random visitor token and single-use nonce. The challenge lasts 180 seconds and the server session lasts 900 seconds. Messages are bounded to 72 characters and labeled by a key fingerprint, not a verified on-chain username. A proof of one public key is not proof of full multisig control. Chat has no spending authority.

A connected Stellar wallet signs the locally reconstructed challenge from Verify chat. Production Public Village chat is enabled unless STELLAR_CHAT_ENABLED=false. Preview still requires STELLAR_CHAT_ENABLED=true, STELLAR_CHAT_REPORT_SECRET and STELLAR_CHAT_MODERATOR_TOKEN, with separate server-only secrets of at least 32 bytes. Never expose their values to clients or logs.

## Reporting and moderation

The report UI selects a displayed message and reason. Server-signed evidence is bound to its reporter, room and message, expires after 120 seconds, and is deduplicated. Reports are stored in a separate bounded Stellar queue (1,000 per day; seven-day retention). Operators use /api/stellar-chat-moderation with a server-only Bearer token; browser-origin requests are rejected. Review can dismiss a report or mute a fingerprint for 10, 60 or 1,440 minutes. A mute changes chat eligibility only, not economic assets or gameplay. Players can also mute bubbles locally.

API, Redis and browser fixture tests cover verification and sending. Reports and mutes stay isolated by production and preview. Operator review still requires the moderator token.

## Integration and configuration

The frontend [presence adapter](../../../app/chain/stellar-presence.mjs) starts when the player enters Public Village. It creates an ephemeral random 32-byte token, not an account credential. Every five seconds it sends a bounded position update; one request is in flight at a time, with a 4.5-second fetch timeout. Stopping clears local peers and chat state immediately, and sends a best-effort leave. A stale response from a previous scene is ignored. Redis room entries expire after 25 seconds, so a disconnected client does not remain indefinitely.

The [API handler](../../../api/stellar-presence.mjs) derives the namespace itself: growhaven:presence:<environment>:stellar-testnet-v1:<role>. The role is a scene label, not evidence of an on-chain profession. Each role has one shared room, including Village; production and preview are separate. The limit is 40 including the local visitor (up to 39 peers returned). Server coordinates are bounded to |x| ≤ 7 and |z| ≤ 11; they are normalized scene coordinates, not geographical location.

### Server-only environment variables

| Variable | Purpose |
|---|---|
| UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN | Redis REST backend |
| KV_REST_API_URL / KV_REST_API_TOKEN | Alternative Redis REST pair |
| PRESENCE_RATE_SECRET | Optional rate-key secret; Redis token is fallback |
| VERCEL_ENV | Platform environment; production and preview chat namespaces stay separate |
| STELLAR_CHAT_ENABLED | Preview opt-in when exact value true; production kill switch when exact value false |
| STELLAR_CHAT_REPORT_SECRET | Evidence signing, minimum 32 bytes |
| STELLAR_CHAT_MODERATOR_TOKEN | Operator authentication, minimum 32 bytes |

Use one complete Redis credential pair. Store secrets in server-side deployment settings, never in the browser bundle, documentation examples or commits. The Redis implementation and shared rate limits are in [village-presence.mjs](../../../server/village-presence.mjs). The limiter permits up to 360 requests and 24 distinct visitor tokens per source per 60 seconds, shared across the environment. A shared-network visitor may therefore encounter a rate limit even if their own room is not full. These are abuse controls, not proof of human identity. The static local HTTP server does not implement these routes.

### Presence request reference

POST /api/stellar-presence accepts JSON, same HTTPS origin, and a 64-character lowercase hex visitor token. The server rejects unexpected fields. The following are operation schemas, not requests to send against another user's session:

| op | Additional fields (token and role always required) |
|---|---|
| update | x, z; optional chat only if chat is enabled |
| leave | none |
| chat-begin | account |
| chat-finish | nonce, signature |
| chat-report | evidence, reason |

Successful update returns state=ok and visitors; anonymous visitors contain id, x and z only. Enabled chat may add chat state and, when report secrets are configured, signed report evidence. No wallet address is sent in anonymous position updates. Invalid method/origin/input returns 405/403/400; oversized requests 413; full room or rate limit 429; unavailable Redis or invalid snapshot 503. The client falls back to solo on an unavailable shared room. This does not affect a player's on-chain progress.

### Chat lifecycle and moderation

The challenge is reconstructed locally from the expected origin, role, account and nonce and verified against the server response before signing. The server binds the challenge/session to the visitor token and namespace. It verifies the SEP-53 signature and consumes the single-use nonce before establishing the short-lived chat session. Do not use this proof as transaction authorization. See [chat auth](../../../server/stellar-chat-auth.mjs) and [moderation](../../../server/stellar-chat-moderation.mjs).

The separate POST /api/stellar-chat-moderation accepts an operator Bearer credential and application/json, without an Origin header. The list operation accepts day and offset; review accepts day, report ID, decision and optional mute seconds. Operator credentials must stay server-side; do not embed this endpoint in a public client.

## Acceptance

The [frontend fixture](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360) verifies peer rendering/removal and Public Village transitions with mocked responses. To verify a configured service, use two consenting test clients on the same environment/role, opt in, observe the other peer, then leave or disconnect and confirm cleanup. Check isolation by changing area or environment; do not disclose visitor tokens or wallet secrets. Chat requires a separately configured preview and explicit signature consent. Production presence across real devices and operational preview moderation have not been independently confirmed by the fixture proof.

# Multiplayer and local chat

## Current implementation

Presence remains opt-in and anonymous. Each room holds at most 40 sessions; the server tries up to eight deterministic candidate rooms when the home room is full. A signed room ticket keeps subsequent heartbeats and leave requests in the assigned room. Property visits use an isolated owner namespace with one room and the existing chain permission check. No economic action or wallet signing is performed by presence.

Chat is plain text, at most 100 Unicode code points, one queued message per five-second heartbeat. The server excludes a message from responses after 12 seconds. The last message may remain in the position record until the next heartbeat, leave, or expiry. Stale presence expires after 25 seconds. The client displays a received bubble for up to 12 seconds from receipt, not necessarily 12 seconds from the original send. Clients draw temporary oval speech bubbles on avatars, using one shared renderer. Local mute hides remote bubbles. No history or direct messages. Do not put personal information in chat.

## Capacity and boundaries

| Setting | Value |
| --- | --- |
| Default public rooms | 64 |
| Maximum configured rooms | 32,768 |
| Players per room | 40 |
| Default theoretical slots | 2,560 |
| Maximum theoretical slots | 1,310,720 |
| Polling interval | 5 seconds |

Slots are not sustained concurrency. A full room probes at most seven additional rooms; admission can fail before every configured slot is occupied. One million active sessions would require about 200,000 heartbeat requests per second at the current polling interval. The existing manual local HTTP benchmark uses 1,000 synthetic sessions, 32 concurrent requests and an injected clock, not a sustained production workload. No 1M claim is made.

## Identity

The contract already exposes a stable numeric character ID via CharacterProfile. IDs must be namespaced by realm (for example v013:GH-1) until a verified cross-release identity migration exists. A client-provided ID or wallet address is not proof of ownership. Chat defaults to anonymous. Supported worlds can opt into verified chat messages using the private player session: the backend checks the current wallet against the session, and stamps only the public numeric ID and username on the message. No client-supplied author is accepted. V015 owner and visitor composers support the same identity path, but V015 authentication remains unavailable until the existing audited release gate is enabled. The session realm must equal the scene realm; no V013 identity is accepted in V015. IDs are read from the exact realm, never copied between releases. Chat block is local: verified authors are keyed by their realm and on-chain player ID (up to 100 stored per browser); anonymous guests are blocked by their current visitor ID (up to 100 per client). A sender can evade a verified block by speaking anonymously; this is not a global player ban. A shared Chat safety panel lists current messages and supports block, clear blocks and reporting when configured. Reports contain a server-signed copy of the exact message delivered to the reporting visitor, bound to its session token hash; evidence expires after two minutes. Reporting is off by default. A separate private Redis stores at most 1,000 reports per message-day for seven days from the first report. Duplicate reports for the same recipient/message are ignored. An operator-only API and CLI now support listing reports, dismissing them and applying a temporary 10-minute, one-hour or one-day chat mute. A review derives its target from the stored report and updates the decision and mute keys atomically. The moderator token is server-only. No automatic sanctions, global gameplay bans, browser admin panel, appeals or private chat are implemented. Anonymous users can evade a session mute by rejoining; verified users can still speak anonymously with a new session. Chat remains opt-in; enabling moderation does not make identity mandatory. No fake identity is exposed. The sender selects verified chat in the local composer; identity verification itself is explicitly initiated in the launcher. The player-auth feature flag remains disabled by default. See [social account linking](social-accounts.md) for the separate provider binding foundation.

## Files

- app/village/chat-protocol.mjs: shared wire validation and realm-scoped ID format.
- app/village/village-presence.mjs: opt-in client, heartbeat, message queue.
- server/village-room.mjs: signed room assignment.
- server/village-presence.mjs: bounded Redis room state.
- api/village-presence.mjs: routing, rate limit, permission checks.
- app/village/chat-bubble.mjs and local-chat.mjs: shared presentation.
- app/world/estate-presence-peers.mjs: owner and visitor peer rendering.

## Validation

Run npm run test:api, npm run test:api:integration, and npm run test:backend:integration. The Redis integration covers a full home room, overflow assignment, forged tickets, room isolation, chat retention/expiry, leave routing and estate permission revocation. Browser visual checks remain required. Estate chat is only available where the existing V015 visit flow is enabled. The existing 1,000-session loopback test is not a production concurrency guarantee. WebSocket gateways, regional Redis capacity, verified identity, moderation, and 10k/100k/1M sustained benchmarks are separate milestones. No contract tests or deployments are needed for this change.

## Moderator operations

Disabled by default. Configure CHAT_REPORT_ENABLED, CHAT_MODERATION_ENABLED, CHAT_REPORT_SECRET, private report Redis and an independent CHAT_MODERATOR_TOKEN (minimum 32 bytes) only after review. The CLI at tools/script/backend/moderate-chat.mjs reads MODERATION_ORIGIN and CHAT_MODERATOR_TOKEN from the operator environment. Run `node tools/script/backend/moderate-chat.mjs list` to read today's UTC report bucket; `review DAY REPORT_ID dismiss` or `review DAY REPORT_ID mute 600` selects a decision. Allowed mute durations: 600, 3600 or 86400 seconds. The API rejects browser Origin headers and requires the operator bearer token. Do not expose the token or private report contents. Reports and sanctions share a Redis cluster hash tag per environment for atomic review. The pre-activation report key layout changed; migrate any experimental report data before enabling. When the moderation store fails, new messages are withheld but movement/heartbeat continue. Existing bubbles expire normally. No browser moderator dashboard or early unmute yet. Real Redis integration tests cover review races; production moderation staffing and privacy review remain prerequisites.

## WebSocket transport prototype

The loopback-only gateway in `server/realtime/local-gateway.mjs` uses the pinned ws library, a bounded connection count, 1 KiB incoming messages, one request in flight, origin validation, socket-bound visitor token, bounded output and idle heartbeat cleanup. It calls the same presence handler and Redis room logic. Run `node tools/script/backend/realtime.mjs` with the disposable local Redis running, then connect to `ws://127.0.0.1:4175/presence` with matching HTTP origin. Requests use the existing presence body; replies contain `{status, body}`. The integration test uses two real WebSocket clients and disposable Redis. Successful updates now also push a `peer-update` event to other sockets in the same assigned world and room, and explicit leave pushes `peer-left`. Socket identity and room ticket are pinned after admission. The gateway does not broadcast across worlds or rooms and duplicate token connections are rejected locally. An optional Redis Streams bus now relays these deltas across two loopback gateways using independent room cursors, a shared room signing secret, 128-entry maximum streams and 60-second idle expiry. Each gateway polls only its subscribed rooms at a 250 ms target interval, with up to eight concurrent reads. The default local mode still uses direct fanout. Set the same REALTIME_LOCAL_SECRET (at least 32 characters) on both local processes and distinct REALTIME_PORT values to exercise cross-gateway delivery. This is bounded polling, not Redis Pub/Sub or a production scaling solution. Stream loss, a join race or Redis errors can drop deltas; the existing snapshot remains authoritative. Distributed local gateways now use a Redis lease per world and hashed visitor token, renewed on each request and released only by its owner. The lease expires after 45 seconds; a competing gateway closes the duplicate socket. This is a prototype lease, not fenced authority for a stalled process or a verified-player account lock. It retains the existing request/response and Redis cost, supports anonymous legacy/V013 only, and is not wired to the live game. A push without chat is a position delta, not a deletion of prior chat; the next authoritative snapshot reconciles state. Unexpected disconnections expire through existing presence TTL. Verified chat, estates, report/moderation policy, production-grade event fanout and replay, production authentication, regional routing and sustained benchmarks must be integrated before a public gateway. The production HTTP implementation is unchanged.

Vercel WebSocket support is generally available but connection limits, pricing and instance lifetime still require validation: https://vercel.com/changelog/websocket-support-is-now-generally-available. The local test intentionally makes no hosting decision or one-million-player claim.

Backend CI installs the locked Node dependencies before integration tests because the gateway uses ws. No smart-contract tests are added.

The cross-gateway integration test uses real Redis and two WebSocket listeners, verifies cross-gateway updates and leave events, rejects self echo and checks the stream bound. Existing single-gateway tests cover world isolation. No regional deployment or production traffic is used.

## Manual player benchmarks

Both original 1,000-session workloads moved from automatic integration suites into `tools/tests/benchmarks/multiplayer/` with their assertions intact. The new Benchmarks Multiplayer workflow is workflow_dispatch only and offers 1k, 10k, 100k and 1M. It attempts the selected synthetic population using the actual loopback HTTP handler and Redis, measures latency and errors, and verifies actual resident counts. The injected game clock is not a real-time sustained load test; Redis TTL remains real, so large tests may fail when sessions expire before census. The runner has a 90-minute limit. Do not interpret configured slots or workload sizes as demonstrated concurrent capacity. No capacity benchmark is triggered by a push.

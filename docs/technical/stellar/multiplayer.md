# Multiplayer and chat

Presence is opt-in and presentation-only. The browser sends a random visitor token and approximate scene coordinates to /api/stellar-presence. Server-assigned namespaces separate Stellar Testnet profession rooms and Public Village from Gno and from deployment environments. Each room holds at most 40 visitors and receives a heartbeat every five seconds. Stale entries expire and leaving clears the local peers. The shared Redis limiter restricts request and token rotation rates. Room avatars do not affect collisions, ownership, access or production.

Public Village uses a fixed shared layout with a return portal. Only public facility panels are shown there; this is a UI distinction, not a contract-level location requirement.

## Preview-only chat

Chat requires a SEP-53 public-key proof bound to origin, room, random visitor token and single-use nonce. The challenge lasts 180 seconds and the server session lasts 900 seconds. Messages are bounded to 72 characters and labeled by a key fingerprint, not a verified on-chain username. A proof of one public key is not proof of full multisig control. Chat has no spending authority.

Preview requires STELLAR_CHAT_ENABLED=true, STELLAR_CHAT_REPORT_SECRET and STELLAR_CHAT_MODERATOR_TOKEN, with separate server-only secrets of at least 32 bytes. Never expose their values to clients or logs. Production deliberately rejects chat even with the flag enabled.

## Reporting and moderation

The report UI selects a displayed message and reason. Server-signed evidence is bound to its reporter, room and message, expires after 120 seconds, and is deduplicated. Reports are stored in a separate bounded Stellar queue (1,000 per day; seven-day retention). Operators use /api/stellar-chat-moderation with a server-only Bearer token; browser-origin requests are rejected. Review can dismiss a report or mute a fingerprint for 10, 60 or 1,440 minutes. A mute changes chat eligibility only, not economic assets or gameplay. Players can also mute bubbles locally.

API, Redis and browser fixture tests have passed. A real-wallet preview with two physical clients, operational moderation review and independent security review remain required before enabling production chat.

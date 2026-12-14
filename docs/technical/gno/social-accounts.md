# Optional account linking

## Current status

Google, Telegram, Discord and X share the existing private social identity binding. The launcher lists all four consistently, but linking remains unavailable until production wallet authentication and provider adapters are configured and verified. No simulated login or linked badge. The existing V013 binding realm stays unchanged; other releases must not be silently treated as the same character registry.

## Backend flow

1. Establish a trusted wallet session with a verified, nonce-bound ownership proof and read the canonical on-chain CharacterProfile. The connected address alone is not proof.
2. Begin a provider-specific authorization request with a five-minute, one-time state, server-held PKCE verifier, S256 challenge and nonce. The state is bound to the verified wallet session, realm and player.
3. Atomically consume the state for the same session and provider before exchanging the code. An incorrect session cannot consume another session's state. Failed verification requires a new flow.
4. Exchange the authorization code using the configured provider adapter. Validate issuer, audience, signature, nonce and expiry for OIDC, or retrieve the immutable provider user ID from the authenticated API for OAuth. Bind the verified subject to the character only after verification.
5. Store only keyed HMAC indices for the subject and character. OAuth tokens and raw identity data must not be persisted or logged. Account linking must not grant wallet access, starter packs, GROW or referral rewards.

## Module boundaries

| Module | Responsibility |
| --- | --- |
| [social-providers.mjs](../../../server/social-providers.mjs) | Provider allowlist |
| [social-identity.mjs](../../../server/social-identity.mjs) | V013 private, atomic subject/character binding |
| [social-link-flow.mjs](../../../server/social-link-flow.mjs) | Session-bound state, PKCE and one-time callback consumption |

These modules are not public HTTP authentication endpoints. See [multiplayer identity](multiplayer.md#identity) for the separate anonymous session model.

## Wallet proof foundation

The current Adena source exposes SignArbitrary with a non-broadcastable sign-data document, origin and purpose. The internal player-auth module creates a five-minute nonce, verifies canonical Secp256k1 signatures and key-derived Gno addresses, consumes the nonce atomically, reads the active realm's CharacterProfile, and creates a one-hour private session with a hashed storage key. Older proofs without origin/purpose are rejected. The frontend adapter requests explicit approval only, through the supported-realm launcher account dialog on a compatible Adena wallet. The HTTPS POST endpoint /api/player-auth supports begin, finish, status and logout. It is disabled by default. The browser receives a host-only HttpOnly Secure SameSite=Lax cookie (one hour); session IDs are not exposed in JSON or browser storage. Source rate limiting uses an independent HMAC key. The supported-realm launcher can initiate verification and logout when Adena exposes SignArbitrary. The endpoint remains gated. Verified chat is opt-in and checks the currently connected wallet against the server session. Real Adena/browser compatibility remains a manual trial before broader rollout.

Modules: [player-proof.mjs](../../../server/player-proof.mjs), [player-auth.mjs](../../../server/player-auth.mjs), [player-auth-client.mjs](../../../app/chain/player-auth-client.mjs). Tests use generated Secp256k1 keys and concurrent nonce consumption; they are not live wallet tests.

## Endpoint configuration

Set PLAYER_AUTH_ENABLED=true only in a reviewed HTTPS environment. The owner has authorized the public Onyx testnet trial. PLAYER_AUTH_ORIGIN must exactly match the registered origin; PLAYER_AUTH_RATE_SECRET must be at least 32 bytes. Redis REST credentials remain server-only. The endpoint rejects cross-origin requests, non-JSON bodies, unexpected fields, oversized requests and rate-limit failures. It returns only the public player ID and username; logout revokes the server session. V013 is the only currently enabled character realm. V015 follows the audited release gate; its challenge pins the exact realm and the profile query cannot fall back to V013. Social account bindings still accept only V013 until a cross-release identity policy is reviewed. No social provider credentials are required for wallet proof alone.

## Provider adapters

The internal server adapters construct authorization URLs and exchange codes at fixed official endpoints. Google and Telegram use RS256 ID-token signature verification against the provider JWKS, with issuer, audience, nonce and expiry checks. Telegram must be configured for RS256. Discord uses identify and X uses read-only user scopes; the adapters retrieve the immutable authenticated user ID. The provider token is transient and only the verified subject is returned. Redirects from outbound requests are rejected. The callback URI format is PLAYER_AUTH_ORIGIN + /api/social-callback?provider=NAME. The callback route is implemented and gated by SOCIAL_LINK_ENABLED. Keep it disabled until live verification. Live credentials and real callback tests are still required.

References: [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect), [Telegram OIDC](https://core.telegram.org/bots/telegram-login), [Discord OAuth](https://docs.discord.com/developers/topics/oauth2), [X OAuth PKCE](https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code).

## Activation requirements

- Google OAuth/OIDC client; Telegram login client; Discord application; X OAuth 2.0 application. Each needs an exact registered HTTPS callback and a private server-side credential where required.
- Verified wallet authentication compatible with the actual Adena API, trusted session lifecycle and CSRF protection.
- Configure a durable private Redis instance and secret rotation. The API now supports status, link, callback and unlink; The launcher now reads server status and enables only configured providers for the verified current wallet. Live verification remains pending. Expose no public endpoint that accepts a browser-asserted subject or character.
- Cross-release identity migration and revocation require an explicit policy.
- Verify real provider callbacks and wallet proofs in a controlled environment before enabling the server flags.
- Provider and wallet configuration are not present in this commit. Do not put secrets in source control or public chat.

References: [OAuth security BCP](https://www.rfc-editor.org/rfc/rfc9700.html), [Telegram login](https://core.telegram.org/bots/telegram-login), [Adena integration](https://docs.adena.app/integrations/detect-wallet).

Tests: npm run test:backend and npm run test:frontend. The new backend unit tests cover all four binding keys, wrong-session/provider rejection, state replay and fail-closed verification. These are not live OAuth tests.

## Social HTTP routes

POST /api/social-accounts accepts status, link or unlink for the current verified V013 wallet; GET /api/social-callback consumes state bound to that session. Both require the configured HTTPS host and the existing auth rate limiter. The callback redirects only to the fixed launcher path; no token or authorization code is returned. Status and unlink check both HMAC indices atomically. Unlink removes the Growhaven association, not the external provider account or its authorization grant. Use a separate durable Redis service (SOCIAL_REDIS_REST_URL and SOCIAL_REDIS_REST_TOKEN), a stable SOCIAL_IDENTITY_SECRET of at least 32 bytes, and SOCIAL_LINK_ENABLED=false until audited. No provider credentials are committed. Existing link operations in flight can complete after unlink; do not initiate concurrent link/unlink operations. Real provider and Redis cluster compatibility remain to be verified.

## Launcher

The existing Link your accounts dialog uses the shared social account client and controller. Status is read from the server when opened and after explicit wallet verification. Unlink requires a second confirmation. OAuth navigation is restricted to the selected provider's fixed authorization endpoint and the registered local callback. The callback returns to the launcher, which reopens the dialog and reads server status rather than trusting the query string. Wallet changes invalidate displayed account status. No status is persisted in browser storage. V015 linking remains disabled until the cross-release identity policy is approved.

## Session scope hardening

Status requires the current wallet and supported world. A cookie belonging to a different wallet or realm returns no character. The launcher discards stale verification responses after account or realm changes, confirms the session via scoped status after explicit proof, and does not request a signature for a malformed challenge. These checks alone do not activate the production flag. A real Adena wallet approval is still required.

The API integration suite now exercises the full authentication handler with real disposable Redis and generated secp256k1 keys: invalid signer/origin, simultaneous nonce replay, cookie-only session ID, exact wallet/realm status, TTL, login rotation and logout. The same test wallet fixture is shared with realtime integration. Only the character reader is synthetic; this is not a real Adena approval or public-chain identity test. Run `npm run test:api:integration` against the existing disposable Redis fixture.

## Controlled Adena production testnet checklist

The project owner selected the public Onyx testnet for the controlled Adena trial. Production revision c572926 is READY at https://growhaven-pi.vercel.app with wallet-auth configuration scoped to that exact origin. OAuth providers remain disabled. Preview configuration is disabled for future deployments; earlier immutable preview deployments retain their original environment snapshot. Preview and production sessions have separate Redis namespaces. The [production auth smoke](https://github.com/ntfound-dev/Growhaven/actions/runs/48944949606) passed on December 12, 2026: challenge creation, origin and realm validation, invalid signature rejection, and no unauthorized session. A successful Adena login remains unverified.

1. Open the public production HTTPS site using an Adena-enabled browser, select Onyx and connect an existing V013 character. Verify that the extension exposes SignArbitrary. Do not create a character or sign a transaction solely for this test.
2. Open Link your accounts, then Verify player identity. Inspect the wallet prompt: Growhaven sign-in, current address, nonce and origin, no broadcast or fee. Cancel once; the UI must not claim verification.
3. Repeat and explicitly approve only the sign-data prompt. Confirm the displayed GH ID and username match the character, then close and reopen the account panel to check the scoped status. No seed phrase, signature payload or session cookie should be copied into chat or screenshots.
4. On the same site, enable verified chat only after confirming the current wallet is still selected. A second guest should receive the public name and ID, not the wallet address or cookie. End the verified session and ensure verified chat is rejected while anonymous gameplay remains possible.
5. Record pass/fail and Adena version, without secrets. If the extension does not expose the required method or the signed document differs, stop rather than falling back to transaction signing. Disable the production auth flag and redeploy if the trial fails. Provider callbacks are a separate activation step.

Backend and API integration passed for revision b231278, using synthetic wallet keys and real disposable Redis. Real wallet approval has not yet been observed.

## Production provider setup

Register each provider separately in its developer console. Use the following exact redirect URIs, without a trailing slash or additional query parameters. Do not paste client secrets into issue trackers or chat; store them as sensitive production environment variables in Vercel.

| Provider | Developer console | Redirect URI | Credential keys |
| --- | --- | --- | --- |
| Google | https://console.cloud.google.com/apis/credentials | `https://growhaven-pi.vercel.app/api/social-callback?provider=google` | SOCIAL_GOOGLE_CLIENT_ID, SOCIAL_GOOGLE_CLIENT_SECRET |
| Telegram | https://core.telegram.org/bots/telegram-login | `https://growhaven-pi.vercel.app/api/social-callback?provider=telegram` | SOCIAL_TELEGRAM_CLIENT_ID, SOCIAL_TELEGRAM_CLIENT_SECRET |
| Discord | https://discord.com/developers/applications | `https://growhaven-pi.vercel.app/api/social-callback?provider=discord` | SOCIAL_DISCORD_CLIENT_ID, SOCIAL_DISCORD_CLIENT_SECRET |
| X | https://developer.x.com/ | `https://growhaven-pi.vercel.app/api/social-callback?provider=x` | SOCIAL_X_CLIENT_ID, SOCIAL_X_CLIENT_SECRET |

Use the provider's confidential web application configuration and exact allowed callback. Google and Telegram require OIDC subject validation; Telegram's configured signing algorithm must match the supported RS256 verifier. Discord uses identify; X uses tweet.read and users.read. The existing implementation does not use email, contacts, posting or payment scopes. Keep the provider gate disabled until the corresponding developer-console settings and private durable identity store are ready. Verify each real callback and unlink flow independently. These are account links, not alternative wallet login or authority over blockchain assets. Provider availability, account requirements and pricing must be checked in the respective consoles before activation.

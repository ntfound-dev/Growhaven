# Privacy Policy

Effective: 11 December 2026

Growhaven is a Web3 farming and village game developed by DXJ Labs. This policy explains how the current application handles information and browser storage. Independent wallet, hosting and blockchain providers have their own policies.

## Information and purposes

When you connect a wallet, Growhaven uses its public address and network information to identify the relevant game account, read game state and prepare transactions. Character names, appearance, profession, assets, trades and other records submitted to the public blockchain may be visible to anyone. Linking a social account is not required to play; Google, Telegram, Discord and X linking is planned. The current launcher does not perform social sign-in or collect provider credentials.

The game uses information to provide gameplay, display balances and inventory, remember preferences, recover unresolved wallet requests and protect service availability. The current application does not install advertising or analytics cookies or tracking SDKs.

## Cookies and browser storage

Local storage remembers graphics preferences, local saves where local play is available, and acknowledgment of the privacy notice. Session storage supports account hints, interface state and pending transaction recovery. These are browser storage mechanisms, not advertising cookies.

The Cookies & privacy notice explains these uses. Selecting Continue only acknowledges the notice. It is not consent to advertising, analytics, wallet access or transactions. If optional tracking is introduced, its purpose and applicable choices must be disclosed before enabling it.

Open Cookies & privacy on the launcher to review Storage settings or show the notice again. Browser settings allow you to manage or clear site storage. Blocking essential storage may affect functionality; clearing it may remove local saves or recovery information.

## Cache and performance

The browser may retain public HTML, scripts, styles, images and other game assets. Cached public resources require revalidation before reuse, helping avoid outdated releases while reducing repeated downloads. Local static serving supports conditional ETag responses. Production static delivery uses Vercel's HTTP cache behavior.

Wallet responses and the presence API are not part of the public asset cache. The presence API sends no-store. The application does not introduce an offline blockchain ledger or service worker.

## Wallet and Auto-sign

Adena is an independent wallet provider. Wallet access and transaction approvals are separate from privacy acknowledgment. Auto-sign requires explicit authorization and uses the existing scoped session mechanism. Session signing keys are held in memory. The privacy notice does not read signing keys or change wallet permissions.

Review unresolved wallet requests before clearing browser storage. Clearing storage or closing the game does not undo a transaction or revoke an on-chain grant. Use the wallet's supported revocation and transaction review process.

See [Wallet and Auto-sign](technical/gno/wallet-autosign.md) for technical details.

## Optional multiplayer presence

Shared presence is optional. It uses a visitor token, position and visual activity to display other visitors. Presence is not proof of wallet identity. The server applies rate limits and estate permission checks where applicable. Visitor positions expire automatically; active positions use a 25-second expiry window. Rate-limiting records are separate from position records.

The source includes an optional local chat feature for a future deployment. Chat uses the same presence service and is visible to participants in the same room or property. The most recent message per sender is eligible for delivery for 12 seconds, and may remain in transient Redis records until replacement, leave or expiry. There is no chat history feature. Do not share sensitive information in local chat. You can mute remote bubbles or leave shared presence. Verified player identity and moderation are not yet enabled in production. Local chat blocking stores up to 100 realm-scoped verified player IDs on the browser, and anonymous blocks in memory; clear blocks removes these preferences. If reporting is enabled, a submitted report includes the selected message, sender and recipient pseudonymous session IDs, public verified author ID/name if present, room and reason. The separate private report store expires records after seven days from the first report in the message-day bucket. Reports are for human review, not automatic punishment. Authorized operators may dismiss a report or apply a temporary chat-only mute to its visitor ID and, if verified, its realm-scoped player ID. Mutes expire automatically after 10 minutes, one hour or one day. Review decisions are retained with the report; blockchain assets and gameplay permissions are unaffected.

See [Multiplayer and visits](technical/gno/multiplayer.md).

## Third-party services

Growhaven uses Vercel for hosting, Redis-backed services for optional presence, Adena for wallet interactions, and Gno.land/Onyx blockchain and RPC services for public game state. These services may process network metadata or other information required to perform their functions. Their own policies and retention practices apply to processing under their control.

External links are subject to the destination's policies. Growhaven does not control independent wallet providers or public blockchain infrastructure.

## Retention and public blockchain records

Browser data remains subject to browser settings, session lifetime and the relevant application feature. Presence positions expire automatically. Hosting and other independent providers may retain their own records according to their policies. Blockchain records are public and may remain available indefinitely; Growhaven cannot delete or rewrite confirmed transactions.

## Your choices and rights

You can review storage settings, decline optional multiplayer presence, disconnect through your wallet, and manage browser storage. Depending on applicable law, you may have rights to request access, correction, deletion or restriction of personal data controlled by DXJ Labs, or object to certain processing. Requests are subject to identity verification where necessary, applicable law and technical limits. These rights do not allow Growhaven to erase immutable public blockchain records.

## Security and changes

Growhaven uses separate wallet authorization and pending transaction recovery to reduce transaction risks. No website or blockchain service can guarantee absolute security. Protect your wallet credentials and never share your recovery phrase or private key.

This policy may be updated as features and data practices change. Material changes to optional data processing should be explained before introducing the relevant feature.

## Contact

For privacy questions, contact DXJ Labs through the [official Growhaven repository](https://github.com/ntfound-dev/Growhaven). Do not post private keys, recovery phrases or sensitive personal information in public issues. Request a private contact channel when discussing personal data.

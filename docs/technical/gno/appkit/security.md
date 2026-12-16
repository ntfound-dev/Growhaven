# Security and permissions

## Trust boundaries

Adena retains the master private key and controls wallet approval. AppKit manages connection UI and local account metadata. Connecting a wallet is not authentication of a Growhaven identity, signing permission, transaction confirmation, or delegated spending authorization.

| Threat or failure | Current control | Limitation |
| --- | --- | --- |
| Incorrect chain | Onyx-only allowlist, native network and account checks, application RPC chain verification | No other chain is supported. |
| Malformed account | Gno Bech32 checksum in package and application scope validation | Valid address alone does not prove ownership. |
| Account or provider change | Native account/network listeners, connection revision, post-handoff checks | Real-device event behavior still needs testing. |
| Duplicate approval | Adapter operation guard, onboarding busy/approval state | A slow wallet callback is not cancellation. |
| Pending game transaction | Existing scoped journal and receipt validation | Do not clear unresolved requests merely to retry. |
| Unauthorized generic writes | AppKit transaction and permission hooks reject | Existing game writes are independently authorized. |
| Key exposure | No embedded Gno master signer or key export in package | Existing gameplay session has a separate risk model. |

## Authentication and sessions

The existing identity client uses an explicit native SignArbitrary challenge issued by the backend. A successful wallet connection is not a replacement for a verified server nonce. Social account linking stays with the existing player identity service; AppKit's email/social and Reown authentication features are disabled in the manager configuration. Embedded Gno authentication and recovery are not implemented.

Auto-sign is managed by Growhaven's existing gameplay session module, not the AppKit package. Preserve its explicit duration, fee/spend, scope and receipt policies. The native session grant is realm-wide; the client's function allowlist does not make it an on-chain per-function permission. Local key deletion or modal disconnect does not revoke a native grant. See [wallet and auto-sign](../wallet-autosign.md) for precise policies.

## Operational restrictions

- Never log private keys, seed phrases, temporary session secrets or signed identity challenges.
- Do not retry a signing or transaction request automatically after timeout.
- Keep contract submissions and verification on the application's existing chain-specific path.
- Do not treat an AppKit callback or cached CAIP account as a committed chain receipt.
- Do not enable mainnet, generic transfers, embedded custody or additional blockchain signing without independent review.

## Known limitations

The native connection approval itself is not subject to a cancellation deadline in the port. Reads have bounded waits, but an unresolved original popup must be handled explicitly. The app uses separate direct-Adena and AppKit paths, so device acceptance must examine concurrency and wallet-provider changes. The connection-only package has not received an independent security audit. Fixture tests do not establish wallet behavior on actual Mises/Android or desktop extensions.

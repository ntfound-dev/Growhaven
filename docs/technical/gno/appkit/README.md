# Gno AppKit wallet integration

Growhaven's Gno connection adapter extends Reown AppKit using the injected Adena wallet. It is a connection layer, not a replacement for the Gno transaction, player identity or delegated gameplay subsystems.

## Scope

| Item | Current implementation |
| --- | --- |
| Package | `packages/wallet/` (private, version 0.0.1) |
| AppKit / Adena SDK | 2.0.0 / 0.2.0 |
| Supported network | Onyx testnet, `gno:onyx-1` |
| Wallet custody | Adena; no embedded Gno signer |
| Connection | Native AppKit modal and injected Adena |
| Identity, manual transactions, auto-sign | Existing Growhaven APIs |
| Public release | V0.1.3 |
| AppKit activation | Explicit `--wallet` build only; public Vercel configuration has not been enabled |

The implementation is derived from the compatibility lab at commit `73d358b72742596992c133e4cfbf863c853af4ca`. The experimental transaction probes and lab session signer were deliberately excluded.

## Reading order

- [Architecture](architecture.md) — package boundaries and account lifecycle.
- [API reference](api.md) — exported manager, Gno adapter and native transport.
- [Integration and local development](integration.md) — reproducible build, onboarding handoff and troubleshooting.
- [Security and permissions](security.md) — custody, explicit consent, account changes and unresolved operations.
- [Verification and release gates](verification.md) — commit-specific evidence, coverage and remaining acceptance.

Related: [Gno integration](../integration.md), [wallet and auto-sign](../wallet-autosign.md), [player identity](../social-accounts.md), [system security](../security.md).

Source: [wallet package](../../../../packages/wallet/README.md). This section covers only Gno; other blockchain adapters must have their own network and signing documentation.

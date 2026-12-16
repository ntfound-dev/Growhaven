# Growhaven multichain wallet

- `appkit/`: shared wallet connection manager.
- `gno/`: Gno adapter and native Adena transport; Onyx only.
- `stellar/`: reserved for Stellar testnet support; not implemented or selectable yet.
- `tools/tests/wallet/` (repository root): browser fixtures and acceptance tests.

Each chain owns its account validation, network selection and signing boundaries. Game transactions and player identity remain in the application. A future adapter must not reuse Gno addresses, signing permissions or RPC methods on another chain.

Connection-only port of the tested Gno AppKit lab at `73d358b72742596992c133e4cfbf863c853af4ca`. The native Adena connector, checksum validation, explicit network/account reads and account-event invalidation are retained. Lab transactions, local session signer and EVM demos are excluded. Onyx is the only configured chain. AppKit never authorizes spending or replaces the existing Growhaven player identity and transaction APIs.

The browser gate builds the actual wallet bundle and opens its native AppKit modal against an injected Adena fixture on desktop and mobile. It then resumes the real Growhaven V013 character adapter with read-only RPC fixtures and checks that no second approval or signing occurs. Physical Adena validation is separate.

The package has a committed lockfile and remains opt-in for the production build. Run `npm ci --prefix packages/wallet` and `npm run build --prefix packages/wallet`. The public Reown project ID is configured through the environment; it is not a wallet secret. Do not add private keys or real wallet data to tests.

To enable the wallet on the production-style local build: install the pinned wallet dependencies with `npm ci --prefix packages/wallet`, then run `npm run build -- --wallet`. Only this explicit build publishes the lazy AppKit bundle; regular and regression builds retain direct Adena. The existing account profile, receipt and auto-sign paths are unchanged. The public production configuration is enabled separately after the browser gate passes.

See the [Gno AppKit technical reference](../../docs/technical/gno/appkit/README.md) for API, architecture, security, local integration and verified release evidence.

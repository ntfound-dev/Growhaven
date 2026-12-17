# Stellar session authorization — proposed, not enabled

## Current decision

The active Testnet World requires actor authorization. The browser transport accepts a classic G-account, simulates the invocation, permits source-account credentials only, checks fees and requests approval plus an envelope signature. Varial SEP-43 signing methods do not establish support for revocable session policies. A SEP-53 chat proof grants no transaction authority. Manual approval therefore remains mandatory.

Adding a classic-account signer with SetOptions does not safely constrain contract, opcode or expiration. Do not use that shortcut, import wallet recovery phrases, store primary wallet secrets, treat a local timer as authorization or equate a WalletConnect session with permission to spend.

## Candidate design

Evaluate OpenZeppelin Stellar Smart Accounts with pinned dependencies, an on-chain verifier and policy in a separate Testnet lab. Audit actual protocol and WASM limits before deployment. A C-account differs from a G-account; World player state and NFTs are bound to owners. Do not automatically create replacement accounts or claim asset migration is supported. Review migration separately from the active World release. Transport changes would require contract-account authentication, fee sponsorship, authorization entries and receipt handling across signers without weakening the existing classic-account checks.

## Acceptance policy

- Offer 20, 30 or 60 minutes. Enforce expiry using ledger time, not the device clock. Generate a fresh session key for each grant and require owner approval to extend expiry.
- Bind network, World contract ID, owner, session key and policy version. Decode execute(actor, opcode, args), including types and bounds; permitting the execute method alone is insufficient.
- Begin with a conservative allowlist of zero-cost or bounded production maintenance after measuring fees. Restrict operations to owned assets and validate all nested invocations. Reject unknown calls. Initially exclude native payments, NFT transfer/listing/purchase, orders/barter, referral, staking/conversion, signer/policy changes, upgrades and arbitrary contract calls.
- Enforce operation count and cumulative fee budgets. A sponsor or relayer must also bound its own fees. Set final limits using smoke measurements and explicit player consent.
- End Session must immediately stop local signing, request on-chain revocation with owner authorization and show pending until confirmed. Do not claim revocation succeeded without a receipt. Ledger expiry remains effective offline.
- Never store the primary private key. Session credentials are ephemeral; persistence requires a separate custody design and threat model. Disconnect, network/account change, reload and journal conflict stop session use. Pending transactions still require resolution; never automatically resubmit.

## Release gates

Test expiry boundaries, revocation, replay/nonces, illegal opcodes and arguments, nested calls, incorrect account/network, fee limits, exhausted quota, two tabs, timeouts, lost RPC responses and recovery. In the isolated lab, verify deployed code hash, actual grant, permitted and forbidden operations, expiry, revocation and real mobile/desktop wallets. Require independent audit before mainnet. Preserve Gno/Adena behavior.

References: [Contract authorization](https://stellar.github.io/js-stellar-sdk/guides/07-contract-auth/), [OpenZeppelin signers and verifiers](https://docs.openzeppelin.com/stellar-contracts/accounts/signers-and-verifiers), [SEP-43](https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0043.md).

## Isolated implementation milestone

The [policy lab](../../../labs/stellar-session-policy) pins stellar-accounts 0.7.3, including the delegated signer security fix (see [upstream releases](https://github.com/OpenZeppelin/stellar-contracts/releases)). It implements the OpenZeppelin Policy interface for a single World recovery opcode with exact actor and enum argument checks, timestamp expiry, operation quota and uninstall. It is not a complete smart account, does not enforce fees, and has no real signature or deployment evidence yet. CI compiles and unit-tests the isolated policy; the active release is unchanged.

### Account and verifier candidate

Policy native tests passed 2/2 in run [50007379961](https://github.com/ntfound-dev/Growhaven/actions/runs/50007379961); WASM failed because spec shaking requires Stellar CLI. The lab now uses the verified CLI 26 and separate account/verifier crates. The account uses OpenZeppelin do_check_auth, an owner-only grant/revoke interface, a single active session rule and a pinned verifier/policy configuration. No generic rule or upgrade interface is exposed. New lifecycle tests are not yet verified. This remains a lab candidate, not a deployed or signed end-to-end integration. Fee budgets and actual authorization-entry signing remain release gates.

### Signed native host milestone

Run [50010818431](https://github.com/ntfound-dev/Growhaven/actions/runs/50010818431) passed three native tests. Policy WASM optimized to 11,822 bytes; the build failed the artifact check because the CLI selected only the root package. CI now builds each of the three packages explicitly. A new host test uses real Ed25519 signatures and XDR authorization entries with an ABI-compatible local probe at the pinned World address. It checks replay, wrong key, forbidden opcode, quota and revoked rule. Owner authorization is mocked for setup/revoke only. It is not a deployed World, physical-wallet or network test. Results are pending; production remains manual.

### Sponsor budget journal candidate

[CI #3](https://github.com/ntfound-dev/Growhaven/actions/runs/50012433763) passed four native tests and built the policy (11,822 bytes), account (27,520 bytes), and verifier (1,220 bytes). The signed host test uses a local World probe and mocked owner setup/revoke. It is not a network or physical-wallet test.

Network fees are not part of the World invocation authorization context. A separate trusted sponsor must validate the final envelope and reserve its maximum fee before signing. The isolated Python/SQLite journal uses integer stroops, immutable per-session/per-transaction and global caps, atomic reservations, unique authorization and envelope digests, expiry and revocation. It pessimistically consumes the full reserved amount even on failure or ambiguous receipt; there is deliberately no automatic refund or retry. The database must be durable, shared by every sponsor worker, and protected against rollback or deletion. SQLite is a lab reference, not a Vercel/serverless deployment design.

The journal accepts only trusted inputs: the session identifier must bind network, account, rule and grant; the intent digest must bind the verified authorization entry; the envelope digest and fee must be extracted from the exact final transaction (including any outer fee-bump envelope); expiry and revocation must come from current verified ledger state. No public caller may supply these values or set caps. The signer must serialize revocation/signing decisions, never sign a different envelope, and never bypass the journal. Outstanding signed envelopes cannot be recalled by local revocation; on-chain policy still applies. All numeric test limits are fixtures, not recommended fees.

Remaining release gates: real XDR validation and maximum fee extraction, trusted ledger freshness and synchronization, owner-approved budgets, signer integration, sponsor balance/reserve and rate limits, durable production storage, receipt reconciliation, Testnet measurement, and actual World compatibility. No sponsor credentials, wallet signing, deployment, or production activation are included in this milestone.

### Testnet deployment candidate

[CI #4](https://github.com/ntfound-dev/Growhaven/actions/runs/50014484523) passed 4 Rust and 7 sponsor journal tests, with unchanged WASM sizes. The separate Testnet deployment workflow repeats these checks, builds each package and requires the exact previously reviewed WASM hashes and current Testnet network limits before funding a fresh disposable identity. It deploys policy, verifier and account with explicit Testnet parameters, verifies each deployed code hash, then measures actual signed owner grant and revoke receipts with a 10 test-XLM fee ceiling per lifecycle transaction. The report records public IDs and receipts only. No World invocation, wallet connection, production sponsor or persistent owner key is included. A fresh run creates new disposable instances; do not retry an uncertain transaction using its previous identity or manifest. Deployment results are pending. This does not verify session-signed World operations or production fee protection.

### Testnet lifecycle verified; XDR integration candidate

[Deployment run #1](https://github.com/ntfound-dev/Growhaven/actions/runs/50016103973) succeeded: all three deployed hashes, owner binding, initial absence of session, signed grant receipt, active rule, signed revoke receipt and removal were verified. The public deployment report is the source of IDs and fees. The disposable owner is not retained. World was not invoked.

The new isolated SDK 17.0.2 codec supports address-bound ADDRESS_V2 authorization only, a single exact World recovery call with no nested authorization, short ledger validity and the pinned OZ signature shape demonstrated in the native host test. It validates a regular unsigned envelope with a single invocation, matching auth tree, trusted sponsor source and actual fee, returning a nonce-bound intent and network-specific transaction hash. Fee-bump, delegated owner entries, other opcodes and unknown credential types are not supported. The candidate tests are offline and CI is pending. The returned fee is not a simulated minimum or a receipt; a real sponsor must enforce current ledger and owner grant, enforced RPC simulation, transaction time bounds, balance, durable reservations and exact-body signing. No network signer or World integration is enabled. The next network experiment needs a fresh disposable smart account and owner-authorized player creation; the previous owner was intentionally destroyed.

### World Testnet proof candidate

[CI #7](https://github.com/ntfound-dev/Growhaven/actions/runs/50027159496) passed the XDR gate after replacing Python dictionary conversion of vector signer keys with explicit native SCMapEntry encoding. The new separate workflow verifies the previously deployed core manifest and the reviewed lab hashes, uses a fresh disposable owner, C-account and sponsor, creates one disposable Farmer via explicit OZ 0.7.3 delegated owner authorization, then attempts one session-signed recovery with a bounded regular Testnet transaction. It runs enforced simulation before signing, reserves the exact envelope fee in a local journal, records public receipts and checks wrong key, replay and revocation without submitting rejected calls. No existing player assets are touched. The fee cap is a lab fixture. No permanent sponsor service, wallet UI or production migration is implemented. CI and network results are pending. Pinned source reference: https://github.com/OpenZeppelin/stellar-contracts/blob/v0.7.3/packages/accounts/src/smart_account/test/auth_entries.rs.

### World proof passed; browser signer candidate

[World Testnet Proof #1](https://github.com/ntfound-dev/Growhaven/actions/runs/50028147089) confirmed owner character creation, starter claim, wheat planting, one session-signed recovery with separate sponsor and fee reservation, changed player state, rejection of wrong key/replay/revoked authorization by enforced simulation, and unchanged state after rejected calls. All three lab hashes were verified. This is evidence for the tested recovery path only, not all gameplay or production sponsorship.

The isolated browser signer uses the official Stellar JS SDK 17.5.0 authorizeEntry callback and XDR types with the OZ 0.7.3 payload. It creates an in-memory ephemeral key, accepts only a verified 20/30/60-minute on-chain grant from a future trusted adapter, restricts signatures to exact recovery invocations and discards the key reference on stop or validation failure. It never exports the secret or submits a transaction. JavaScript garbage collection is not a guaranteed secure memory erase. The module is not exported by browser-entry, bundled into the active wallet flow or enabled in production. The verified-state adapter, physical owner-wallet signing, durable sponsor, pending receipt handling, revocation UX, safe account migration and independent audit remain open. Tests are offline; CI results pending.

### Browser signer regression correction

Wallet Transport #19 failed its new signer test because the SDK represents an invocation function name as an XDR string wrapper rather than a plain JavaScript string. The candidate now compares the canonical XDR invocation against the expected World and method, retains independent exact argument validation, and decodes test symbols through the SDK. The existing manual transport checks passed; no change to that transport is needed. Reverification is pending. The browser signer remains disabled in production.

### Read-only verified grant adapter candidate

All four wallet/frontend/contract workflows for commit d17af6a passed, including Wallet Transport #20. The new grant reader uses the official SDK to fetch account instance storage and policy Grant(account, rule) directly. It pins the three verified WASM hashes, validates the embedded ledger keys, owner/configuration, active rule, ephemeral signer key, quota, TTL and expiry using a consistent snapshot and ledger time. A local wall-clock check only rejects stale RPC data; it does not authorize a session. It checks wallet address/network before and after reads and fails closed on missing state or a ledger boundary. The public Testnet RPC is trusted, not independently consensus-verified. The explicit server override is for fixtures, not user input. No contract change or new deployment is required. This is an isolated candidate with offline fixtures pending CI, not proof of physical wallet or live grant reads. Sponsor and actual owner grant/revoke wallet flow remain release gates.

### Grant reader fixture correction

Wallet Transport #21 passed the existing transport and isolated signer checks but failed while constructing the new ledger fixture. SDK 17.5.0 requires ExtensionPoint.v0() instead of the legacy union constructor. The test fixture now uses the supported factory; production reader checks are unchanged. Browser Wallet #14, Frontend #28 and Stellar #77 passed. Grant reader reverification is pending; owner-wallet lifecycle and live grant reads remain open.

### Owner lifecycle adapter candidate

Wallet Transport #22 passed the grant reader fixture checks and existing signer and transport tests. The reader now additionally inspects a reviewed C-account with or without an active rule. The isolated owner lifecycle constructs only grant and end_session transactions, checks the reviewed configuration before approval and again before broadcast, checks the source-account auth and exact signed envelope, uses the wallet owner signature, coordinates browser locking with manual wallet operations and journals before submission. End stops local signing immediately; it only reports REVOKED after confirmed receipt and absent active rule. Lost responses remain pending without automatic retry. If a grant confirms after the local key is lost, the owner must revoke it. This adapter is not exported by browser-entry or wired to the active Varial UI. Tests cover boundary checks and account inspection; successful signed lifecycle through a wallet fixture, physical wallet testing, unified pending journal handling, sponsor connection and account provisioning remain open. No production changes.

### Signed owner lifecycle fixture and shared panel

Wallet Transport #23 and the three accompanying regression workflows passed. This batch adds a real SDK Ed25519 owner-envelope signing fixture with simulated ledger state, including grant, pending receipt, activation, revoke, rejected approval, fee ceiling, unsigned envelope, lost response/reopen, and local stop during approval. A revision guard cancels in-flight owner operations stopped before broadcast. The shared existing auto-sign presentation now accepts a validated network duration subset; its Gno defaults remain 10/20/30/60 and 10 minutes. Stellar can request 20/30/60 with 20 minutes as default. No second panel is introduced and no Stellar UI is mounted yet. Fixture and UI tests require CI verification. No live wallet or sponsor service is enabled.

### Shared panel bridge candidate

The a6160f3 regression batch finished with eight successful workflows and one cancelled generic Browser run. Signed owner lifecycle fixtures, shared presentation and Stellar checks passed. The isolated panel bridge reuses mountAutoSignPresentation, with Stellar's duration subset and a separate lifecycle status reader. It distinguishes pending, verified active, expired/local-key-lost and unknown state, requires consent and explicit fee approval, and permits revocation even when the sponsor release gate is off. Start is disabled by default; no sponsor readiness is inferred from client configuration in production. The future caller must supply reviewed Stellar-specific markup text and a trusted release gate. No duplicate dialog or active stellar.html mounting has been added. New bridge fixture tests and read-only inspection require CI verification. Live wallet provisioning, sponsor and production integration remain open.

### Sponsor engine candidate

Wallet Transport #25, Browser Wallet #17, Frontend #31 and Stellar #80 all passed. The new isolated Python sponsor engine accepts one canonical signed recovery authorization, constructs the envelope itself, verifies the grant through a required trusted server-side reader, enforces RPC simulation, checks freshness and exact prepared authorization, and atomically reserves the full maximum fee plus one outstanding submission per sponsor before signing. The journal releases the outstanding gate only after a matching definitive SUCCESS/FAILED receipt; budget reservations are never refunded automatically. A crash before submission can deliberately leave a stuck reservation, requiring operator reconciliation. NOT_FOUND is not proof of non-inclusion. Tests use real SDK signatures with a fixture RPC, not live sponsorship. The engine is not an HTTP endpoint, does not provision a sponsor key or grant registry, and is not deployed. A reviewed server-side live grant reader/registry, authenticated access, durable storage and one shared journal per sponsor, rate limits, pending recovery and audit are still required. No production key or deployment is involved.

### Operator registry and unsigned preparation

Session Policy Lab #9 passed. The server-only registry now reads direct ledger XDR, pins all three reviewed WASM hashes, validates operator-configured owner/account/policy/verifier bindings and active grant data with ledger freshness, and enrolls immutable budgets atomically with historical account ownership. Re-enrollment cannot reset spent fees. The sponsor engine exposes read-only recording simulation to obtain the exact unsigned recovery authorization for the browser; it never returns a sponsor signature or accepts a client fee. Operator enrollment is explicit and no public registration exists. New offline registry tests and preparation candidate await CI; actual HTTP authentication, persistent deployment/storage, live grant read and funded sponsor are not configured. No production activation.

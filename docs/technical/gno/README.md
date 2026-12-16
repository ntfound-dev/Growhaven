# Gno.land technical documentation

Start with the system overview, then use the domain references for exact release rules. Documentation separates implemented behavior, dated verification and proposed features.

[Gnome Tavern reviewer guide](review.md)

## Architecture and integration
- [System architecture](architecture.md): topology, state ownership, transaction lifecycle and failure domains
- [Persistent state and indexing](storage.md): farm records, AVL ranking, referral, pagination and deferred reward storage
- [Frontend](frontend.md): scene controllers, modules and runtime lifecycle
- [Backend and HTTP API](backend.md): routes, identity, Redis and operating boundaries
- [Security model and invariants](security.md): permissions, custody, threats and release checklist
- [Module invariants and verification](invariants.md): property IDs, source guards, test evidence and unresolved coverage
- [Developer integration guide](integration.md): actual RPC, browser adapters, wallet, receipts and external integration boundaries
- [Developer tutorials](guides/README.md): scenario-based read, production, payment and verification examples
- [Wallet and auto-sign](wallet-autosign.md)
- [Gno AppKit wallet package](appkit/README.md): architecture, API, integration, security and release evidence
- [Multiplayer and chat](multiplayer.md)
- [Player identity and social accounts](social-accounts.md)

## Smart contract reference
- [Contracts and release assembly](contracts.md)
- [Unified V016 rules and verification](unified-contract.md)
- [Contract API reference](contract-api.md): detailed function contracts and wire formats
- [Module API reference](api/README.md): source-checked per-function access, requirements, effects, return formats and rejection conditions
- [Release-specific export inventory](api-release-reference.md): reproducible manifest-checked declaration generator and verification status
- [Marketplace and settlement](marketplace.md)
- [Economy policy and verification](economy.md): current candidate rules and evidence limits
- [Coin conversion boundaries](coin-conversion.md)
- [GROW audit](grow-audit.md)
- [Tokenomics release audit](tokenomics-release-audit.md)

## Detailed economic and asset policies
- [Adaptive player rewards](adaptive-emission.md)
- [Staking custody and productive benefits](staking.md)
- [Lamp NFTs](lamps.md)
- [Tokenomics frontend integration](tokenomics-frontend.md)
- [Funding accounting](funding.md)
- [Ecosystem Fund accounting](ecosystem-fund.md)

## Operations and evidence
- [Release status](current-status.md)
- [Gas, storage and capacity evidence](performance.md): measured receipts, index tests and limitations
- [Local development and testing](local-development.md)
- [Deployment](deployment.md)
- [Migration and release compatibility](migration.md): historical inventory, reconciliation, token identity and cutover gates
- [Privacy and browser storage](../../privacy.md)
- [UI design rules](../design.md)


## Historical records
- [Legacy archive](../../teknis/legacy/README.md): previous releases, economy experiments, CI checkpoints and visual evidence

## Reading order and verification limits

For integration, begin with architecture, then contract API, integration and security. For release engineering, begin with current status, deployment, migration and invariants. The active economy guide summarizes V016 candidate policy; old experiments and dated checkpoints are retained in the legacy archive. The export scanner exists, but complete assembled inventories have not been generated and verified in this review. Documentation does not establish live chain status, independent audit certification or mainnet readiness.

Keep evidence dated and commit-specific. Update the relevant reference rather than duplicating rules. Documentation is not authorization to deploy or enable candidate writes. [OpenZeppelin's documentation](https://docs.openzeppelin.com/contracts/5.x) is a structural reference for separating guides, API details and access-control explanations; Growhaven uses Gno, not OpenZeppelin Solidity contracts.

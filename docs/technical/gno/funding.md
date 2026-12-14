# Funding accounting

The internal `server/funding-ledger.mjs` module projects a private, ordered journal. It is not a smart contract, bank integration, public fundraising endpoint, or payment verifier. No actual receipts or personal details belong in the repository.

## Accounts and evidence

Create a separate account per confirmed receipt/tranche. A record includes a unique event ID, account ID, timestamp, external movement reference (including transaction output/event index where applicable), asset denomination, decimals, testnet flag, amount in atomic units, source, agreement reference, evidence reference, verifier and approver. Actual identity, authorization and evidence validation must be performed by the private accounting workflow. Distinct strings do not prove independent people.

Accepted sources are released Onyx presale proceeds, verified token-investor proceeds, verified equity-investor proceeds, received grant tranches and received hackathon prizes. A promise, presale escrow, game Coin, stake principal, user LP, treasury balance or ecosystem revenue is not a receipt in this ledger. Equity funding never creates an investor token grant. Testnet assets are not real cash.

| Source | Approved baseline budget |
| --- | --- |
| Presale | Development 40%, liquidity 30%, security 10%, marketing 10%, reserve 10% |
| Investor | Development 40%, team compensation 25%, infrastructure 10%, security 10%, expansion 10%, legal 5% |
| Grant | Development 50%, infrastructure 15%, security 20%, documentation 10%, testing 5%; actual grant terms override |

Grant accounts require explicit approved program categories. Restricted grants remain isolated even when denomination matches another account. Rounding residue remains locked for spending; a documented return can include it. There is no buyback, airdrop, direct founder distribution or cross-account funding path.

## Journal and reconciliation

`receipt` records verified funds; `reserve` commits an approved category to an obligation; `settle` records a confirmed payment against that obligation; `release` releases an unused commitment; `return` records a confirmed return with category splits. A reserve is not a payment. Movement references and obligation IDs cannot be reused; use one normalized reference per external movement across imported ledgers.

For each account and asset: cash balance = received − settled expenses − returns. Available = cash balance − outstanding commitments. All amounts use BigInt internally and strings at the output boundary. No exchange rate or USD aggregation is inferred.

## Operational gates

The projection is not durable storage, an append-only database, an authentication layer, or a bank reconciliation process. Before actual accounting use, implement private persistence with transaction/uniqueness constraints, independent authenticated approvals, verified receipt import, per-account bank/custody reconciliation, liabilities/tax review and backup. Do not serve the journal or agreement references to players. Aggregate publication must redact private data. Keep ecosystem revenue and surplus accounting separate.

Presale still relies on the existing Onyx-only escrow, council, refund and fixed treasury release. Only a verified release receipt can enter project accounting; the module cannot release escrow. No funding or sale has been activated by this implementation.

Run the deterministic unit suite: `node --test tools/tests/backend/funding-ledger.test.mjs`.

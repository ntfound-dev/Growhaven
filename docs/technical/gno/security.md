# Security model and invariants

Engineering reference, not an independent audit. Source baseline cdad08a. Release-specific security properties apply only to the exact assembled package and verified configuration. See [GROW audit](grow-audit.md), [tokenomics release audit](tokenomics-release-audit.md) and [current status](current-status.md).

## Trust model

| Actor / boundary | Authority | Not authorized by that role alone |
| --- | --- | --- |
| Player wallet | Sign transactions for its address; approve grants and token allowances | Another player's assets |
| Delegated signer | Native grant scope, expiry and budget; client further restricts actions | A function-scoped native grant is not established |
| Game contract | Validate ownership, jobs, stock, roles, settlement | Off-chain UI cannot override it |
| Settlement realm or internal unified module | Execute reviewed settlement under its release rules | Arbitrary external transfer callbacks |
| Token controller / approved recipients | Defined token allocation and administrative operations | Unrestricted player escrow withdrawal |
| HTTP verified session | Optional public identity and permitted social binding | Token approval or signing |
| Anonymous visitor | Bounded presence and chat | Verified character ownership |
| Moderator | Gated report review and temporary mute | Wallet, game assets or token administration |

Client and network inputs are untrusted. The blockchain is authoritative for economic state. The backend is trusted for its own ephemeral identity/presence data and must not be trusted with player master keys. Admin and recipient addresses must be verified against final source; the table is not a deployed RBAC implementation.

## Economic invariants

| ID | Property | Evidence / qualification |
| --- | --- | --- |
| E01 | Issuance minus spent equals outstanding Coin; P2P transfers do not mint | Candidate issuance-site and accounting tests |
| E02 | A paid or starter claim cannot deliver its entitlement twice | Starter and pack claim guards; version-specific eligibility |
| E03 | Input consumption, job ownership, slot capacity and readiness precede output | Signed production fixtures and source checks |
| E04 | NFT transfer must respect ownership, eligibility and busy-state restrictions | Per-asset restrictions; do not infer uniform transferability |
| E05 | GROW payment and eligible delivery settle atomically, including rejected-delivery rollback | Signed settlement tests; exact allowance where specified |
| E06 | Conversion spends Coin and transfers already funded GROW; no mint | Candidate conversion is publicly gated |
| E07 | Realm GROW custody covers tracked conversion, order and stake liabilities | Unified source and local tests; live reconciliation pending |
| E08 | Token initial issuance and allocation totals agree; releases stay within pool caps | Nine-pool candidate invariants; identity/migration unresolved |
| E09 | Normal daily claims cannot be paid twice; reserve and claimed amounts remain separate | Candidate reward accounting tests |
| E10 | No promised equal monetary return, price floor or unrestricted redemption | Economic design constraint; simulation does not prove market demand |

These properties are a review checklist, not a formal proof. [Module invariants and verification](invariants.md) maps detailed module properties to source, local VM tests, signed transactions and open release gates. Review [unified rules](unified-contract.md), [economy](economy.md), [marketplace](marketplace.md) and [tokenomics](../../tokenomics.md) for details.

For state/index consistency, rank balancing, pagination, deferred entitlement retention and compaction, see [storage invariants ST01–ST10](storage.md#storage-invariants-and-maintenance). Those supplement the economic properties above and do not constitute a new formal proof.

## Threats and controls

| Threat | Existing control / design | Remaining concern |
| --- | --- | --- |
| Forged caller, wrong chain or realm | Runtime actor checks, exact scope, chain validation | Final mainnet dependencies and ABI not verified |
| Replay / duplicate purchase | Receipt/claim guards, nonce or quote checks where applicable, pending journal | Ambiguous broadcast must be resolved before retry |
| Stale price, insufficient stock or allowance | Exact quote and on-chain revalidation | Review every entry point; no blanket allowance assumption |
| Session key theft | In-memory key, bounded expiry/native cap, explicit revoke | Grant is realm-wide; client allowlist is not a security boundary |
| Custody / admin abuse | Fixed recipients and candidate-specific authority checks | Key governance, recovery and independent custody need review |
| Multi-account farming | Eligibility and bounded reward policies | No proof of one wallet per human; Sybil risks remain |
| Wrong token identity | Pin exact realm and manifest digests | Never treat a second 100M issuance as migration |
| RPC outage or false zero | Typed reads, bounded recovery, fail closed | Verified fallback and production capacity still needed |
| Forged chat identity | Nonce proof, exact character lookup, server author stamping | Anonymous evasion and manual wallet verification |
| HTTP abuse | Origin checks, bounded payloads, HMAC/rate limits | Production abuse/load validation |
| OAuth replay | Session-bound one-time state, PKCE and provider verification | Real provider callback verification pending |
| Malicious or lost mobile key | Planned hardware-backed key protection / encrypted vault | Android wallet not implemented or audited |

## Auto-sign boundary

The application allowlist limits its own delegated signing requests. A stolen session key may invoke other functions permitted by the native realm-wide grant. The existing testnet policy uses a 0.5 GNOT native spending cap and 10/20/30/60-minute expiry. That cap is not a general cap on the value of Coin, GROW or NFTs at risk. Reload discards the local key but does not revoke the native grant. End session or wallet session management is required. Pack payments remain manual. Read [wallet guide](wallet-autosign.md) before using real-value funds.

## Release checklist

- Pin source, dependency versions, network, account, realm and candidate digest.
- Review exported mutations, caller checks, monetary arithmetic, storage and all treasury/custody paths.
- Test authorized, unauthorized, stale, duplicate and rollback paths in signed native VM transactions.
- Verify actual package activation and published source; reconcile token supply and old liabilities before any migration.
- Confirm frontend scope, physical wallet behavior, recovery and explicit approvals; never enable writes merely from query parameters.
- Review key rotation, operational monitoring, privacy and incident ownership. Obtain independent review before exposing real assets.
- Do not broadcast or change production routing without explicit authorization.

## Incident handling

For an uncertain payment, retain the request and transaction hash; verify receipt, account and exact realm before another attempt. For exposed delegated keys, stop local use and revoke the native grant. For mismatched contract identity or inert deployment, keep new writes disabled and inspect public proof. For compromised backend credentials, disable affected gated features, rotate server secrets and invalidate sessions as applicable. These are operational procedures, not claims of an automated incident platform.

Report vulnerabilities privately through an agreed maintainer channel. Do not publish exploitable details, player secrets or seed phrases in issues. No formal bug bounty or guaranteed response time is asserted.

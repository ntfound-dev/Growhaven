# Smart accounts and session authorization

## Why sessions are separate from normal wallet signing

Ordinary gameplay uses a classic G-account and manual approval. A smart C-account can instead validate Soroban authorization entries according to contract rules. These are different owner addresses: existing character/NFT ownership is not automatically moved. The public game does not provision smart accounts or enable Auto-sign. The implementation described below is a verified, isolated Testnet recovery lab.

Adding a classic account signer through SetOptions or starting a timer in the browser does not constrain the exact World function. Never import the primary wallet secret or infer spending permission from a SEP-53 chat signature.

## Components and trust

| Component | Responsibility |
|---|---|
| Smart account | Permanent owner rule; owner-authorized grant/revoke of one recovery rule |
| Session policy | Validate actor, World, function, opcode, payload, expiry and quota |
| Ed25519 verifier | Verify external session signer signature |
| Verified grant reader | Read live grant and check reviewed WASM hashes |
| Session signer | Fresh in-memory key, canonical authorization digest, exact scoped signature |
| Sponsor engine | Build and simulate envelope, enforce budgets, reserve fee and reconcile receipt |
| OpenZeppelin Relayer | Sign exact sponsor envelope without providing private key to application |
| RPC | Submit and return confirmed Testnet receipt |

Sources: [session workspace](../../../labs/stellar-session-policy/README.md), [wallet package](../../../packages/wallet/stellar/README.md), [Relayer operator guide](../../../labs/stellar-session-policy/relayer/README.md). SDK 30.0.0 and pinned OZ 0.8 dependency port; Kit 0.11.1, JS SDK 17.5.0, Python SDK 17.0.2, Relayer v1.10.0. The local OZ port is not independently audited.

## Scope of a grant

A grant is for the pinned World, the smart account itself, execute opcode 3073 and exactly one of Rest, Sleep or Drink. These actions restore player needs; they cannot transfer ownership, trade, produce items, convert Coin, manage other grants or authorize arbitrary invocations. The policy checks authenticated session key, ledger timestamp and remaining operation quota, with one active non-default rule, 20/30/60-minute duration and up to 60 operations. A local timer is presentation only. Renewing requires fresh owner approval and a new key.

## Lifecycle

```mermaid
sequenceDiagram
    participant O as Owner
    participant A as Smart account
    participant J as JS session signer
    participant S as Sponsor
    participant L as Relayer
    participant R as Testnet RPC
    J->>J: Generate ephemeral key
    O->>A: Authorize scoped grant
    J->>R: Verify code hashes and live grant
    J->>S: Request scoped recovery preparation
    S->>R: Simulate and prepare
    J->>J: Check canonical authorization digest
    J->>S: Signed authorization entry
    S->>R: Enforced simulation
    S->>S: Reserve fee and source gate
    S->>L: Request signature of exact envelope
    L-->>S: Signed envelope
    S->>S: Verify body and signer
    S->>R: Submit once
    R-->>S: Confirm receipt
    O->>A: Authorize revoke
    J->>J: Stop local signing
```

The JS signer uses the OZ 0.8 AuthDigestPreimage, including account, signature payload and context rule IDs. Smart Account Kit's preimage-v1 digest must equal the local canonical computation; mismatch stops signing. Delegated owner authorization uses the structured preimage, not a raw digest argument. The grant reader checks the exact account, policy and verifier code hashes and returns the verified oz-0.8 marker. A local key alone is not a grant.

## Sponsor accounting and failure recovery

The sponsor accepts only the scoped authenticated request, constructs its own envelope and verifies enforced simulation before reserving maximum fee and source sequencing durably. Relayer receives only the unsigned XDR on a private authenticated loopback endpoint; its returned signature, source and exact body must match. The sponsor submits the validated envelope exactly once and retains its hash and receipt. This is sign-only integration, not Channels fee-bump.

Unknown responses remain reserved. Release only after confirmed terminal result or bounded non-inclusion with trusted history; a rejected/uncertain signature is not permission to send an altered envelope or switch to another signer. Client cancellation tombstones cannot cancel an already-reserved submission. Revocation must stop local signing immediately and remain pending until confirmed on-chain. Ledger expiry remains authoritative offline. Reload/disconnect/network change must invalidate the local session.

## Running and verifying the lab

Build all three WASMs following the [Protocol 30 CI](../../../.github/workflows/stellar-protocol30.yml) and [lab README](../../../labs/stellar-session-policy/README.md). The reviewed private runner [Relayer workflow](../../../.github/workflows/stellar-relayer-testnet.yml) uses exact artifacts, temporary encrypted credentials, private Redis and one funded disposable Testnet sponsor. Do not expose its signing endpoint publicly. The old physical wallet provisioning/serve scripts are deliberately blocked for the new release; do not use historical commands.

| Evidence | Result |
|---|---|
| [Internal signed session proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50723652179) | Account/owner rule/grant, signed recovery and revocation |
| [Kit transport tests](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429) | Digest parity including Rest, Sleep and Drink |
| [Real Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) | Actual recovery, state change, retained receipt, wrong-key/replay/revoked simulation rejection and revocation |

The live recovery does not establish a separate signed receipt for every permitted action. Disposable accounts and credentials were removed from the runner; no production sponsor exists. Current public Auto-sign remains disabled until physical owner-wallet acceptance, full panel lifecycle, persistent private hosting, shared rate limits/source serialization, TTL recovery, custody and independent review are addressed. See [security findings](session-security-audit.md).

For earlier experiments and their original limits, see the [historical version](https://github.com/ntfound-dev/Growhaven/blob/c0330a81cd55938aebd3a9238db5e27b7e64f4ef/docs/technical/stellar/session-authorization.md). Current instructions intentionally omit superseded SDK 26 implementation steps.

## Player-funded alternative (candidate)

The owner may instead explicitly fund a dedicated classic G fee account, not the primary wallet and not the Smart Account C address. The local ephemeral fee key signs only the scoped recovery envelope constructed by this adapter; the owner is installed as a second signer of the fee account in the funding transaction and can manually merge it back into the owner address. All money placed in the fee account (including network reserves) is at risk if the fee key leaks: classic signers are not opcode-scoped by the protocol. Never add this key to the primary wallet. The fee account must have only the owner recovery signer, threshold weights 1, and no other subentries. The browser checks the account entry, uses recording then enforced simulation, limits per-action and cumulative maximum fees locally, shares the owner receipt lock, and never resubmits an uncertain transaction. The hard custody limit is the separately funded balance; local caps are not an on-chain classic fee budget. Funding/refund builders require explicit owner signing and confirmation; no automatic payment or migration is implemented. A fresh session uses a new fee account; losing the ephemeral key does not remove the owner's recovery signer. The user must retain the public fee account address and confirm the funding receipt. The candidate remains isolated: automated tests cover funding/refund envelopes and journal classification, not a signed live direct recovery or actual wallet confirmation. No developer sponsor is required for this alternative; the previous relayer remains optional.

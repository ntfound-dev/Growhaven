# Stellar documentation audit — December 21, 2026

Source baseline fa5520f08abc87b28922edc56c6776d96c383870. Scope: technical guides, source-adjacent contract documents, wallet and session lab, and shared navigation. Reconciled against active manifests/configuration, CI logs and Vercel metadata. Not a full new code/security audit, physical-device test or exhaustive external-link crawler.

| Area | Reconciliation |
|---|---|
| Versions | SDK 30.0.0, CLI/Host 30.0.1, local OZ 0.8 port; older SDK 26/28 labeled historical. |
| WASM | World 127137 B, 3935 B headroom; distinguish six core and three lab artifacts. |
| ABI | Numeric execute; explicit ScVal; TGROW balance account parameter. |
| Gameplay | 26 actual signed transactions and 83 assertions, not synthetic population throughput. |
| TGROW | Verified constructor, supply and reserve; disposable authorities, never active currency. |
| Session | Actual recovery via Kit and Relayer, revocation; no public provisioning, no physical-wallet claim. |
| Production | READY on fa5520f, not evidence of physical wallet acceptance. |
| Security | Historical findings retained, open release gates explicit. |

Inventory: 14 technical-guide files, five contract documents, wallet README, two session-lab READMEs, plus root and shared technical navigation. Marketplace, multiplayer and release-history already describe limited capabilities or historical evidence; retained. Current instructions in English; dated mixed-language audit records retained. No changes to runtime, Gno, contract IDs, grants or deployment. See [current status](current-status.md) for remaining functional release gates.

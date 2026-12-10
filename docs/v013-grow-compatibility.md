# V0.1.3 GROW compatibility checkpoint

Source reviewed at 15cc21ab48e76de64fddeaea5e43551deb2690ca. Existing GROW dependency blobs match the historical release simulation manifest. Live source proof is a separate read-only CI job; no token configuration or broadcast.

- Historical `grow.SettleConversion` allows only world_full. V0.1.3 direct legacy ConvertCoin is expected to reject and roll back. Use Market ConvertCoinV01 with a funded pool; never change the existing token or initialize it again on Onyx.
- The V0.1.3 generator rewrites World and Market realm names, not GROW. Market callbacks require exact candidate World and Market package paths. GROW TransferFrom derives spender from the previous realm; user approval must target the new market address.
- Source defines separate conversion reserve, order liability and unallocated surplus; no public sweep. Existing GROW premium entitlements remain in the token realm. No launch/distribution or pool funding on Onyx authorized.

New targeted signed localhost tests: unauthorized debit and reserve, legacy conversion rollback, empty pool, funded conversion, incorrect/stale quote, replay, Coin conservation, escrow reserve/deliver, failed delivery rollback, cancellation/refund and token conservation. Disposable setup supplies only test tokens and seller state. Local 100M gas-wanted ceiling is not an Onyx limit. Existing passing commodity, starter, gas and index suites are not rerun. NFT/service/premium lifecycle and full live candidate integration are not covered by this new targeted suite. CI status pending at commit; no deployment.
## Verified 10 December 2026

[Run 48450135429](https://github.com/ntfound-dev/Growhaven/actions/runs/48450135429) both jobs PASS. Live source: all five GROW .gno files matched trimmed source; historical manifest matches local blobs; total supply and registry key verified at observed height 1746957. Signed localhost: funded conversion, rejection of legacy route, stale quote, rollback, order escrow delivery/refund/replay and supply all passed. Measured ConvertCoinV01 gas 31,560,170, storage +3,568 bytes; DeliverGrowOrder gas 34,213,423, storage +5,837 bytes; CancelGrowOrder gas 29,478,719, storage +5 bytes. Local measurements only; not Onyx production quote. No GROW release or deployment.

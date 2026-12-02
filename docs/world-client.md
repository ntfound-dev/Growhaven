# World client integration

The public World diagnostic reads the existing Onyx realm, not a new package. The local farm and Valley mode are unchanged. This is the first client implementation step for P3/P4/P5, not a 3D village release.

- `chain/world-reader.mjs`: fixed World realm, actual RPC profile (Snapshot, Inventory, Production, Needs, Scores), public FarmCount/OrderCount/AssetCount, weekly leaderboards and bounded order/asset pages. Address input is public and read-only; it is not wallet authentication.
- `chain/world-contract.mjs`: typed read validation and unsigned payload builder for already-deployed actions, including existing farm, economy, recovery and hen operations. No signing path in this diagnostic. Reject unsupported functions, invalid arguments, alternate realm and native sends.
- `world.html`: diagnostic view linked from Network diagnostics. No fake balances, no local save fallback; unclaimed and read failures are distinct. RPC reads may span blocks; the displayed height is the initial observed height, not a consistent snapshot proof. Reconciliation detects inconsistent profile balances. Asset list is global paginated, not complete per-owner ownership.
- Unit tests use deterministic inputs to validate parsing, scope, pagination and payloads; these are not public transaction evidence. The CI workflow supports a manual dispatch if the integration's push does not create a run.

```mermaid
flowchart LR
  A[Network diagnostics] --> B[World state view]
  B --> C[Fixed World read adapter]
  C --> D[Onyx RPC]
  D --> E[Existing World realm]
  F[Unsigned World calls] -. release gate .-> G[Adena signing and 3D]
  H[Local and Valley progress] --- I[Unchanged]
```

Release order: green exact-commit CI, independent public receipt and source proof, signed public two-account tests, then explicit World entry in the 3D scene. Public Village portal, 3D market, real needs interactions and writes are not implemented by this diagnostic. Do not activate unsupported GDD functions or change the live package. No token, bridge, migration, or new product version.

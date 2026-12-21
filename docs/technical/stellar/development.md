# Developer guide

This guide is for developers extending the Stellar implementation, not for deploying the existing core again. The current game has an independent Gno backend; do not change shared assets or network routing in ways that silently alter the Gno release.

## Set up the contract workspace

Use a Linux/WSL environment with the reviewed Stellar CLI 30.0.1, Rust toolchain supporting wasm32v1-none, Node 24 and Python 3. From the repository root:

```sh
rustup target add wasm32v1-none
bash contracts/stellar/tools/prepare_protocol30.sh
cargo generate-lockfile --manifest-path contracts/stellar/Cargo.toml
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
node contracts/stellar/tools/command_routes.test.mjs
```

The preparation script obtains the exact pinned OZ 0.8 source and applies the local SDK dependency port. Do not substitute a random version or mix SDK 26 artifacts. Cargo generates a lockfile for the build; record the reviewed artifact hashes. The long population benchmark is ignored by default; it is not required for ordinary development.

## Repository map

| Path | Change here when |
|---|---|
| contracts/stellar/world/src | Gameplay state, authorization, NFT and Coin accounting |
| contracts/stellar/rules/src | Catalogs and deterministic production plans |
| contracts/stellar/commerce/src | Order/barter lifecycle |
| contracts/stellar/ranking/src | Derived leaderboard storage |
| contracts/stellar/settlement/src | Token custody and conversion (disabled in current release) |
| contracts/stellar/grow/src | Separate TGROW token distribution |
| packages/wallet/stellar | Numeric routes, codec, network configuration, wallet transport |
| labs/stellar-session-policy | Separate smart-account authorization proof |
| tools/tests/wallet | Integration and browser fixtures |
| tools/release/stellar | Reviewed deployment/readback/signed smoke scripts |

## Example: extend a World action safely

Suppose you need an additional Farmer operation. First define its input, ownership/role requirements, output, costs and state transition. Reuse the existing domain helpers; do not expose a public Player setter. Keep the numeric opcode of every published route unchanged.

1. Choose an unused opcode/group combination with an exact typed argument layout. Add its dispatcher branch and domain handler. Reject invalid argument count/types before any domain write.
2. Authenticate the owner, check the role and actual title/tool ownership, use checked arithmetic and ledger time, and validate capacity before crediting goods. Save once through the validated domain path.
3. Add the matching logical route with opcode, arity (including actor), types and result tag in commands.mjs. Extend the codec only if a new wire type is necessary. Update the read allowlist only for intentional reads.
4. Add native tests through the real numeric execute boundary. Test success and failure with unchanged state, not just returned error codes.
5. Update the frontend adapter and visible panel to read confirmed state after receipt. Do not create inventory optimistically.
6. Update [API reference](api-reference.md), [production](production.md), [state](storage.md) and [events](events.md) as applicable. If route count changes, update the intentional count checks in both native and JS tests; do not weaken uniqueness or negative-auth checks.

### Example regression: reject unsigned actor

The following is an existing test pattern from world/src/test.rs, simplified without changing the relevant interface. Insert a new test inside that module to access register_world and the generated WorldClient. No live keys or RPC are needed.

```rust
#[test]
fn unsigned_character_cannot_be_created() {
    use soroban_sdk::{IntoVal, testutils::Address as _};

    let env = Env::default();
    let world = register_world(
        &env, StakeConfig::Disabled, ReviewConfig::Disabled
    );
    let client = WorldClient::new(&env, &world);
    let owner = Address::generate(&env);
    let mut args = Vec::<Val>::new(&env);
    args.push_back(String::from_str(&env, "UnsignedTest").into_val(&env));
    args.push_back(Gender::Male.into_val(&env));

    env.set_auths(&[]);
    assert!(client.try_execute(&owner, &1025, &args).is_err());
    assert_eq!(client.player(&owner), None);
    assert_eq!(client.stat(&1), 0);
}
```

The existing writes_require_wallet_authorization test verifies this same property. The snippet is a teaching example and was not added as another test or newly compiled in this documentation change. For positive fixtures, create a player with mock_all_auths, then turn mocking off before negative authorization cases. A mock signature is not proof of real wallet interoperability.

To run the existing focused regression:

```sh
cargo test --locked --manifest-path contracts/stellar/Cargo.toml \
  -p growhaven-stellar writes_require_wallet_authorization
cargo test --locked --manifest-path contracts/stellar/Cargo.toml \
  -p growhaven-stellar numeric_command_rejects_invalid_opcode_arity_and_types_without_effects
node contracts/stellar/tools/command_routes.test.mjs
```

## Build and check WASM

From the root, after the setup above:

```sh
cd contracts/stellar
stellar contract build --locked --optimize
python3 tools/testnet_limits.py --report testnet-limits.json --strict
python3 tools/preflight.py target/wasm32v1-none/release/*.wasm \
  --report build-report.json --network-report testnet-limits.json --strict
stellar contract inspect --wasm target/wasm32v1-none/release/growhaven_stellar.wasm \
  --output xdr-base64-array
```

Compare the compiled spec and artifact hash with the intended release. World currently uses 127137 bytes out of a 131072-byte screen; new features must fit without disabling authorization or changing the ABI silently. Preflight validates file size and network limits, not every possible execution or maximal storage state. Review changes in storage, event and constructor schemas explicitly.

## Test the client

Use [getting started](getting-started.md) for npm install/build, [frontend integration](frontend.md) for UI routing and [wallet](wallet.md) for transport. The following targeted transport tests use the installed pinned Stellar package instead of downloading an independent version. From the repository root, after npm ci --prefix packages/wallet/stellar:

```sh
export STELLAR_SDK_DIR="$PWD/packages/wallet/stellar"
node tools/tests/wallet/stellar-transport.test.mjs
node tools/tests/wallet/stellar-session-signer.test.mjs
node tools/tests/wallet/stellar-session-grant-reader.test.mjs
node tools/tests/wallet/stellar-session-owner.test.mjs
node tools/tests/wallet/stellar-session-panel.test.mjs
node tools/tests/wallet/stellar-session-recovery.test.mjs
```

For Kit parity, the [transport workflow](../../../.github/workflows/stellar-wallet-transport.yml) installs SDK 17.5.0 and Kit 0.11.1 into an isolated temporary directory and sets STELLAR_TEST_KIT=1. These commands follow the existing workflow; they were not newly run as part of this documentation update. Run the route/codec and browser fixtures in the relevant workflows. Browser fixtures simulate wallet/RPC behavior; an actual wallet requires separate acceptance. Do not enable a disabled route merely to make a test succeed.

Before any signed Testnet run, pin the contract IDs and verify code hashes, confirm the network and fee ceiling, use disposable test identities, and preserve transaction hashes. For source-only changes, prefer native and fixture tests. No need to fund or redeploy a verified core for documentation or read-only checks.

## Evidence-based release checklist

A new developer should be able to connect each documented behavior to the actual implementation, regression and release proof. Use a native test name for internal state invariants, an artifact hash/spec for ABI/build, and a confirmed receipt for live behavior. Explicitly mark fixture-only, source-defined, disabled and live-tested paths.

- [Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) — exact reviewed core/session build and native tests.
- [Transport regression](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429) — typed routes and wallet fixtures.
- [Signed gameplay](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) — 26 receipts and 83 assertions.
- [Session/Relayer](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) — isolated recovery and revocation.
- [TGROW readback](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) — separate disposable token constructor and supply.
- [Current release](current-status.md) — deployed addresses and limitations.

These links describe existing verified runs, not tests newly executed by this guide. For a new change, publish its own test result and source revision; do not attribute old evidence to new code.

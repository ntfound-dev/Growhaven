# Growhaven realm — P1

Target: Onyx testnet, chain ID `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`. Pinned toolchain: `v1.8.0-rc.1` (see [network upgrade ledger](https://github.com/gnolang/gno/blob/master/misc/deployments/onyx.gno.land/UPGRADES.md)). Recheck the network before deployment.

The realm implements a separate six-plot wheat economy. Public writes use the current realm capability, immediate caller and network time; internal operations accept an explicit time for deterministic VM testing. Coin is an internal non-redeemable counter. The 1 billion per-account balance cap is a technical safety bound, not token supply or a final balancing rule.

## Local verification

Run `gno test -v .` in this directory with the pinned toolchain. CI runs the same tests. This is VM testing, not a live network transaction.

## Testnet deployment gate

The module path in gnomod.toml is provisional. A funded testnet signer must deploy under an authorized namespace (an address namespace is supported). The module path must match the deployment path. See [official deployment guide](https://docs.gno.land/builders/getting-started/). Never commit a mnemonic or private key to the repository or frontend. A dedicated faucet-only wallet may be supplied through a restricted GitHub Actions environment secret for the manual deployment workflow.

1. Verify chain ID and signer testnet funds.
2. Compile and test under the intended namespace.
3. Submit addpkg with the wallet, confirm committed execution, and record realm URL, hash and height.
4. Test Claim, Plant, Water, Harvest, BuySeed, SellWheat and query the two account states.
5. Wire the UI only after authoritative reads and committed receipts work.

Read methods: Balance, PlotReady, PlotWatered, FarmCount and Snapshot. Snapshot returns unclaimed or v1|coins,seeds,wheat|ready,watered (six plot entries); ready is Unix seconds. It does not expose mutable pointers.

No deployment, signer or wallet connection is verified merely by passing CI. The existing 3D local save is independent.

## Prepare the address namespace without changing main

On a machine with Node.js and the Gno tools, run from repository root:

```sh
node script/prepare-gno.mjs <your-public-g1-address> growhaven
```

The script copies the realm into a temporary folder, adjusts only the copied module path, and prints the deployment command with explicit gas placeholders. Choose testnet fee and gas limits after checking current official docs and wallet funds. No signing, secret import, transfer, or network deployment happens automatically. Faucet: https://faucet.gno.land/ (select Onyx). Return the public realm path and transaction hash after deployment for verification; never share your private key or seed phrase.

### Browser readiness check

Open https://growhaven-pi.vercel.app/gno3d/network.html in a desktop browser with Adena. Check the network and connect your wallet. It will display the public address and proposed realm namespace. On mobile without a supported injected wallet, use a compatible desktop wallet or the gnokey CLI. This read-only page does not deploy or submit transactions.

### Signed local transaction test

With the pinned gno, gnokey and gnodev installed, run `bash script/gno-local-smoke.sh` from the repository root on Linux. It starts a disposable loopback-only node with fresh throwaway keys, verifies actual local transactions and destroys its temporary files. Do not reuse these keys or point this script at Onyx. A successful local run is not a public testnet deployment.

## Manual GitHub Actions deployment

Environment name: `GNO_MNEMONIC` (existing repository configuration). Restrict the environment to `main`, optionally require owner review, and store `GNO_MNEMONIC`, `GNO_KEY_PASSWORD`, `GNO_DEPLOYER_ADDRESS`, `GNO_CHAIN_ID`, and `GNO_RPC_URL` as environment secrets. The password encrypts the disposable CI keybase; it is not your wallet app password. Use a faucet-only development wallet. Never store a mainnet-funded wallet in CI.

Open [Deploy Growhaven to Onyx](https://github.com/ntfound-dev/Growhaven/actions/workflows/deploy-gno.yml), select `main` and `verify` to check an existing deployment without signing. For a new package only, select `simulate`; after successful simulation explicitly select `deploy`. The pinned CLI checks the chain ID, derived wallet address, and package query, and caps the fee at 1 test GNOT and deposit at 5 test GNOT; it never transfers native funds to the realm. Simulation does not broadcast. A deployment is not considered verified until a committed receipt and successful realm read exist. The ephemeral keybase and raw outputs are removed. The public game remains local until the reviewed deployed realm is configured.

### Onyx activation and recovery

An addpkg receipt does not mean the package is executable. `vm/qpkgmeta_json` distinguishes `absent`, `inert`, and `live`. The workflow refuses redeployment of inert or live packages. Use `verify` after an existing receipt; it does not import a wallet or broadcast any transaction. If activation remains pending, check https://gpas.onyx.testnets.gno.land/ using the exact package path. Run 46698885022 recorded an addpkg receipt at height 1553154; its immediate realm read failed. Do not resend that transaction just because the old workflow is red.

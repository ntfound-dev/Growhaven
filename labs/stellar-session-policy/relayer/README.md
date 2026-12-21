# Private OpenZeppelin Relayer Testnet proof

Use OpenZeppelin Relayer v1.10.0, Redis and a disposable, funded Testnet-only signing account. The example config is a starting point for the official upstream service; it is not a deployed service or a reviewed production configuration. Keep the API port bound to 127.0.0.1, do not publish Redis, and keep the encrypted keystore, API token and passphrase outside the repository. Configure the service using the [upstream quickstart](https://docs.openzeppelin.com/relayer/1.10.x/quickstart) and [Stellar configuration](https://docs.openzeppelin.com/relayer/1.10.x/stellar). Use a distinct identity from any owner or mainnet wallet. Never expose the sign-only endpoint to browsers. The API credential is privileged even if application-level operation checks are narrow.

## Live proof (operator only)

Prepare the exact reviewed core manifest and three WASMs as in the [Session World workflow](../../../.github/workflows/stellar-session-world-testnet.yml), CLI 30.0.1, Python SDK 17.0.2, Node 24 with Stellar SDK 17.5.0 and Smart Account Kit 0.11.1. Use a fresh isolated checkout and a fresh results directory; never remove an uncertain previous report to retry.

Supply environment variables privately: GH_OZ_RELAYER_PORT (loopback port), GH_OZ_RELAYER_ID (growhaven-testnet), GH_OZ_RELAYER_API_KEY (secret), GH_OZ_RELAYER_SPONSOR (public G address), and STELLAR_SDK_DIR (directory with installed pinned JS dependencies). Do not paste secrets into the terminal command or commit them.

From repository root:

```sh
python3 -u labs/stellar-session-policy/deploy_lab_testnet.py --world-proof --browser-proof --relayer-proof
```

The command verifies the Relayer's Testnet identity and availability and the sponsor account on the pinned RPC before deploying. It creates a new disposable owner and account, runs the existing owner and recovery proof, reserves the maximum fee durably, requests only a signature from Relayer, verifies the exact envelope and submits through Testnet RPC. There is no fallback to the internal signer. A failed or uncertain request remains reserved; reconcile receipts, do not repeat it. A successful report explicitly sets `oz_relayer_verified: true` only after on-chain recovery and revocation checks. No mainnet, public sponsor, or physical Varial test is implied.

No real Relayer service is yet configured for the project. The CI fixture is not a live service proof. Relayer and Redis require an operator-run private service; Vercel static hosting alone does not provide this.

## CI-only service proof

[Stellar Protocol 30 OpenZeppelin Relayer Proof](../../../.github/workflows/stellar-relayer-testnet.yml) uses an official version-tagged container, resolves its image digest before running it, launches Redis on an isolated Docker bridge, and binds the API only to runner loopback. The pinned upstream oz-keystore helper generates a disposable encrypted key with fresh masked credentials. Friendbot funds only that generated Testnet sponsor. No public port or persistent service is created. The job reuses already verified session WASMs and core manifest (no core rebuild or redeploy), checks actual Relayer-signed recovery, revocation and Smart Account Kit use, uploads only the public proof report, and removes containers and temporary credentials. The image availability and full live service run still require CI confirmation; no fallback to an unreviewed image or internal signer.

Verified: [CI proof #3](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) completed actual remote signing, sponsored recovery, replay rejection and session revocation. The isolated service and keys were removed after the run. Do not reuse the disposable sponsor or treat this as production hosting.

# Release tools

| Folder | Purpose |
| --- | --- |
| prepare/ | Stage exact contract source and create unsigned release bundles |
| verify/ | Verify source hashes, approvals, receipts, network state and preflight conditions |
| simulation/ | Simulate releases without broadcasting |
| deploy/ | Explicitly authorized Onyx deployment, initialization and resubmission |

Run from the repository root. Release tools do not replace the [test suites](../tests/README.md). Deployment requires the existing approval and exact-commit gates. Historical release manifests remain in contracts/gno/release; do not rewrite them to match a new source tree. See [deployment documentation](../../docs/technical/gno/deployment.md).

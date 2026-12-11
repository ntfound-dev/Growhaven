# Tools

Development utilities, release operations and all standalone test suites are grouped here. Application, server, API and contract source stay in their own root directories.

| Directory | Purpose |
| --- | --- |
| [script](script/README.md) | Local development, build, asset and network utilities |
| [release](release/README.md) | Contract preparation, simulation, verification and approved deployment |
| [tests](tests/README.md) | Frontend, backend, API, contract harnesses, benchmarks and test fixtures |

Run npm commands from the repository root. Native Gno package tests stay alongside the contracts because the runner discovers them there. The million-entry benchmark is manual. GitHub Actions definitions remain in .github/workflows.

# Workflows

GitHub Actions discovers workflow YAML files in this directory, so they remain flat.

| Workflow | Scope |
| --- | --- |
| Documentation | Gno source API signatures, coverage, links and unsigned declaration inventories; no runtime tests |
| Frontend | Source checks, lint, JavaScript client tests and build |
| Backend | Server tests and Redis integration |
| API | HTTP handler tests and functional loopback integration |
| Browser / Browser V0.1.3 | Chromium acceptance for historical regression and public routes |
| Contracts / Contracts extended | Manual Gno contract tests and release gates |
| Contracts V0.1.3, Onboarding V0.1.4 | Manual version-specific contract candidates |
| Economy and onboarding | Current V0.1.5.5 signed local candidate and unsigned Onyx preflight; automatic on relevant SC changes |
| Benchmarks Multiplayer | Manual only: selected synthetic player count |
| Benchmarks V0.1.3 | Manual index scaling |
| Deploy, Simulate, Verify, Initialize, Resubmit | Version-specific release operations |

The first four areas are separate from contract runtime regression. Existing workflow filenames and authorization checks are retained so deployment references remain valid. See [tests](../../tools/tests/README.md) and [release tools](../../tools/release/README.md).

## Separate contract and client work

Pure contract source, contract tests and release-assembly changes do not trigger Frontend or Browser. Their push filters cover client code, shared client fixtures, relevant scripts and application configuration. Workflow-only changes to these two client jobs can be checked through pull requests or manual dispatch. The current economy workflow follows its actual Gno source, builders, dependency staging, signed test and RPC preflight inputs. Superseded push runs are cancelled. Manual historical workflows and deployment authorization remain unchanged.

Before integrating a new contract route into the client, run the relevant frontend and browser acceptance tests on that integration commit. A passing SC-only run is not client compatibility evidence.

# Workflows

GitHub Actions discovers workflow YAML files in this directory, so they remain flat.

| Workflow | Scope |
| --- | --- |
| Frontend | Source checks, lint, JavaScript client tests and build |
| Backend | Server tests and Redis integration |
| API | HTTP handler tests and functional loopback integration |
| Browser / Browser V0.1.3 | Chromium acceptance for historical regression and public routes |
| Contracts / Contracts extended | Manual Gno contract tests and release gates |
| Contracts V0.1.3, Onboarding V0.1.4 / V0.1.5 | Version-specific contract candidates |
| Benchmarks Multiplayer | Manual only: selected synthetic player count |
| Benchmarks V0.1.3 | Manual index scaling |
| Deploy, Simulate, Verify, Initialize, Resubmit | Version-specific release operations |

The first four areas are separate from contract runtime regression. Existing workflow filenames and authorization checks are retained so deployment references remain valid. See [tests](../../tools/tests/README.md) and [release tools](../../tools/release/README.md).

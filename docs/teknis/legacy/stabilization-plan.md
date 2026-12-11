# World Full stabilization

| Priority | Work | Owner | Acceptance evidence |
|---|---|---|---|
| P0 | World-space crop animation, collision, receipt recovery and session consent | Game and wallet engineering | Route, particle, blocked path and pending tests, World browser fixtures, separate disposable-wallet receipts |
| P1 | Launcher, shared bag, journal, contextual actions and responsive controls | UI and QA | Seven viewport comparisons, keyboard, touch, reduced motion and Android verification |
| P2 | Extract tested gameplay projections and isolate view bindings | Game engineering | Existing callers and mode isolation pass before each extraction |
| P3 | Compare design with canonical contracts, live realm, UI and acceptance evidence | Product and chain engineering | Track unsupported functionality and decisions requiring founder approval |

Use the existing main branch. Checkpoint each batch with tests and evidence. Release the frontend only after exact-commit CI succeeds. Public transactions require separate approval.

## Next checkpoints

After validating the UI batch, isolate the static build output, verify runtime modules and SDK, and smoke-test Village, deep links and the presence API. Validate clean dependency installation against the production bundle. Keep new contract development in contracts/world and verify historical source locks before moving files. Track Farmer, Rancher, Chef, Craftsman, character needs, trade, Village and NFT ownership separately against canonical functions, live read capabilities, UI and test evidence. Two-wallet settlement and physical-device acceptance need separate evidence.

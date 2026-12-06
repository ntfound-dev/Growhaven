# World Full stabilization

| Priority | Work | Owner | Acceptance evidence |
|---|---|---|---|
| P0 | World-space crop animation, collision, receipt recovery and session consent | Game and wallet engineering | Route, particle, blocked path and pending tests, World browser fixtures, separate disposable-wallet receipts |
| P1 | Launcher, shared bag, journal, contextual actions and responsive controls | UI and QA | Seven viewport comparisons, keyboard, touch, reduced motion and Android verification |
| P2 | Extract tested gameplay projections and isolate view bindings | Game engineering | Existing callers and mode isolation pass before each extraction |
| P3 | Compare design with canonical contracts, live realm, UI and acceptance evidence | Product and chain engineering | Track unsupported functionality and decisions requiring founder approval |

Use the existing main branch. Checkpoint each batch with tests and evidence. Release the frontend only after exact-commit CI succeeds. Public transactions require separate approval.

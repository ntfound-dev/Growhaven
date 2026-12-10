# Browser acceptance recovery — V0.1.3

Run 48456041906 (second attempt): seven of nine jobs succeeded, estate-visual and onyx desktop cancelled at seven/eight minute ceilings. Estate emitted movement checkpoints for desktop Chef and Craftsman and uploaded 60 evidence files; Onyx desktop uploaded 15 evidence files. No failed assertion was recorded, so this is an observed runtime limit, not a proven application regression. Initial curl refusal was followed by successful browser execution.

Recovery changes:
- Preserve every estate assertion and original default all-mode, but run locked wallet, connected wallet, desktop estate, and mobile estate in four independent parallel shards with distinct artifact names. Same viewport, original graphics and input assertions.
- For desktop Onyx functional fixture only, use existing low graphics preset (as crop gameplay already does), keeping visual desktop tests unchanged. Log each screenshot checkpoint. This is not a graphics performance benchmark or evidence of high-quality rendering.
- Fail explicitly if local server never becomes ready. No longer print expected startup connection refusals.
- Push marker [browser:recovery] selects only Onyx desktop and estate shards, skips SDK and other six previously passing browser jobs. Normal pushes keep all coverage. No production code, SC, assertion or gas benchmark changes. Prior full browser workflow evidence remains necessary alongside successful targeted recovery; a green targeted run alone is not full browser acceptance or release authorization.

No deployment. Results pending.


## Verified 10 December 2026

Run [48460438302](https://github.com/ntfound-dev/Growhaven/actions/runs/48460438302) SUCCESS at 41950983227fd1ef8fb73e89a354730e0f250ffb. All five targeted checks passed: Onyx desktop and estate locked, connected, desktop, mobile. Prior run [48456041906](https://github.com/ntfound-dev/Growhaven/actions/runs/48456041906) supplies seven successful checks despite overall cancellation. Combined coverage: 12 successful checks (original estate job split into four). Frontend CI [48460438266](https://github.com/ntfound-dev/Growhaven/actions/runs/48460438266) SUCCESS. No new smart contract changes. Release simulation gate now explicitly checks these two exact run IDs and source SHAs, required successful jobs and unchanged production frontend/source; any other browser run must provide full coverage. This is browser fixture evidence, not live V0.1.3 integration. Manual migration decision and simulation-only authorization still required. No deployment.

# Release-specific exported function reference

The [curated API guide](contract-api.md) explains behavior, units and failure conditions. This reference adds a reproducible way to enumerate every exported package-level function declaration from an assembled release. An export is not necessarily a public callable operation, an allowed mutation or a supported client ABI. Never infer access permissions from capitalization or a realm parameter.

## Release selection

| Scope | Source preparation | Availability |
| --- | --- | --- |
| V013 World and Market | V013 builder at the pinned release source | Configured public route; rebuild must be compared with actual published bytes |
| V016 Unified World | Unified economy builder | Candidate; last observed inert |
| Original GROW | Canonical grow source or verified historical package | Original token dependency; source-only scan is not a published-source proof |
| Nine-pool GROW | Tokenomics builder | Independent candidate; not an approved replacement |

V013 World and Market are separate namespaces. V016 merges settlement and converts former cross-realm callbacks into private functions. The original and candidate GROW identities are distinct. Disabled exports such as legacy conversion and candidate checkout may remain in a signature inventory.

## Generate complete declaration inventories locally

Requirements: clean Git checkout, Python 3, Go 1.23 or newer for the documentation scanner, and existing release sources. This scanner uses the Go standard library only; it does not resolve dependencies, type-check Gno, query RPC, sign or deploy. Use the existing Gno toolchain for native compilation and VM execution. The Go parser must accept the staged Gno syntax; parsing errors stop the report rather than silently omit declarations.

From the repository root:

```sh
git status --short
work="$(mktemp -d)"
scanner=tools/script/contracts/api-reference.go

python3 tools/release/prepare/prepare-v013-release.py "$work/v013"
go run "$scanner" "$work/v013" "$work/v013/manifest.json" > "$work/v013-api.md"

python3 tools/release/prepare/prepare-unified-economy-release.py "$work/v016"
go run "$scanner" "$work/v016" "$work/v016/manifest.json" > "$work/v016-api.md"

python3 tools/release/prepare/prepare-tokenomics-release.py "$work/token"
go run "$scanner" "$work/token" "$work/token-manifest.json" > "$work/token-api.md"

go run "$scanner" contracts/gno/grow source-only > "$work/original-grow-source-api.md"
```

All generated files are in the disposable directory. The three builders require new output directories outside the checkout. Do not use the token builder's --test option for inventory generation; test files are not release exports. Check every exit status before using an output. The original source-only mode deliberately has no manifest proof. The V013 report generated from current main is a rebuild, **not** a declaration inventory of the immutable published V013 until exact source equivalence is verified. For published ABI review, obtain the exact historical source/manifest through the approved verification process and use the scanner on those files.

## Output and verification rules

The scanner checks SHA-256 for every manifest-listed production source and gnomod.toml, rejects extra production Gno files, missing manifest files, duplicate functions, mixed package names and package-name mismatch. It parses top-level declarations with Go AST rather than searching text for the word func. It excludes private functions, receiver methods and _test.gno. Comments, literals and nested anonymous functions cannot become false exports. It emits deterministic alphabetical function signatures with the assembled filename and line.

The context column reports whether the first parameter has type realm; it deliberately does not say read or write, or claim any authorization. The manifest checksum check establishes local consistency with the supplied manifest only, not authenticity of the manifest, chain state or source commit. Use clean checkouts, record the manifest and generated source with the report, and verify actual published bytes separately. An empty or incomplete report is not success.

## Interpretation and maintenance

For each supported client operation, keep the human-readable contract in [contract-api.md](contract-api.md): signature, argument types/units, actor, prerequisite, state transition, response schema, rejection and relevant [invariant ID](invariants.md). The generated list is an inventory for detecting omissions, not a substitute for semantics. Compare reports by realm and function name, classify additions/removals/signature changes and review behavior changes even where signatures are unchanged.

| Category | Example | Review |
| --- | --- | --- |
| Player read | CharacterProfile | Validate response version and absent/error distinctions |
| Player mutation | StartProfession | Verify release, actor, starter and role preconditions |
| Financial mutation | BuyCommodity | Exact quote, allowance, confirmed settlement |
| Restricted control | Initialize, SetLaunch | Authority and one-time conditions; do not expose ordinary player controls |
| Disabled export | ConvertCoinV01 in V016 | Presence in source does not authorize execution |
| Internal helper | Private settlement callbacks | Excluded from the public declaration list |

## Validation status

The documentation scanner was exercised locally against a synthetic package with exported read and realm-context functions, comments/raw strings containing fake declarations, a private function, receiver method and a test file. Both manifest layouts (single package and multiple-package release container) and source-only mode produced the expected inventory. A changed source hash was rejected without emitting a partial report. No full repository checkout was available in that environment; full V013, V016 and GROW generated snapshots have not yet been produced or verified. The existing Gno release and signed tests were not rerun. The historical result above predates the documentation workflow. Current checks are described below.

## Automated documentation checks

Run `make check-docs` from the repository root (Python 3.12 and Go 1.23; no npm or Gno VM dependency). The Documentation workflow runs on relevant Gno source, documentation, scanner, release-builder and test changes. It excludes legacy and native test source triggers. It runs only the documentation validator's synthetic unit tests and source parsing; it also stages unsigned current release inventories. No chain requests, signed transactions, deployment, native contract suites or million-player benchmarks are performed.

The validator checks each curated per-function page against the Go AST declaration from its linked source file, including names, parameter types, return types, duplicate references and required semantic sections. The API index count must match unique source/function pairs; modules declared complete must have no missing exports. Source-only scanning excludes legacy and test files. Local paths and Markdown heading anchors in the API, tutorial and integration pages are checked. External URLs are not fetched. Markdown links outside this maintained scope are not certified by this check.

The reviewed source reference floor is 580. Full coverage of all nonlegacy, non-test source exports is required by default; the JSON report lists uncovered exports and any missing reference fails validation. The count can increase when new functions are added. With `--base COMMIT`, new undocumented exports and removal of still-existing documented exports are failures; changes to a documented source file require a related API page update. This is a review guard, not proof that prose matches every branch or that signatures are callable in a release. Use `python3 tools/script/docs/validate.py --base COMMIT --report /tmp/gno-docs-coverage.json` for explicit comparison. The assembled inventory artifacts are distinct from curated source coverage, and include manifest checks. They are not live ABI verification. A successful run must be checked at the exact commit before claiming validation.

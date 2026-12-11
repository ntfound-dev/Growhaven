#!/usr/bin/env bash
# Fail closed before wallet access.
set -euo pipefail
[[ "${GITHUB_REPOSITORY:-}" == ntfound-dev/Growhaven && "${GITHUB_REF:-}" == refs/heads/main && "${GITHUB_SHA:-}" =~ ^[0-9a-f]{40}$ ]] || { echo "Unexpected repository, ref or commit"; exit 1; }
[[ "$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)" == "$GITHUB_SHA" ]] || { echo "Deployment commit is not current main"; exit 1; }
gh api "repos/$GITHUB_REPOSITORY/actions/workflows/ci.yml/runs?head_sha=$GITHUB_SHA&branch=main&status=success" |
 node -e 'const fs=require("node:fs");const r=JSON.parse(fs.readFileSync(0,"utf8"));if(!Array.isArray(r.workflow_runs)||!r.workflow_runs.some(x=>x.head_sha===process.env.GITHUB_SHA&&x.head_branch==="main"&&x.status==="completed"&&x.conclusion==="success"&&x.event==="push")){console.error("CI has not passed for this exact main commit");process.exit(1)}console.log("Exact main commit CI passed")'

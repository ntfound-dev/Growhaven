#!/usr/bin/env bash
# Pure fail-closed metadata policy; signer, manifest and CI checks are separate.
set -euo pipefail
[[ "$#" == 3 ]] || exit 1
case "$1:$2:$3" in
  valley:simulate:absent|valley:deploy:absent|economy:simulate:absent|economy:deploy:absent|world:simulate:absent|world:deploy:absent|world_full:simulate:absent|world_full:deploy:absent|grow:simulate:absent|grow:simulate:inert|grow:resubmit:inert) exit 0 ;;
  *) echo "Package state/mode is not authorized." >&2; exit 1 ;;
esac

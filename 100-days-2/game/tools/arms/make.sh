#!/bin/sh
# Make everything in assets/arms/ again. Needs Blender in downloads/ (see tools/nature/build.sh in game 1). --fast: small pictures, for trying things
cd "$(dirname "$0")/../../../.." || exit 1
to="${TMPDIR:-/tmp}/days2-arm"; command -v cygpath >/dev/null && to="$(cygpath -m "$to")"
downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P 100-days-2/game/tools/arms/arm.py -- "$to" "$@" 2>&1 | grep -E "MODEL|WROTE|Error|line" && node 100-days-2/game/tools/arms/pack.mjs "$to"

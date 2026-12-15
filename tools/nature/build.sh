#!/bin/sh
# Make everything in assets/nature/game/ again (see textures.mjs and models.py).
cd "$(dirname "$0")/../.." && node tools/nature/textures.mjs && downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/models.py 2>&1 | grep -E "MODEL|WROTE|Error" && node tools/nature/textures.mjs --far

#!/bin/sh
# Make everything in assets/nature/game/ again (see textures.mjs, textures2.mjs, textures3.mjs and models.py to models5.py, hand.py).
cd "$(dirname "$0")/../.." || exit 1
blender() { downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P "$1" 2>&1 | grep -E "MODEL|WROTE|Error"; }
node tools/nature/textures.mjs && blender tools/nature/models.py && node tools/nature/textures.mjs --far &&
node tools/nature/textures2.mjs && blender tools/nature/models2.py && node tools/nature/textures2.mjs --far &&
blender tools/nature/models3.py &&
node tools/nature/textures3.mjs && blender tools/nature/models4.py &&
blender tools/nature/hand.py && blender tools/nature/models5.py

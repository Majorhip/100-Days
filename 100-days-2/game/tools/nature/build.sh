#!/bin/sh
# Make the tropical trees again: leaves.webp, bark3.webp, trees.glb and far.webp in assets/nature/game/. About a minute.
# (The other files there are copies of game 1's, made by game 1's tools/nature/.) Blender is in game 1's downloads/, not in Git.
cd "$(dirname "$0")/../.." || exit 1
node tools/nature/textures.mjs &&
../../downloads/blender/blender-4.5.17-windows-x64/blender.exe -b --factory-startup -P tools/nature/trees.py 2>&1 | grep -E "MODEL|WROTE|Error|line " &&
node tools/nature/textures.mjs --far

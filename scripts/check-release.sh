#!/usr/bin/env bash
# Assemble the EXACT candidate Pages artifact and fail closed on injury regressions.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
destination="${1:-$tmp/site}"
test "$(find payload -maxdepth 1 -type f -name 'v85.zip.part*' | wc -l | tr -d ' ')" -eq 27
cat payload/v85.zip.part* > "$tmp/JAYO_V85_Tester_Demo.zip"
echo "6c62afbbf5a1c5a8ec007b358f582cc82f6f18132545c3eba8d387fc6875abff  $tmp/JAYO_V85_Tester_Demo.zip" | shasum -a 256 --check
mkdir -p "$destination"
unzip -q -o "$tmp/JAYO_V85_Tester_Demo.zip" -d "$destination"
shasum -a 256 --check overlay/SHA256SUMS
cp overlay/index.html overlay/run-preview.html overlay/*.css overlay/*.js "$destination/"
mkdir -p "$destination/assets/arenas"
cp overlay/assets/arenas/sunstone.glb "$destination/assets/arenas/sunstone.glb"
test -f "$destination/index.html"
test -f "$destination/app.js"
test -f "$destination/turn.js"
grep -q 'timing-ui.js?v=v87-timing-strip' "$destination/index.html"
grep -q 'mobile-compact.css?v=v86-combat-first' "$destination/index.html"
node tests/injury-regression.cjs "$destination"
node tests/anime-motion.cjs "$destination"
node tests/solo-run-preview.cjs "$destination"
node tests/floor-target.cjs "$destination"
node tests/anime-polish.cjs "$destination"
node tests/sport-choreography.cjs "$destination"
node tests/handedness.cjs "$destination"
touch "$destination/.nojekyll"

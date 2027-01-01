#!/usr/bin/env bash
# Assemble the EXACT candidate Pages artifact and fail closed on regressions.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
destination="${1:-$tmp/site}"
(cd web && shasum -a 256 --check --quiet ../SHA256SUMS)
mkdir -p "$destination"
cp -R web/. "$destination/"
# Test builds, each on its own path beside the main demo (scripts/import-preview.sh).
if [ -d previews ]; then cp -R previews/. "$destination/"; fi
for f in index.html app.js turn.js; do test -f "$destination/$f"; done
# GitHub refuses files over 100 MB.
test -z "$(find "$destination" -type f -size +95M)"
# Explicitly required; missing map tests must fail instead of disappearing from a glob.
node tests/master-map-fixes.cjs "$destination"
for t in tests/*.cjs; do
  case "$t" in tests/master-map-fixes.cjs|tests/latest-main-arenas.cjs|tests/latest-main-arena-mobile-camera.cjs|tests/latest-main-arena-preview-transition.cjs|tests/latest-main-arena-start.cjs|tests/latest-main-selection-mobile.cjs) continue;; esac
  node "$t" "$destination"
done
# The plain demo link opens the newest build. The earlier 16-fighter demo, tested above, stays at /classic.html.
test -f "$destination/latest-main/index.html"
test ! -e "$destination/classic.html"
mv "$destination/index.html" "$destination/classic.html"
cp scripts/root-index.html "$destination/index.html"
# Private admin files must never be published.
test -z "$(find "$destination" -name '__admin*')"
touch "$destination/.nojekyll"

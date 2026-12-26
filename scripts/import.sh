#!/usr/bin/env bash
# Copy a built demo into web/. Usage: scripts/import.sh <jayobattle checkout> [folder]
# The checkout must be clean: web/SOURCE records the exact commit.
set -euo pipefail
src="$(cd "$1" && pwd)"; folder="${2:-web-demo/choose-opponent/dist}"
cd "$(dirname "$0")/.."
test -z "$(git -C "$src" status --porcelain -- "$folder")"
rm -rf web; mkdir web
git -C "$src" archive "HEAD:$folder" | tar -x -C web
echo "$folder @ $(git -C "$src" rev-parse HEAD)" > SOURCE
(cd web && find . -type f | LC_ALL=C sort | xargs shasum -a 256) > SHA256SUMS

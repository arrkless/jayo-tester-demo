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
# The demo's own tests travel with it, pointed at the assembled site instead of ../dist.
for t in "$src/$(dirname "$folder")"/tests/*.cjs; do
  sed "s#path.join(__dirname,'../dist',#path.resolve(process.argv[2]||'site',#g; s#path.join(__dirname,'../dist')#path.resolve(process.argv[2]||'site')#; s#path.join(__dirname,'../dist/\([^']*\)')#path.resolve(process.argv[2]||'site','\1')#; s#require('\.\./dist/\([^']*\)')#require(require('node:path').resolve(process.argv[2]||'site','\1'))#g; s#\[path.join(__dirname,'\([a-z-]*\.cjs\)')\]#[path.join(__dirname,'\1'),process.argv[2]||'site']#g" "$t" > "tests/$(basename "$t")"
  if sed "s#__dirname,'[a-z-]*\.cjs')##g" "tests/$(basename "$t")" | grep -qE "__dirname|\.\./dist"; then echo "Point tests/$(basename "$t") at the site by hand" >&2; exit 1; fi
done

#!/usr/bin/env bash
# Copy a test build into previews/<name>, published at /<name>/ beside the main demo, which it does not change.
# Usage: scripts/import-preview.sh <jayobattle checkout> <name> <label> [folder]
# Pictures and models are read from the main demo's assets, so this stops if the test build has different ones.
set -euo pipefail
src="$(cd "$1" && pwd)"; name="$2"; label="$3"; folder="${4:-web-demo/choose-opponent/dist}"
cd "$(dirname "$0")/.."
test -n "$name"; test ! -e "web/$name"
test -z "$(git -C "$src" status --porcelain -- "$folder")"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
git -C "$src" archive "HEAD:$folder" | tar -x -C "$tmp"
diff -rq "$tmp/assets" web/assets
rm -rf "previews/$name"; mkdir -p "previews/$name"
find "$tmp" -maxdepth 1 -type f -exec cp {} "previews/$name/" \;
find "previews/$name" -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' \) -exec sed -i -E "s#(['\"(\`])assets/#\1../assets/#g" {} +
if grep -rnE "(^|[^/])assets/" "previews/$name"; then echo "Point these at ../assets/ by hand" >&2; exit 1; fi
# The label sits in the empty middle of the top bar, so nobody takes a test for the finished demo.
python3 - "previews/$name/index.html" "$label" <<'PY'
import sys,html,re
path,label=sys.argv[1],html.escape(sys.argv[2]);s=open(path,encoding='utf-8').read()
s,n=re.subn(r'<title>.*?</title>','<title>'+label+'</title>',s,count=1);assert n==1 and s.count('</body>')==1
badge='<p id="testLabel" style="position:fixed;z-index:2147483000;top:8px;left:50%;transform:translateX(-50%);margin:0;padding:3px 8px;border-radius:6px;background:#ff9a2e;color:#0b1118;font:800 11px/1.2 Inter,Arial,sans-serif;text-align:center;max-width:150px;pointer-events:none">'+label+'</p><style>@media(max-height:500px){#testLabel{top:auto!important;bottom:2px}}</style>'
open(path,'w',encoding='utf-8').write(s.replace('</body>',badge+'</body>'))
PY
echo "$folder @ $(git -C "$src" rev-parse HEAD)" > "previews/$name/SOURCE"

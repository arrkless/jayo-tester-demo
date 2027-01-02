# JAYO Battle Arena: tester demo

Client-only GitHub Pages site: https://arrkless.github.io/jayo-tester-demo/

- `web/` is the finished demo, copied unchanged from the private development repository. `SOURCE` names the exact commit and `SHA256SUMS` lists every file.
- To update it: `scripts/import.sh <development checkout>`, then `scripts/check-release.sh`, then push to `main`.
- Every push to `main` runs `scripts/check-release.sh` first. If a check fails, the site keeps its last working version.
- The plain demo link opens the newest build, `previews/latest-main/`, through `scripts/root-index.html`. The earlier 16-fighter demo in `web/` stays at `/classic.html`. To put it back on the plain link, remove that step at the end of `scripts/check-release.sh`.
- `previews/<name>/` is a test build published at `/<name>/`. It uses the main demo's `assets`, so it breaks if those change: remove it once it is merged or dropped. Add one with `scripts/import-preview.sh <development checkout> <name> <label>`.
- Branches named `backup-…` hold earlier published versions. V111, the last one before this demo, is on the branch `backup-v111-2026-12-26`. Push it to `main` to put it back.
- The `V1xx_*.md` files are notes from earlier versions. The V102 injury check still guards every publish.

- `/circles/` is the attack circles demo. It reads `previews/latest-main/assets`. Rebuild it with `web-demo/attack-circles/build.mjs` in the development repository.
- `/live/` is the LIVE 2v2 test (real time, semi-lock). It reads `previews/latest-main/assets`. Rebuild it with `web-demo/live-2v2/build.mjs` in the development repository.

## Master QA preview

[Play the consolidated 18-athlete candidate](https://arrkless.github.io/jayo-tester-demo/master/). This is a self-contained preview with its own assets imported from the development candidate commit, not a replacement for the stable root or distance demo. See `MASTER_QA.md` for remaining visual checks.

# Map fixes — required release regression gate

Do not remove, skip or weaken these checks when updating athletes, gameplay or arena assets. The tester hosting workflow runs the public copies before publishing; the master repository's Map fixes check runs the corresponding tests on main pushes and pull requests.

| Check | Master test | Tester deployment test |
| --- | --- | --- |
| Preview first-frame, asset and routing | `web-demo/choose-opponent/tests/choose-screen.cjs` | `tests/latest-main-arenas.cjs` |
| Camera clipping / cutaways / geometry | `web-demo/choose-opponent/tests/arena-mobile-camera.cjs` | `tests/latest-main-arena-mobile-camera.cjs` |
| Renderer preview/battle handoff / obsolete requests | `web-demo/choose-opponent/tests/arena-preview-transition.cjs` | `tests/latest-main-arena-preview-transition.cjs` |

Protected contract:
- All five arenas unlocked: Sunstone Ruins, Future City, Sky Coliseum, Jade Summit, Paradise Pier.
- Decode all five actual-model WebP card and hero pairs before opening the arena picker. Keep exactly one matching mounted hero, selected label and radio state; never swap a static image for a live WebGL preview on tap. Only a settled selection prewarms the battle GLB. The selected decoded hero must keep its subtle 11-second alternating compositor pan (1.8% horizontal travel each side, 1.05× overscan); all five thumbnail images also pan automatically before selection (10-second alternating, ±2.8% travel, 1.07× overscan; starts mid-pan and composites only while the picker is visible, clipped within stationary card media, no new files, decodes or WebGL contexts) and reduced-motion users get static hero and thumbnails. The unit tests assert the exact motion contract, safe overscan, stable mounted frames, and reduced-motion override. Mobile browser QA also verifies motion before the first arena tap in portrait and landscape.
- 150 ordered map transitions at six widths; all 30 map-start paths; delayed decode, cancellation, failure fallback, rapid taps, keyboard and back navigation. Cache-key and preview file integrity checks; GLB fingerprints prevent an arena being replaced without explicitly rebaking its preview. Total preview transfer budget 650,000 bytes.
- Run camera clearance at nine battle viewport sizes, including actual 376 × 509 portrait and 613 × 304 landscape canvas sizes; all five maps with swept fighter positions, distances and headings. Confirm protected floor/sky geometry, triangle preservation, fixed lens, no foreground obstruction or fighter sightline occlusion from eligible retained cutaway geometry, no full-arena cut, and mobile budgets of at most 200,000 triangles and 40 visible draw calls.
- Preserve the original renderer tests: one live battle arena, no stale frame on switching, safe GLB decode/upload, and valid geometry draws. The mandatory renderer regression additionally verifies 480 fixed-lens battle camera states (24 directions, two fighter positions, two actual mobile canvases in each of five arenas) and 80 dodge-camera shifts. It compares every submitted index range to the expected visible cutaway sections, preserves protected geometry and restores full preview/overview scenery and the previous battle cutouts on return. A nonzero mask with uncut draw submissions, or a disabled mask, fails the gate. This is a deterministic recording-WebGL regression, not a physical-device FPS or pixel-level claim.

For an intentional arena redesign, regenerate the corresponding real-GLB preview, update its manifest asset hash and byte count and the map-fixes GLB fingerprint, then run all three checks. Do not simply update the fingerprint against an unchanged preview. For an intentional preview-cache revision, change the manifest and both selector cache keys together and update the test contract deliberately.

## Manual browser smoke gate

Before approving a public release, open the deployed build, confirm the selector cache key and all five images are decoded; test all 25 ordered map pairs in 320 × 568, 390 × 844 and 844 × 390 viewports. Start each arena in portrait and landscape; move left/right around the ring, verify the live frame matches the arena, cutaway masks react, and WebGL reports no error or lost context. Inspect camera framing and keep a physical-phone performance check separate from browser emulation.

Verified December 29, 2026 on the published 24-athlete build: 75/75 live browser preview transitions; 10/10 battle configurations; 0 WebGL errors or lost contexts in sampled camera movements. This does not claim coverage of every possible visual state on physical phones.

## Permanent master release gate (December 29, 2026)

The live five-map contract is also an explicit, fail-closed master unit test rather than a wildcard-only test. Run `bash scripts/check-release.sh` (the same required gate that assembles the Pages artifact); the explicit map entry point is `node tests/master-map-fixes.cjs site`. The runner refuses missing test files, requires real coverage results for all five arenas (at least 319,680 camera states), and checks that the workflow still invokes the required unit and mobile tests. The mobile browser entry point is the same runner with `--browser` and the preview directory; it requires real pre-tap pan results for all five cards in portrait and landscape, plus a second portrait pass after the athlete carousel. No skipped or failed unit/mobile test may be treated as a successful release. The browser test also checks crop coverage, stationary labels, reduced motion, and absence of additional preview canvases. Keep this contract whenever assets, characters, gameplay, camera or previews are changed; intentionally redesigned tests must retain equivalent or stronger coverage.

## Protected main workflow

The `build` and `mobile-qa` jobs run with the same status check names on every pull request targeting `main`, as well as main pushes. Both must pass before merging and before publishing. Pull requests never deploy to Pages. Keep the branch protection requirement on these two checks; do not add path-based skip filters. The deploy job alone has Pages write and OIDC permissions.

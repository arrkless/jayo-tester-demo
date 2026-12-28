# JAYO Master Build — 2026-12-28
**Status: playable QA candidate, not a production-approved merge.** This is the single consolidated development candidate; the previous stable public build stays intact until visual approval.

## Integrated
- 18 Meshy 7.5-derived optimized battle models, 2048px runtime texture copies; Haaland and Van Dijk are ball-free. Raw 4K masters remain in their private art release. Rebuilt selection face tiles from the corresponding updated fighter art.
- 18-athlete Candidate S engine: 8-unit start, directional movement costs, specialist retreat and counterplay, four attacks plus Recover. Roster candidate is the playable 18; the broader catalog remains in source history, not selectable without its rig assets.
- Bolt and Richardson: original sprint-derived kinetic attacks, separate close/mid/far/ultimate names, track-specific returns and evasion, shared original generic introduction/victory until athlete-specific reference approvals arrive.
- Simple pressure joystick, real energy cost, persistent floor range circles, side-on neutral camera framing, compact mobile fight deck, locked Recover, horizontally scrollable four attack cards, removed on-field keyboard overlays. Keyboard input still works.
- Latest previously approved runtime movement clips: three-beat idle, forward running, backpedal, brake, sidestep and pivot. Approved GIF-only animation reviews are **not** claimed as integrated rig clips.

## Passing checks
- 3,092 Candidate S start, arena, energy, retreat and injury checks; 1,081 additional 7/8/9 rating energy/ability checks; existing simulation report and fresh holdout preserved.
- 8,097 tested legal swept movement paths and all 18 range/flight profiles; pressure joystick tests including one-energy Donnarumma retreat; attack deck tests; 18-athlete selector.
- 64 real damaging contact paths, 24 sustained arm/leg injury and post-attack checks, 144 rendered-animation adapter checks, 12 zero-damage paths, 6 match-local agility/volley mechanics profiles, 76 contact FX dispatches. The correctives check is retarget-aware: the new packed GLBs must report valid retarget metadata; incompatible legacy JCM deltas are not used.
- 14,625 finite pose/bind-matrix samples across all 18 final loaded rig libraries, and all 18 runtime content SHA-256 hashes.

## Remaining visual sign-off
The retarget FAQ replaces the old geometry but does not yet satisfy every legacy visual geometry test. The full release gate remains blocked by the one-leg balance stance, some racket-arm angular limits and intro/pedestal geometry calibration. They are not silently waived; the established stable demo stays on the previous verified build. Browser/device visual review and 3v3/every-rating statistical balance gates remain pending. The Candidate S fresh dynamic holdout spans 47.01–52.82%; VVD has two pairwise outliers against Ohtani and Curry, and Donnarumma far damage share is 49.6%.

Run the QA candidate gate with `node qa/master-build/tests/master-candidate.cjs web-demo/choose-opponent/dist` in development. The public tester's `tests/master-candidate.cjs` runs the same suite on the isolated /master/ preview. Keep the prior stable gates intact.

## Floor and selector QA hotfix
- Keep arena diameter 16.4 units (radius 8.2), minimum center separation 2.5, starting distance 8; close 2.5–4, mid >4–7.5, far >7.5. Arena fit and athlete size share world-space projection. Swept movement stops at the opponent's exclusion radius and arena boundary; active contact defense offsets persist in the authoritative exchange position and final state.
- Remove redundant decorative selector bars. All 18 Meshy rigs display their clean bind pose in the carousel, temporarily bypassing intro poses; incompatible legacy procedural bending is disabled for retargeted geometry. Combat clips remain, but cross-limb skin weights on fused Meshy geometry require an actual re-rig/weight repair. No claim of fully repaired combat animation deformation. CPU neutral geometry and shader compile/link checked; real device visual sign-off remains open.
- 5,616 additional defensive movement/energy/contact persistence checks across 18 athletes in 1v1/3v3, six distances. Earlier injury, roster and pose checks remain. The revised movement requires a new statistical balance holdout; prior win-rate figures are historical.
- Incorporate all four compact full-width mobile attack rows from the tester update. Stable production source remains unmerged; this is a QA preview.

## 360° battle camera — Orbit 1
- Committed legal tactical movement drives the camera bearing from the world-space player/opponent line; smoothly eased animation follows actual displacement. Steps and sprints use their existing travel/time, including low-energy and injury constraints. No movement rules, ability damage, arena radius, or energy changes.
- Arena GLB, athlete feet, range circles, reticles and world target projections share the same yaw and floor pivot. Automatic camera keeps the fighters side-on; fixed camera freezes yaw; reduced-motion/2D fallback does not orbit. Camera orientation stays locked through attack/return exchanges and restores the side-on view after the exchange, without changing combat coordinates.
- 18,307 orbit samples across all 18 athletes, both sides, 1v1 and 3v3, full rotation, sprint-versus-step, injured leg, live projection mock, cinematic lock, fixed camera and fallback. Existing joystick, 8,097 tactical paths and 5,616 defensive persistence checks pass locally; ES3 arena shader compiled/linked. Mobile visual review, including all five arena backgrounds at every angle, is pending. This remains a master preview, not a production merge.

## Continuous neutral movement — Free Motion 1
- In master exhibition mode, hold the joystick (analog strength) or direction keys (Shift for sprint) to move continuously during the player's neutral action window. Release, cancel, blur, open attack aim or change fighter to stop. No MOVE ONLY button or turn expenditure, no attack-energy charge for neutral locomotion, even at zero energy. Range and attack cards update in place; world coordinates persist. Attack/Recover/switch remain turn-based. Attack aim, reactive tracking dodges, volleys, and their existing energy/timing/camera lock are unchanged.
- Swept world boundary and minimum separation are shared with the legacy movement engine. The joystick can follow the rim; sprint speed responds to pressure and athlete agility, including leg injury sprint cap. AI repositions for free before its attack instead of consuming a turn. Existing orbit uses actual displacement. Stable root and /distance/ retain previous rules.
- Momentum review compares attacks from the current position; future simulated policies sample one free reposition per attack decision. This is approximate, not a new validated balance baseline; unrestricted player repositioning and AI sample policy need statistical and mobile playtesting.
- 39,024 free-motion samples and AI choices across 18 athletes and both team sizes, including zero energy, continuous pointer/key hold, release, swept collision, sprint, injury, actual orbit projection and aim handoff passed locally; preceding 18,307 orbit, 5,616 defensive persistence, 8,097 swept tactical checks and legacy joystick suite passed. iPhone visual/framerate and new balance holdout remain pending.

## Three-quarter duel — Three Quarter 1
- Neutral camera holds the player foreground-left and opponent background-right, at an 18° diagonal across the floor. All 18 current Meshy packs use a front-facing three-quarter neutral view (46°/50° yaw; slightly elevated), with ground anchor compensation and existing cinematic transitions.
- Neutral joystick: right approaches, left retreats, up/down orbit in reverse directions, diagonals combine, pressure sets speed. Pure orbit follows a safe circular chord; release preserves the last legal world coordinates. Still no neutral movement energy or turn cost; the 2.5-unit exclusion and 16.4-unit arena diameter are unchanged. Reactive defense continues to use its existing timing/energy; the locked camera maps screen axes into world space.
- Passed locally: 25,992 three-quarter projection/heading and defense-axis samples, 39,024 continuous movement/AI choices, 18,307 camera orbit samples, 5,616 persistent defense samples, 8,097 swept tactical paths, and legacy joystick checks. These are automated logic/projection/rig-configuration checks; physical iPhone visual review and a new balance holdout remain pending. Stable root and distance paths remain unchanged.

### Three Quarter 2 — corrected directional joystick
Up advances, down retreats, left/right circle in their own directions. The new directional pointer and key tests across all 18 athletes pass; the camera framing, free movement, and all safety limits are unchanged.

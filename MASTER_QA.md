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

# JAYO V108 — Master animation completion pass

V107 identified 50 motion/effect families (28 already implemented, 15 refinements, 6 new, one separate floor-circle prototype). V108 delivers a first implementation pass for the remaining 22 families, using live game events on the Haaland and Kohli 3D rigs. This is not final artist polish or physical-device QA.

## Changes
- Forward and backward running, directional reversal, braking, retreat dodge; preserve anime high knees, the deliberately slower visible cadence, and left-right bat sweep.
- Capture-ready, successful capture, distinct directional return, glancing deflection, failed return, and four region-specific damaging deflection / failed return variants. On a held stick the existing continuous capture/return input remains unchanged.
- Separate ultimate anticipation and follow-through, with the exact original authored release pose. Ultimate visual signature now follows the active projectile.
- Mild fatigue, Recover energy posture and glow, arena entrance, team switch-out/in, victory and defeat poses, KO impact effect.
- Animated floor target: reads the existing aim location, outer/direct radii, contact window, energy/commit state. Tracking, lock, shrinking ring and green cue. Visual only; no experimental ground-circle damage rules.
- 45 named clips per real rig; the developer animation pilot exposes all 90. Existing head, arm, leg and body reactions and sustained impaired poses retained.

## Permanent gates
Injured leg reduces agility / actual dodge capability; injured arm reduces volley / return capability. Damage-free contacts must not cause injury. Regional variants reuse the original joint animation and corrective frame data; cosmetic states must not erase sustained injury. Same attack release anchor, same control rules, original 15% calibration, sport balance and other gameplay constants. No changes to combat engine or simulation worker.

Local assembled-release tests passed: payload + overlay SHA verification; 64 real damaging contacts (both sides, both rigs, all modes), 24 persistent arm/leg checks, 144 rendered skeletal checks, 12 zero-damage cases, 6 mechanical penalty profiles; 24 attack release checks, 12 dodge clips, 24 directional cases, 8 limb checks, 8 lateral cycles, 104 new clip checks, 8 derived release equivalence checks; solo preview and 36 floor cue cases. Nine prior regression scripts passed (including 47 tracking suites and 5,760 calibration profiles). Combat engine SHA-256: 370154e11222ba346d667c0fb693a2dac067501e6977889629954378b262b5b8.

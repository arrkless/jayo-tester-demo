# JAYO V109 — Anime animation and impact polish

A presentation-only iteration on V108. All 45 clips per rig are retained.

- Attacks build anticipation, hold the silhouette briefly and accelerate into the original contact pose. Follow-through settles over the existing timeline. The renderer explicitly draws the exact authored release pose before projecting the ball anchor; late frame scheduling no longer skips that pose.
- Return attacks begin on the exact contact pose with an amplified follow-through. Capture-ready stance eases in/out without delaying the real green window. Reactions crossfade rapidly and briefly hold the peak recoil within existing reaction timing. Injured limbs retain their protective poses.
- Directional release slashes, local inked shockwaves and localized impact silhouettes replace generic full-stage hit flashes in the real tracking path. Separate glancing, ricochet/deflection, clean green return/catch and dodge feedback; no hit effect on an ordinary miss. Developer attack previews use the new cues as well.
- Outcomes are purely cosmetic, bounded to four live effect groups, pointer-transparent, cleaned up on reset, and suppressed for reduced-motion preference. No new random rolls, physical displacement, input restrictions or added gameplay waits.
- The 15% rally calibration, game modes, injury stat penalties, HP, energy, tracking geometry and contact windows remain unchanged. turn.js SHA-256: `370154e11222ba346d667c0fb693a2dac067501e6977889629954378b262b5b8`.

## Validation

- Assembled release: all five release scripts passed, including 64 damaging contacts, 24 persistent arm/leg checks, 144 rendered skeletal checks, 76 dispatched contact cues, 32 exact rendered release-frame checks, 24 actual timing profiles across the three modes, seven outcome cases, bounded cleanup, reduced motion and floor target cases.
- Nine prior regression scripts passed, including 47 tracking suites and 5,760 calibration profiles.
- Browser snapshot QA reviewed representative strike, glancing, deflection, clean return, catch and release effects over a JAYO arena background. Physical-device playtest and final artistic approval remain pending. No fresh stochastic balance simulations were required because the combat engine and worker are unchanged.

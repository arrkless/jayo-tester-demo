# JAYO V111 — Athlete handedness
Date verified: 2026-12-26. The 40-athlete demo roster now records soccer preferred foot and cricket batting hand plus bowling arm separately, with a source URL for each field. These are athlete information, not combat attributes.

- Soccer: 2 left, 17 right, 1 both (Khadija Shaw).
- Cricket batting: 5 left, 15 right.
- Cricket bowling: 3 left, 16 right, 1 unknown (Jos Buttler, wicketkeeper; ECB profile leaves bowling style blank).
- Mixed handedness matters: Kagiso Rabada, Smriti Mandhana and Deepti Sharma bat left / bowl right; Sophie Ecclestone bats right / bowls left.

## Animation
The existing Haaland right-foot-authored symmetric skeleton is retargeted to the actual left foot for kick windup, kick release, ultimate and rally return, including capture ready/control. Joint orientations and translations reflect across the local sagittal plane and exchange matching limbs; the original mesh and texture are not reflected. Projectile and charge follow the actual striking foot. Corrective vertex deltas map to nearest reflected rest vertices within a capped tolerance (98.63% coverage on Haaland); unmatched asymmetric detail retains normal skinning. All headers, locomotion and injury actions retain their previous animation. Kohli's right-handed rig already matches his batting stance; don't mirror a baked bat or grip to infer left-handed cricket animation. Future left-handed cricketers require a correctly gripped authored rig, and bowling-specific rig/animation assets must use bowling arm, not batting hand. Other athletes currently have roster data but no validated live 3D rigs. Both-footed / unknown metadata uses the authored default stance until a supported selection is provided.

## Release
20 real-rig left-foot contact and trap checks across both battle sides; 120 athlete/mode stat and move parity checks; all existing animation, timing, injury, rally and engine checks remain. No gameplay changes and no balance recalibration. The reflected corrective mapping is an approximation; visual/mobile device acceptance remains open.

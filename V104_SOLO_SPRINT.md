# V104 — Full lateral solo sprint

Standalone one-athlete preview at run-preview.html: automatic left-right and right-left laps, Haaland/Kohli selector, pause and restart. Uses the exact same real GLB/JCM renderer and sprint cycle as lateral battle movement, without a combat instance.

A lateral input now turns the hips into the screen direction of travel, drives a high front knee into a long opposite-leg extension, folds the recovery leg and alternates arm pumps (Kohli's bat hand stays in its carrying pose). The animation runs at roughly 3 gait cycles/second, with a strong forward torso lean and near-grounded support ankle. The cycle fades on stopping; injured legs retain their original restrained limp-based movement, injured arms retain their protective pose, critical fatigue is unaffected. Reduced-motion default is paused in the solo preview.

The new presentation does not alter actual engine position, root x/z displacement, hit radius, timing, health, injury rules, or energy. Exact engine SHA remains 370154e11222ba346d667c0fb693a2dac067501e6977889629954378b262b5b8.

New regression: eight complete real-rig lateral run cycles (two directions, two athletes, two sides), measuring actual projected ankle separation, both limbs' alternating lift and support ankle height from submitted skeletal matrices. All prior animation, injury, and nine gameplay regression suites pass. A separate preview test checks both run directions, switching athlete, pause/restart, and reduced-motion behavior. The mandatory release script executes all three presentation tests. These are instrumented renderer/interaction tests, not rasterized visual review or real-phone telemetry.

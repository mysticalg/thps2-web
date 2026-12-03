# Ordinary jumps and movement trigger sweeps — 0.2.79

The browser applied gravity before moving an airborne skater. The recovered
ordinary retail path moves with the old velocity and only adds air gravity
to the next frame's velocity. Its launch impulse was already correct; the
different integration order reduced the browser's jump height. Normal Tony
ollies now clear all three tested NY hydrants with their original polygons,
ordinary baseline stats and no Special meter. No jump stat or impulse is raised.

Native proof:225 arithmetic frames across full baseline charge, short charge,
Special, falling and descending trajectories, in retail-free-air-evidence.json.
Each frame executes these retail kernels:

- Acceleration clear at8001fe6c, including the HandleKick call's delay slot.
- Air gravity construction8001fba8..8001fbc8 (source multiplier100→13000).
- Air position80019b34..80019c20, ending before platform bounce/orientation.
- No-hit gravity accumulation8001a9f0..8001a9fc.
- Velocity integration800207ec..80020834, ending before final speed limiting.

These controlled paths have no air steering, speed boost, platform, collision,
orientation or guided-air effects. They execute the original arithmetic/vector
routines; they are not full native physics frames. TimeScale and its square
are256, the nominal30Hz tick. The native position path includes an acceleration
term, which is zero for these captured ordinary paths before gravity accumulates.

The runtime uses a smooth constant-gravity interpolation through those30Hz
position/velocity samples. For a substep dt, position uses old velocity plus
g·dt·(1/30−dt)/2 upward correction, then velocity loses g·dt. At each original
tick boundary this yields the captured position and velocity; the helper
matches all225 frames at30/60/120Hz (675 comparisons). Actual SkaterPhysics
in an empty collision world also matches all225 contracts at120Hz. Inter-tick
curvature is a browser interpolation choice, not an executed native subframe.
Guided-air integration retains its existing implementation pending recovery.
The original baseline frame apex is2.0302734375 browser world units above
launch; the smooth apex stays within1cm of the captured maximum. Landing and
charge tests now use captured frame maxima instead of an idealized parabola.

Separately, CheckForTriggers8001e9f4 starts a moving probe at oldPos−unit·16,
then ends at currentPos. The old browser segment omitted that lookback. The
native normalization uses signed16 integer source components for GTE SQR,
the original integer square root, and division of the full fixed-point
movement vector. Short positive/negative movements therefore round differently
from ordinary floating normalization. Stationary movement sends no query.

retail-trigger-sweep-evidence.json contains64 executions of the actual wrapper,
normalization and vector routines, including fractional/negative displacements,
zero movement, two player indices and the signed16 boundary. Explicit GTE
register/SQR/leading-zero semantics are supplied by the offline harness;
line initialization, collision/execute flag resets and scene queries are captured
boundaries. Runtime segments match every captured start/end. The browser Y
conversion and fixed-point quantization are tested. Original plane/GTE geometry
intersection and full command-point collision state are still adaptations.

School II and the eight new retail park gap profiles compute this probe once
per rule step and use it for source gap/environment contacts. Their stationary
contacts no longer generate trigger queries. Legacy Hangar's custom gap adapter
and unverified bonus-map gap tables are unchanged. Old School tests that put a
stationary board on a polygon now sweep across it; actual physical wallrides at
all five bells and actual School game-loop goal banking still pass. The NY
game-loop check uses charged sidewalk ollies and explicitly asserts Special
is inactive. It verifies all three counts, water, sound, reset and reload. These
routes seed short approaches, not full continuous physical-controller routes.

Performance: no new texture, geometry, light, render target or shadow pass.
A bounded CPU replay uses the original Marseille world7233 collision faces,
492 gap polygons, two semantic ollies,4second runs repeated24 times. It records
11520 steps /3840 airborne steps; median0.03264ms per120Hz physics/rule step,
worst batch average0.05140ms. See free-air-cpu-0.2.79.json. This excludes camera,
skinning, actual audio, scores/UI, network, replay encoding, native scheduling,
rendering, driver/GPU, peak frame latency and actual FPS. There are no guided
steps in this benchmark; existing bowl/guide regressions cover behavior only.

Remaining: full per-skater/career stats/upgrades, air steering/speed boosts,
guided-air forces, complete fixed-point collision/scene/frame scheduling,
other environment/scripts/HD and actual GPU/controller acceptance.

Reproduce:
```
python tools/probe_retail_free_air.py
python tools/probe_retail_trigger_sweep.py
node --test tests/free-air.test.mjs tests/trigger-sweep.test.mjs
node --test tests/physics.test.mjs tests/ollie-input.test.mjs tests/school-rules.test.mjs
node --test --test-name-pattern="NY hydrants respond|School II source gap contacts" tests/start-screen.test.mjs
node tools/benchmark_free_air.mjs
```

## Character-specific extension,0.2.81

CHARACTER-STATS.md supersedes the earlier Tony-only launch/charge/kick stats
limitation: selected base character stats now apply, including Special and
switch. Purchased upgrades, other stat-dependent systems and full native
physics/frame/collision/guided-air fidelity remain unfinished.

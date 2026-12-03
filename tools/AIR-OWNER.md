# Ordinary-air spin ownership,0.2.90

The.89 shared-helper probe correctly measured80017770, but incorrectly used
its unscaled state1/untagged branch as the ordinary-air contract. The real
retail caller80019e40 dispatches tagged airtime to that helper. Untagged
ordinary airtime instead runs80019e60..8001a01c, applying GetStat(4) and
100-9*spinRun itself. It updates the rotation matrix and spin tally, leaving
travel velocity unchanged. The shared helper's unscaled branch is used by
its ground caller80017d34. Thus ordinary180s must preserve momentum and can
land fakie; turning the flight vector would be an incorrect change.

The game now applies source Spin-stat/current-spin-run scaling to all
Traditional airs. Input ramps,120Hz continuous angle integration,720 point
controls, L/R stance switching, takeoff/guide/landing motion and camera
ownership are unchanged. Special/switch use the selected skater's existing
actual GetStat contexts. The prior tests now label shared-helper cases
explicitly, distinguishing them from actual ordinary-air owner evidence.

Verification:
- tools/probe_retail_air_owner.py executes3120 owner cases:13 characters x
Special x switch x60 lean/time-scale/queue/no-score/tally cases. Actual
GetStat executes. The source's queued-count versus loose180-counter branch
is covered. Cheat10 is explicitly disabled, TQ_SpinMultiplier is a controlled
count boundary and TQ refresh is recorded. This is not the whole native game.
- Source matrix generation, multiplication, tally wraps/count increments and
unchanged velocity are checked against independent JS reference arithmetic.
- tools/probe_retail_rotation.py executes606 RotateHeadingAndVelocity cases
with zero/cardinal/small/signed angles, six old matrices, stationary/tiny/fast
velocities, rotate flags, distinct old/new bases, slip and bail. The SDK
rotation/transpose, FRU extraction, dot, original table sqrt and low32-bit
multiply/divide execute; tools/retail-rotation-kernel.mjs matches all captures.
That research kernel is not loaded by the browser. It establishes the helper
behavior without mistakenly applying ground velocity turns to ordinary airs.
- Only used GTE operations are modeled: rotation-matrix MVMVA, transfers,
IR saturation and LZCS/LZCR. Source calls/register flow execute in Unicorn;
this is not independent hardware/GTE conformance verification. Three matrix
identity/cardinal invariants are also checked. Full GTE flags and overflow
semantics outside this bounded workload are not implemented.
- All4096 retail sin/cos table entries at800cb57c match nearest-integer
4096*sin/cos. No trig image/table asset is shipped.
- Runtime tests check all52 character/Special/switch contexts, per-step
horizontal velocity preservation, and successful native-control180 fakie
landings for all13 stat profiles. Actual game.js simulation checks the new
rate and neutral recovery with DOM/WebGL/audio boundaries stubbed.

CPU performance, tools/air-owner-cpu-0.2.90.json:
104 contexts,37440 fixed120Hz physics steps per version, actual Marseille
collision world queried from free air high above the park. Baseline.89
physics and air input modules are loaded from exact Git blobs; other helpers
are unchanged current files. Every per-step position/velocity tuple matches
exactly. Different headings reflect the corrected rate. Median context
average0.01546 to0.01515ms/step; p95 context average0.01888 to0.01954ms;
worst context average0.02288 to0.02531ms. Allocation for trajectory capture
is included, as are collision queries; camera/skinning/shadows/audio/network
and GPU are excluded. Warmup/order are controlled, CPU power/noise are not.
These costs are not GPU FPS or individual worst-frame latency. No GPU
resource, texture or render pass was added. Browser access remains unavailable
in this chat, so real FPS, appearance and physical-controller feel remain
unverified.

Open: whole-actor matrix/orientation/collision scheduling, exact global phase,
tagged-surface ownership, source auto-turn and the rest of the broad gameplay,
SFX, career/environment/actor and remaining HD work. This is a fidelity fix,
not proof that the full game is finished.

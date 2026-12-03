# Traditional air steering —0.2.89 input /0.2.90 owner correction

Traditional controls now enable the original air accumulator instead of the
fixed5.2rad/s turn. Raw analogue magnitude, digital priority, input ramp,
neutral stop/deadzone and eight60Hz-frame digital-release gate come from
retail HandleSpin80015014..80015464. A partial30Hz tick is integrated at the
120Hz simulation rate. Ground lean carries into the first air tick. MAIN's
XFrames advances twice per nominal30Hz tick, as independently captured in
SCORING.md. New air episodes use a local clock; exact cross-state global
scheduler phase and retained native last-neutral stamps remain open.

Retail Rotate80017770..80017940 scales guided/vert turns by GetStat(4), then
by100−9*spinRun, with signed integer truncation.0.2.90 corrects an ownership
mistake in0.2.89: ordinary free airs also scale. Their actual owner at
80019e40..8001a01c bypasses the shared helper's unscaled ground path and
applies the same stat/count arithmetic directly to its matrix. Ordinary
airs do not rotate travel velocity. TQ_SpinMultiplier80064850 sums the current run,
including a locked endpoint. The game supplies its live queue count; trick
no-spin gates keep their existing priority. Raw physics callers can still
supply explicit legacy spinRate.720 pointing/circular steering and L/R fakie
stay independent. The recovered fast-shoulder arithmetic is covered by the
probe but is not bound over the user's existing L/R stance controls.

Native verification:
-1536 controlled air-input cases, including both original control options,
shoulders, no-spin flags, axis thresholds, time scales and release stamps.
-540 consecutive analogue/digital/mixed input ticks.
-3744 shared-helper rate cases across13 skaters, Special/switch contexts, state1/state2,
source guide flag, signed lean and combo counts. Actual GetStat executes;
TQ boundary returns a controlled count for rate isolation.
-64 separate actual TQ_SpinMultiplier executions verify live-queue grouping.
-3120 actual ordinary-air owner cases in0.2.90 prove both queued/loose spin
counts, stat contexts, time scales, tally boundaries and no-score flags.
These execute GetStat and SDK matrix/tally arithmetic with the used GTE
operations modeled. Velocity is verified unchanged. See AIR-OWNER.md.

Probe tools/probe_retail_air_steering.py uses the pinned retail executable
SHA25629f7f46814ab963822eb7505b27a15ded0eddb2516a487acc41f678c49262344.
CalcAnimLeanFrame is a captured boundary for input; rotation stops after a
captured RotateHeadingAndVelocity call. Auto-turn is disabled. This proves
input/rate arithmetic, not native matrix rotation, velocity rotation, GTE,
collision or whole-actor scheduling. The port retains its current flight
path and guide handling; native ground velocity rotation and general native
auto-turn remain future work.1968's complete tagged-surface state owner also
needs tracing; it is not an ordinary-air velocity-turn permission flag.

Runtime tests cover30/60/120Hz integration, actual Traditional controller
inputs,720 bypass, reset on bail, partial-tick replay, queue grouping and
actual game.js simulation. Existing transition smoothing checks include
ascending and descending Marseille seams; collision geometry is unchanged.
DOM/WebGL/audio in game integration are stubs; these are not visual proofs.

No textures, lights or render passes were added. The paired48-route,
11520-step/version Marseille CPU workload in air-steering-cpu-0.2.89.json
includes native air steering, collisions and ground steering. Baseline.88
physics uses unchanged current imported helpers. Median route-average step
cost0.04619 to 0.04617ms; p95 route average0.06599 to 0.06732ms; worst average
0.09005 to 0.08871ms. Routes include brief airborne sections, not an air-only
stress test. CPU/power noise is uncontrolled. These are not GPU FPS or peak
frame latency measurements; camera, skins, shadows, audio/network and GPU
are excluded. Browser access unavailable in this chat; physical controller,
real FPS and visual flight/landing acceptance remain unverified.

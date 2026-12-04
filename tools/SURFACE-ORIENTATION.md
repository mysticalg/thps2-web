# Native wallride surface orientation, 0.2.126

Wallride support previously replaced the body's Up and projected Front onto
each new polygon immediately. The port now retains the retail integer body
frame and converges toward changed wall normals. Contact normals remain
physical collision data. The avatar, shared peer pose, camera support Up,
wallride support rays and rail facing use the retained body frame.

## Executed retail evidence

probe_retail_surface_orient.py executes OrientToNormal at
8001e27c..8001e4a8 and the wallride contact prefix at8001b6c4..8001b724.
retail-surface-orient-evidence.json records the original executable hash,
1,347 independent orientation captures,32 controlled thirty-update traces
(960 steps) and576 contact-prefix captures. All2,883 observations match the
JavaScript kernels. Original shifts, counter comparisons, SDK normalization,
matrix and FRU stores execute; AirFrameProbe models the used GTE operations.
Inputs supply matrices, normals and counters. This does not execute original
scene intersection, animation, renderer or the full physics scheduler.

The contact prefix resets its counter on a changed normal and increments it
on equality. OrientToNormal quarters the signed normal difference before SDK
normalization, uses the target directly at counter24, and returns unchanged
at25 or above. The Front/normal cross products rebuild Right and Front.
Wallride entry still aligns immediately, as the native entry owner does.

## Browser adapter

WallrideSteering retains raw native matrix/old-normal/counter state at30Hz.
Quaternion previews interpolate between commits at30/60/120Hz; integer state
is never reconstructed from those previews. A front collision followed by
support can compose two native contact updates. Repeated browser support
queries retarget the planned tick without accumulating quarter steps at120Hz.
Partial targets and pending commits survive exact replay and array-copy tests.

Front-hit and support seating use the current body Up offset, matching source
ordering. World still supplies the actual collision normal for permission,
gravity and velocity transport. Native support-ray Up is distinct from that
normal while the body is converging. Source unit and permission gates remain.

The browser still samples collision at its substeps. This is not whole-state5
or whole-scene bit parity. Existing continuous velocity transport, prior-state
fall-line carry, pending flip/tap gameplay ownership, collision/bail priority,
wallie impulse and air-exit frame-transfer parity remain open. Ordinary ground
skating and its bowl/roll-in/roll-out contact owner are not changed here.

## Checks and resource cost

surface-corners-0.2.126.json compares frozen published125 physics.js and
fall-line.js with126. Both retain144/144 routes through15/30/60-degree joins
across both wall sides, travel signs, stances, controls and30/60/120Hz.
Maximum single-step Up change drops60 to24.93 degrees. Both retain24 square
inner routes and release24 square outer routes without next-face support.
These are synthetic joined-wall collision routes, not all authored park seams.

surface-frame-rails-0.2.126.json retains624/624 catches on the requested chain
in both versions:26 supported original Marseille edge/side combinations,
two controls, signs, stances and30/60/120Hz. Actual app tests also cover the
Marseille avatar/peer orientation, Wallride score/audio, wallie and rail catch.
A controlled tilted incoming frame on real Marseille support converges without
substituting the collider normal. DOM, audio and WebGL boundaries are stubbed;
this is not physical-controller or rendered acceptance.

surface-frame-cpu-0.2.126.json records15,360 steps per version, eight paired
contexts with alternating order and two warm pairs omitted. All six sampled
coast/carve/free-air trajectories remain byte-identical. Wallride trajectories
intentionally change. Final source-stamped wallride median route averages
change0.06067 to0.08148ms and0.04370 to0.04553ms per step on the FX-8320.
An earlier development sample ranged up to0.5490ms, illustrating the effect
of uncontrolled machine load/power; the final repeat also refreshes hashes
after source newline normalization. No speed improvement is claimed. The cost
includes collision and trajectory collection; construction, camera, skinning,
shadows, audio, network, renderer and GPU are excluded. Power state is
uncontrolled; short timings vary. These figures do not show an FPS gain or
measure whole-frame latency. Live browser access was unavailable in this chat.

No bitmap, shader, light, mesh or render pass is added. All132 compressed HD
images remain unchanged. The Marseille cache is regenerated because its recipe
includes physics.js; visible/collision geometry, objects and statistics are
identical to125 apart from the recipe hash. The broad native/HD/gameplay goal
and live GPU/controller acceptance remain incomplete.

Reproduce from the repository:

```
python tools/probe_retail_surface_orient.py
node --test tests/surface-frame.test.mjs tests/fall-line.test.mjs
node --test --test-name-pattern=wallride tests/start-screen.test.mjs
node tools/audit_surface_corners.mjs
node tools/audit_surface_frame_rails.mjs
node tools/benchmark_surface_frame.mjs
```

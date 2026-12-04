# Native wallride fall-line steering, 0.2.125

Wallrides previously applied projected gravity without the retail fall-line
steering owner. Their displayed facing was rebuilt from horizontal heading on
every substep, discarding a retained vertical facing component. The port now
keeps that facing and turns it and the travelling velocity gradually around
the supporting wall normal, using the recovered speed-dependent correction.
The facing reaches the local avatar, shadow pose and shared online rotation.
Rail catches also consume it for the native low-speed direction fallback.
Existing entry permission, support probes, rail catches, Wallride award, sounds
and charged wallie paths remain.

## Source evidence

tools/probe_retail_fall_line.py runs the retail AlignToFallLine routine at
8001d69c..8001da04, the wallride caller at8001b0cc..8001d180, and projected
gravity helper80011b10. tests/retail-fall-line-evidence.json records the
executable hash, inputs and outputs:990 steering captures,56 caller gates/
time-scale captures and10 gravity projections. Original GetStat, dot, SDK
table square root, normalization, projection and scalar branch instructions
execute. AirFrameProbe models only the used GTE OP/MVMVA/register operations.
The inputs supply normals, Front, fall line, frame clocks and actor state;
no original scene intersection, animation, renderer or whole scheduler runs.

The steering correction uses the source speed stat, clamped source magnitude
and fall-line magnitude. It uses signed Front/cross(normal, fall line) thresholds
of42 and-41. Direction state prevents an immediate opposite correction until
the facing dead band or a gap greater than10 XFrames resets it. XFrames is
60Hz. The wallride caller uses amount4 and the actual TimeScale product/shift;
retail does not apply the discarded0xC00 expression in the supplied demo C.
Native pending flip/tap-turn gates are separately captured. A held flip button
is not that body's pending somersault counter and does not disable steering.

All1,056 captures match the JavaScript kernels exactly. These cases include
Hawk, Muska and Steamer with Special and natural/switch contexts, signed
directions, bail suppression, stationary/fast velocities and threshold/frame
boundaries. Gravity projection includes signed fixed-point rounding for both
wall sides, tilted support and horizontal support.

## Browser integration and boundaries

dist/fall-line.js commits a steering decision at30Hz and interpolates its
angle through30/60/120Hz physics steps. World retains collision ownership.
Position integration occurs before steering, followed by gravity velocity
integration. Source support normals and projected gravity are quantized for
the next steering decision. An entering ordinary-air body supplies its facing;
direct test/setup callers without a native frame infer it from travel.
The new wallride starts with a zero cached fall line until its first support
query. Carrying the original fall line across every preceding physics state
is not implemented by this patch.

The adapter rotates browser vectors with continuous angles and projects the
facing onto the contacted wall. A degenerate square-corner projection uses
normal transport to retain a valid basis. This is not bit-exact execution of
the original full orientation owner. Native quarter-normal convergence,
pending somersault/tap-turn gameplay ownership, full collision/bail/exit
priority and wallie impulse/frame-transfer parity remain open. The actual
wallride air-exit orientation behavior is retained rather than claimed fixed
by the steering kernel.

Replay snapshots include the partial native tick, retained facing, last
fall line, normal, correction and direction/frame state while riding.
Respawn resets them; ordinary non-wallride frames do not allocate or retain
those snapshot arrays. Replayed partial wallride frames match exactly.

Both wall sides, travel signs, control profiles and30/60/120Hz retain support,
curve downward and keep finite orthogonal body frames. Actual app tests check
the Marseille avatar and online rotation in both controls. Existing actual
Marseille wallride/audio/500-point/wallie, wallride-to-grind and School II
bell routes pass. These app tests use real game assets/physics with stubbed
DOM, audio and WebGL boundaries; they do not establish physical-controller or
rendered-game acceptance.

The bounded rail audit in wallride-fall-line-rails-0.2.125.json retains624/624
catches on the requested chain, across26 supported original Marseille
edge/side combinations, two control profiles, travel signs, stances and
30/60/120Hz. It does not cover all possible approaches, absent rail authoring,
all parks or overlapping rail heights.

## Cost and scope

wallride-fall-line-cpu-0.2.125.json compares published124 with candidate125
on eight alternating pairs of240-step routes in actual Marseille collision,
four routes and two stances, with15,360 steps per version. The six sampled
coast/carve/free-air trajectories are byte-identical. Wallride trajectories
intentionally change. Median wallride route averages were approximately
0.0603→0.0621ms and0.0383→0.0370ms per step on the recorded FX-8320; sampling
includes collision and trajectory collection and excludes the renderer,
camera, skinning, audio, peers and GPU. Short timing samples vary between runs. Power state is uncontrolled; this is
not peak latency, full-frame FPS or a claimed speed improvement.

No texture, light, shader or render pass is added. The precompiled Marseille
cache is regenerated because its recipe includes physics.js; geometry,
objects and statistics are identical apart from the recipe hash. HD atlases,
source map geometry, triggers and sounds are unchanged. Live browser/GPU and
controller acceptance remain unverified. The broader native/physics/SFX/
gameplay/items/scoring/environment goal remains active and incomplete.

Reproduce with:

```
python tools/probe_retail_fall_line.py
node --test tests/fall-line.test.mjs tests/wallride.test.mjs tests/wallride-surface.test.mjs tests/wallride-rail.test.mjs
node --test --test-name-pattern=wallride tests/start-screen.test.mjs
node tools/audit_wallride_fall_line_rails.mjs
node tools/benchmark_wallride_fall_line.mjs
```

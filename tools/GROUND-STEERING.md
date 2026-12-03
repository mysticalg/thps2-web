# Retail ground steering and bank coasting,0.2.87

Traditional ground steering now uses the retail input accumulator instead of
immediately applying a speed-dependent yaw constant. Analogue input ramps to
its target, digital left/right builds at a different rate, and neutral input
decays the turn. The signed analogue entry cutoff is26; vertical input31 or
the down/brake mapping selects the sharp-turn range. Digital left wins when
both directions are held. The user-requested720 absolute point steering and
its circular-stick air controls retain their separate behavior.

The30Hz accumulator supplies a continuous angle integral to120Hz physics.
Regular and fakie travel retain the supported tangent frame. A longer real
Marseille route exposed a separate bug: once the steering rate reached zero,
the adapter reconstructed direction from stale world yaw. A fakie flip on a
bank could reverse coasting. The supported travel direction is now retained
at zero turn too. A regression uses the captured object186 bank position,
normal, heading, reverse speed and velocity; it checks forward travel and
tangent velocity after the flip. Existing ascent/descent normal interpolation
and source collision geometry remain.

## Native evidence and limits

`python tools/probe_retail_ground_steering.py` executes retail
80014eb0..80015464 from the supplied executable. Captures contain:

- 1632 controlled cases:17 horizontal values around signed/deadzone edges,
  digital left/right/both/neither, four turning presets, three TimeScales,
  neutral/reverse/extreme initial lean values, ground states0/7 and vertical
  values-128/30/31/127 with down/brake combinations.
- 1080 consecutive ticks in12 traces: analogue target/release/reversal,
  digital ramps, deadzone changes and sharp turns, across three presets.
- Signed integer truncation, target overshoot clamping, neutral shift decay,
  animation-lean copying and the sharp/turning flags match exactly.

CalcAnimLeanFrame800144f4 is a captured boundary. Velocity is zero in these
native cases, deliberately excluding sharp-turn braking acceleration.
The browser still uses its existing braking/collision physics. Native
matrix/GTE rotation, full airborne spin/stat/count gating, tap turns, scripted
auto rotations, actual lean-animation selection and truck-squeak delivery
are not established by these probes. Input rates are native; full original
trajectories are not claimed.

The adapter uses turning preset0, the zero byte in the retail image at
800bbca0 read by construction at800103b8. Saved turning/board settings and
progression ownership are not loaded. Other preset values are tested in the
component and game harness but are not offered as a new menu setting. Native
input/lean state across airborne and other owner states remains unfinished:
the ground adapter resets on air, lip, rail, wallride, bail, respawn and720
entry to avoid stale ground input. Existing air controls remain separate.

The real-game harness runs all1080 ground trace ticks on original Marseille
floor collision and verifies heading/rate/flags. Separate tests cover actual
steep faces, neutral bank recovery, regular/fakie paths,720 controls and
partial-tick replay. Replay records raw horizontal/vertical axes, digital
buttons, turn rate, preset and phase. No texture, mesh, light or render pass
is added.
All421 automated tests pass.

## CPU workload

`node tools/benchmark_ground_steering.mjs` compares0.2.86 with this change
using eight actual Marseille transition starts, regular speed10 and slow
reverse-1.5, analogue/digital/sharp inputs,240 steps per route:48 contexts,
11520 measured120Hz steps per version. Eight warm routes precede alternating
baseline/candidate order. Motion/collision and diagnostic instrumentation are
included; scene construction, camera, rendering/skinning/shadows, audio,
networking and GPU are excluded. Routes can leave the transition, become
airborne or bail; they are bounded workloads, not native trajectory replays.

Recorded median route-average CPU cost is0.04008→0.04382ms/step; p95 route
average0.06029→0.06145ms, worst0.07101→0.09104ms. Power state is uncontrolled;
these are not peak latency or FPS. Both versions produce zero bail events
in this workload. The largest measured grounded velocity-direction change
falls from1.40943 to0.40943 radians; grounded steps11324→11411 and airborne
steps196→109. These48 starts do not prove every bowl/lip route is fixed.
`ground-steering-cpu-0.2.87.json` records source hashes, machine, routes and
the worst direction-change state for each route.

The broad goal remains open: other native physics/animation, SFX, actors,
career, remaining HD artwork and live GPU/controller acceptance still need
work. Local browser access was unavailable at the last inventory check, so
actual GPU FPS and physical-controller feel remain unverified.

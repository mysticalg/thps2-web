# Native air body-frame research

This is a verified reference for runtime integration, not a claim that native
pitch or retained body orientation is enabled in the playable build0.2.106.
The current renderer still blends unsupported Up toward world Up and rebuilds
a quaternion from heading. Native transition-frame retention and the later
local-roll owner must both be represented when comparing these behaviors.

## Executed source evidence

probe_retail_air_frame.py runs the checksum-verified retail SLUS_010.66 image
through the existing Unicorn harness. Original scalar instructions and SDK
matrix helpers execute. Only the used GTE MVMVA/register/LZ/SQR operations are
modeled; no scene collision, native scheduler or renderer is emulated.

- HandleSpin80015464..80015528, with early exit80015570:2916 inputs cover
  states0/1/2/4/5/8, signed analogue thresholds around-40/+41, digital Up/Down,
  simultaneous directions, flip/grab suppression, and nine time scales.
- SDK RotMatrixYXZ8009b508: all4096 local-X angles are captured.
- DoInAirPhysics80019c28..80019da4, rejecting branch ends80019da8:
  176 pitch cases use eight upright/tilted frames, eleven angles and two
  origins. Eight80-frame sequences cover640 consecutive transformations.
- StateTransition80011504:16 ground0/guide2 to free-air1 transitions cover
  the same eight frames. Front/Up and the raw matrix survive unchanged.
  Ground takeoff increments the air count; guide exit does not increment it.

The fixture records the executable checksum. The probe's stop addresses
exclude downstream scene/collision work. Pitch rejection must stop at19da8;
otherwise execution escapes the isolated kernel into unrelated frame code.

## Recovered rules

Pitch is reset each input frame and allowed only in ordinary state1 while
neither flip nor grab is held. Up or signed axis<-40 gives
-((timeScale*20)>>8); Down or axis>=41 overrides with the positive result.
Guided state2 has no such pitch input. This preserves the requirement that
airborne forward input cannot cancel a guide.

The raw Y-down matrix is right-multiplied by the SDK local-X rotation. If the
new matrix[1][1]>0, the original matrix and origin are restored. Otherwise
position shifts by70*(old Up column-new Up column), keeping the native pivot
fixed. Velocity is untouched by this isolated rotation/pivot kernel. Integer
matrix rounding accumulates through a held pitch; it is not interchangeable
with repeatedly normalizing a floating quaternion.

reference/air-frame-kernel.mjs matches every captured input, rotation, pitch
and sequence. It remains outside dist until runtime integration is verified.

## Integration work still required

Retain the complete takeoff frame through ordinary flight, apply source local
yaw and pitch in source order, and preserve the30Hz frame/preview boundary at
the browser's120Hz physics rate. Keep ground intent and airborne pitch/trick
input distinct in both control profiles;720 does not map stick.Y to native
pitch. Preserve replay state and state-specific wallride/lip/bail resets.

Calibrate native Y-down and mesh local-Z reflection explicitly. Native body
positions, wheel-contact physics and rendered model roots have different
Up offsets: source body30/80 versus model root34.32/80, with ordinary wheel
skin.06 and guide skin.04. Applying the native70-unit pivot shift directly to
wheel positions would change the intended pivot. The collision/body offset,
landing Front, guide re-entry, camera normal and remote orientation must all
be checked together. Existing source auto-turn and landing owners need review;
merely changing the visual quaternion would leave these consumers inconsistent.

Browser/GPU FPS and physical controller behavior are unverified. No runtime
render pass, texture allocation or per-frame work is added by this research.


## Sideways owner recovered next

probe_retail_air_upright.py executes retail UprightSideways8001da08, with
source-initialized WorldUp(0,-4096,0). Original dot, SDK rotation/multiplication
and FRU extraction execute; the harness additionally models the GTE OP cross
product, following the documented operation in
https://github.com/psx-spx/psx-spx.github.io/blob/stable/docs/geometrytransformationenginegte.md .
The controlled seed is not a recorded live frame or full airborne trace.

416 native calls and1920 consecutive calls match the reference, including
both right-column reflections, roll/pitch/yaw tilts, dot thresholds-42/-41
and41/42, and explicitly stale Front/Up input. The owner reads the Front/Up
fields, tests a fixed-point dot, applies local-Z+11 at dot>=42 or-11 at
dot<-41, then refreshes Front/Up from the matrix. Ordinary free flight calls
this owner after its matrix operations; guided state2 excludes it. Pitch is
not flattened by this local-Z operation. Cached vectors must not be silently
replaced by freshly calculated post-pitch vectors when reproducing its order.

Important basis constraint: the source OrientToNormal reconstructs Right as
Front cross Normal, then Front as Normal cross Right. For orthogonal unit
vectors this produces a reflected native basis. The original exploratory
proper-matrix examples therefore do not establish the runtime coordinate
mapping; their reflected counterparts are now captured too. This is an
inference from source arithmetic and controlled captures, not a live native
basis measurement. Recover the retail ground-frame owner and verify the
native/mesh/world calibration before applying these kernels to gameplay.
No correction direction should be inferred from the routine name alone.

## Full ground owner captured after 0.2.108

probe_retail_ground_frame.py now executes the full retail OrientToNormal
8001e27c..8001e4a8, including normalization, both GTE OP cross products and
all matrix/FRU stores. tests/retail-ground-frame-evidence.json contains 722
controlled calls and 192 consecutive calls across a changing contact normal.
The executable checksum matches the existing air-frame evidence.

The same-normal counter belongs to the caller: this routine does not advance
it. At counters below 24, each component uses previous + ((contact-previous)
arithmetic-shift-right 2), then normalizes. Exactly 24 uses the contact normal
directly, then normalizes. At 25 and above the whole routine is skipped,
including refresh of cached FRU and previous normal. Captured counters cover
0, 23, 24, 25 and 100; trace counters are controlled inputs, not live contact
history or evidence for the caller's increment/reset rules.

The owner reads Front from the matrix, ignoring stale cached Front. Right is
the normalized fixed-point Front cross Up. Front is then Up cross Right with
the GTE arithmetic shift, without a second normalization. The completed matrix
has negative determinant in these captures. For the flat controlled Front
(0,0,4096), it produces diag(4096,-4096,4096). If Front is parallel to Up,
the SDK normalizer's zero-vector fallback yields Right(4096,0,0); inventing a
floating-vector fallback would not reproduce this case.

ground-frame.test.mjs checks gates, unchanged skipped fields, normalized
directions, fixed-point cross arithmetic, negative determinant, refreshed
matrix/FRU/previous stores and consecutive state continuity. It is an invariant
check of captured execution, not an independent bit-exact SDK-normalization
implementation. This resolves the ground owner's arithmetic but does not yet
calibrate live scene/mesh handedness, caller contact history or body pivot
conversion. Runtime integration still needs those checks. No rendered frames,
GPU measurements or physical controller tests were performed by this probe.

## Contact history and exact reference kernel

probe_retail_ground_contact.py additionally executes the two ground callers
80018454..800184b4 and80018be0..80018c40, including their calls into the full
orientation owner. The packed X/Y pair and signed Z contact components must
match exactly to increment the same-normal counter. Any component change,
even one fixed-point unit, resets the counter and stores the incoming normal.
The caller increments before invoking orientation: old counter23 becomes24
and takes the direct-normal path; old24 becomes25 and skips orientation.

The new fixture contains84 cases across both callers,320 consecutive contact
steps and521 executions of the vector normalizer8008f1c4. Trace state carries
matrix, previous normal, contact normal, counter and cached FRU across each
step; the skipped owner therefore retains real previous FRU, not fresh seeds.

reference/ground-frame-kernel.mjs matches every field in those captures and
the preceding722 ground cases plus192 frames exactly. Normalization repeatedly
arithmetic-shifts vectors until components lie within[-26754,26754], computes
the retail table square root of their squared magnitude, and truncates signed
(component<<12)/length. Zero length gives(4096,0,0). The reference reuses the
already verified retailSquareRoot implementation. This replaces the earlier
invariant-only coverage with a reproducible exact reference over the captured
domain. It does not prove arbitrary malformed input or live scene trajectories.

The remaining integration work is to calibrate native/world/mesh frames and
body pivots using actual source owners, then keep those frames consistent in
contact, ordinary air, landing, replay, camera and multiplayer consumers. The
reference remains outside dist and adds no playable per-frame work.

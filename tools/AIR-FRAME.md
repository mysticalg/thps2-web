# Native air body-frame research

This is a verified reference for runtime integration, not a claim that native
pitch or retained body orientation is enabled in the playable build0.2.106.
The current renderer still blends unsupported Up toward world Up and rebuilds
a quaternion from heading. This conflicts with the recovered retained frame.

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

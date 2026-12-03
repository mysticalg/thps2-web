# Wallride reconstruction

`PHYSICS.cpp` in the supplied demo decompilation provides the state5 path:
`GetFaceFlags`, the airborne contact branch and `DoWallRidePhysics`.
Its entry uses Triangle pressed/released within20 frames, a glancing angle
below3547/4096, a40-frame cooldown, and wallride permission cleared by
surface bit128. The browser uses the grind action (L / Y), a non-skateable
wall (surface256), and rejects hidden air curtains and head-on approaches.

The source seats the model root30 units off the wall, projects velocity along
it, selects animation35/36 according to wall side and mirrored stance, plays
alias179 and uses continuous alias15. Those original decoded animations and
sounds are now used. After entry, the animation holds frames7–9. Exiting
awards Wallride500; a charged ollie release pushes away from the wall.

The native state uses a model root. The ordinary browser physics position
tracks wheels, so entry/exit converts the34.32-unit wheel/root offset once;
rendering must not add it while wallriding. Wall support probes explicitly
include non-skateable surfaces; ordinary transition probes continue to omit
them. This avoids ending a wallride immediately after its first frame.

Synthetic tests cover both stances, sustained contact, forbidden walls,
head-on rejection, cooldown, replay and landing. The actual game-loop test
uses Marseille wall object119, verifies source pose and sound requests,
native root placement,500 points and a charged wallie. DOM, WebGL and audio
outputs are stubbed; these are not GPU or audible parity checks. Entry
distances, wallie impulse and collision integration are browser adaptations.

## 0.2.93 pose-side correction

The model basis reverses the original side convention. The browser adapter
now requests the opposite 35/36 clip so the torso remains above the deck on
both sides and in both stances. Actual skinned geometry tests across all
twelve characters cover this, independently of collision/state tests. See
POSE-DIRECTION.md; complete native collision parity remains unverified.

## 0.2.94 retail entry clock and straight-wall integration

The supplied retail executable confirms the entry gates at8001a134..8001a25c.
The original input window is ReleasedTime<20 and cooldown is
XFrames-lastWallride>40. MAIN's XFrames clock is60Hz (SCORING.md), rather than
the nominal30Hz physics owner. The browser previously used20/30 and40/30
seconds. It now keeps an integer60Hz entry clock with a fractional substep
accumulator, held-input frame and last-entry frame, all retained by replay.
The cooldown's strict boundary and input expiry are tested at30/60/120Hz.

The actor must have source Up.y<-1500 before entering. This previously
missing gate rejects an already sideways approach. The contact angle now
uses original integer normalization, the SDK square-root table arithmetic
and abs(dot)<3547, rather than normalized floating-point vectors. The
existing browser collision query continues to enforce non-skateable visible
walls, permission flags, approaching velocity and its contact distances.
It does not reproduce native ray/collision ownership or the visible-air
alternative branch.

`probe_retail_wallride.py` executes112 actual retail entry cases, including
native normalization/dot code and exact flag, orientation and timing gates.
Only used GTE transfers/LZ/SQR/MVMVA are modeled. It stops before trick/bail
dispatch. A separate108-case position-kernel capture preserves arbitrary
acceleration/TimeScale arithmetic as research evidence. Three45-frame
straight-wall traces chain the actual position and outer velocity-update
kernels with controlled zero initial acceleration and vertical-wall gravity.
They exclude fall-line rotation, collision and final speed limiting.

The wallride owner advances position before adding its projected gravity to
velocity. The old browser semi-implicit step applied gravity first, shortening
the rise and lowering the path. `advanceWallride` now interpolates the
original30Hz zero-initial-acceleration sequence at browser substep rates.
All135 captured straight-wall position/velocity pairs match at30/60/120Hz.
Projection on sloped walls remains a floating-point browser adaptation.

Actual game-loop tests retain Marseille entry, native pose/sound requests,
charged wallies, scoring and School II bell triggers. Synthetic contact tests
also exercise the exact orientation/release/re-entry boundaries. CPU workload
evidence in wallride-cpu-0.2.94.json compares15,360 steps per version over
eight actual Marseille coast/carve/free-air/wallride routes. The six unrelated
route trajectories match byte-for-byte. Candidate median route costs range
0.0130..0.0435ms per physics step, with noisy paired timings; this is not FPS
or a demonstrated broad speed improvement. No new texture, light or render
pass is added. Browser/GPU/controller acceptance remains unverified.

Remaining native wallride work includes fall-line alignment/rotation, swept
front and support queries, corner velocity transport, skateable-wall exit,
trick/bail priority, wallie impulse and exact scene scheduler ownership.

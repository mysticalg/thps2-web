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

## 0.2.95 retail surface queries, transport and ground exits

The retail helper80011bac differs from a plain projection: it projects the
vector, computes old/new magnitudes using the original SDK square-root table,
rescales using the quantized magnitudes, and guards a zero new magnitude.
The browser now uses this integer helper for supported wallride velocity.
Its world bridge quantizes velocity/normal into original units, reflects Y,
executes the helper, and converts back. 144 executed captures cover nine
axis/diagonal/sloped normals, tiny/zero/normal/high speeds and aliased versus
separate output storage. Every output component matches.

The retail support query starts at root+70*Up and ends128 units back. It
requires a hit and Face_WallRide permission. Distances<=116 reseat the root;
a farther hit retains the state without seating. Missing/disallowed support
exits. The .94 shared transition probe instead used its own .5/1.3-world-unit
range and a45-degree normal cutoff. Wallrides now have their own original
probe endpoints and distance decisions, with closest hits using the existing
collision BVH. A forward sweep also uses the actual native query-building
arithmetic, including the short-movement extension and zero-motion handling.
36 executed endpoint captures and32 controlled support decisions match.

A skateable surface transitions to grounded skating even if the skater is
moving upward; a non-skateable source normalY>=3278 takes the ceiling/bounce
branch. Fourteen executed branch captures match. The browser shares its
existing landing score/sound path, converts the contacted root to wheel
support, and rejects upward underside hits against skateable geometry.
Tests cover a60-degree seam retaining contact/speed, near/distant/missing
support, forbidden tags, an upward ramp exit and platform underside safety.
Marseille charged wallies/score/audio and School II bell integration pass.

The full suite exposed a nearer non-colliding bell decoration being mistaken
for skateable support. The actual cached-line gate8008b674..8008b6a8 excludes
surface class1 and, for ordinary queries, trigger-only classes2/3. Twenty
executed cases now verify this rule, including actual InitLine resetting
RecordTriggerZoneHits to0. Wallride entry/front/support queries apply the
filter, including the wheel-height landing fallback; command-point detection
retains the raw polygons. All five physical
bell approaches pass again without weakening their trigger requirements.
Other physics/query owners still need a separate shared face-policy audit.

The retail executable's Face_WallRide check after the support query is
explicit: the earlier supplied demo decompile omits that check. The retail
branch is authoritative here. Collision inputs for the branch probe remain
controlled; native scene intersection, broad phase, face visibility mapping,
contact/root seating, reflected impulse and landing labels are not fully
reproduced by these kernel captures. Runtime substep geometry is quantized
at the source-unit boundary; it is not the original whole30Hz owner or its
smoothed Up/matrix/acceleration scheduler.

CPU evidence in wallride-cpu-0.2.95.json compares15,360 steps/version on eight
actual Marseille routes against.94. All unrelated coasting/carving/free-air
trajectories match byte-for-byte. Median wallride route costs are approximately
0.0476ms and0.0316ms per step in the two stances, versus0.0502ms and0.0311ms
for.94 in this run;
route-average timing is noisy and excludes renderer/GPU work. It is not FPS
or a claimed performance improvement. No GPU resource or render pass is added.
Live browser/controller acceptance, native fall-line turning, quarter-normal
orientation, full collision/exit/bail priority and wallie parity remain open.

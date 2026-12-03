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

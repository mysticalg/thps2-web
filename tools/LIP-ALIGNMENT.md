# Lip pose placement

The port used ordinary wheel-contact placement for lip poses. Retail opcode73
already assigns the model root to `rail position + 30 * Up`, retains the
incoming Front/Up frame, zeros horizontal velocity and reverses vertical
velocity. Adding the ordinary 34.32-unit wheel-to-root translation a second
time displaced the pose from the coping.

`probe_retail_lip_transform.py` executes `UpdateScript` at
`0x80021788..0x80021804`, including its original vector multiply/add routines.
Only the rail trigger callback is stubbed. Four controlled vector cases and
the executable hash are recorded in `tests/retail-lip-transform-evidence.json`.
This supplements the existing 96 script and 750 admission boundary captures;
it is not a full retail game/render capture. The demo `PHYSICS.cpp`
`StartHandPlant` corroborates the retained incoming frame, but its hardcoded
handplant placement differs from the retail bytecode and is not substituted.

The renderer now uses the lip root directly, retains the air guide's facing
reference after capture, and immediately uses the retained lip surface frame.
The generic vertical orientation also checks projection length **before**
normalizing: `sin(pi)` noise previously became a full sideways facing vector
on an exactly vertical wall.

On exit, the browser's wheel-based solver converts back to wheel coordinates
and keeps a small bowl-side clearance. A short visual offset decay hides that
solver correction. This clearance/decay is a browser adaptation, not a claim
of matching retail collision. Native poses and script transitions are retained.

Checks cover the executed root transform; exact vertical frames; the source
axle-stall truck line along coping; Rock n Roll across coping; six source
handplant contact poses, each across four headings and two stances; real
Marseille guide entry; all twelve lip scripts holding and exiting on actual
coping. Live GPU/controller playtesting remains separate.

# Bowl controls and selected kick sound: 0.2.108

Held forward/aim can roll through connected bowl faces when the approach is
sufficiently uphill. Wheel contact follows the shared edge, transporting
remaining motion and velocity onto the next face without a hop or outward
impulse. Unconnected ledges retain airborne movement. Jump/crouch disables
automatic roll-in/out; a short ollie intent window survives brief touchdowns.

Grounded descending acceleration blends up to 1.8 times the base gravity
along the slope. This is requested arcade tuning, not a recovered native
constant. Braking disables the additional pump. Kicking is disabled above
60 degrees; 720 rollback keeps its signed velocity on steep faces, preventing
held uphill aim from repeatedly redirecting downhill motion uphill.

Active inward grind overbalance can drop into an adjacent descending ramp.
It requires a real transition touching the coping and preserves combo state.
Outward or neutral overbalance retains the existing bail behavior. Native
balance arithmetic and random input are unchanged.

The 720 camera keeps a compass direction, smooths height and preset changes,
and anticipates obstacles before retracting along its viewing boom. Right
stick yaw/pitch and the high/follow preset are remembered across respawns,
maps and visits. Traditional camera recentering remains unchanged.

The user selected preview B for kicking: original global skate2 alias 7.
The recovered native kick remains alias 34 in the source manifest. Runtime
push binding uses B at the existing kick mix level, with 0.0001 second linear
fades at each end in output time, independent of sample playback pitch.

## Verification and limits

Tests exercise actual Marseille geometry, both control profiles, multiple
simulation rates, jump priority, shared-edge contact, descent acceleration,
steep-wall rollback, inward/outward grind balance, actual game camera flows,
saved camera preferences and audio gain scheduling at two playback pitches.
Replay snapshots now retain the supporting face and ollie intent state.

See bowl-controls-cpu-0.2.108.json and benchmark_bowl_controls.mjs for a CPU
comparison using the same sampled trajectories. This excludes GPU rendering,
shadows, texture uploads, audio and network costs. Camera obstruction can
still require a close boom retraction; this is not a claim that every camera
edge case is resolved. No physical controller or GPU FPS verification is
implied. The broader decompile, HD asset and gameplay goal remains open.

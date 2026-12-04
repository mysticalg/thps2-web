# Retail wallride exit evidence

probe_retail_wallride_exit.py executes ChangePhysicsState80011504..8001174c
against the same pinned retail executable used by the existing air-frame probe.
The864 cases in retail-wallride-exit-evidence.json vary six frames, six animation
indices, six flag words and four old/new-state pairs. Original vector negation,
state counters and matrix reconstruction execute. No scene, animation scheduler,
collision query or renderer is emulated.

For5->1, Front is preserved. When(animation==35) XOR(flags&2!=0) is true,
Right becomes oldUp and Up becomes negative oldRight. Otherwise Right becomes
negative oldUp and Up becomes oldRight. Only flag bit2 matters. Control exits
5->0 and5->2 do not perform this remap;1->1 retains the frame. Matrix stores
and previous/current state values were checked across all864 captures.

The supplied demo awards Wallride here; the retail routine has no such award
call. This does not prove absence of that award elsewhere. Existing browser
scoring must remain until its retail caller is recovered separately.

## Integrated in0.2.128

Ordinary wallride-to-air exits now adopt the native integer frame directly,
clearing stale interpolation targets without normalizing it back from a float
quaternion. The postphysics wrapper preserves that adopted frame. Converting
the wallride body root to wheel physics along the transferred Up keeps the
visible root fixed. The actual selected clip35/36 and mirrored stance choose
which sign branch applies. Existing wallie velocity/impulse behavior is retained.

Landing, grind-transfer and bail callers bypass this ordinary-air transfer;
their existing owners remain. Their complete native transition ordering is
not claimed by this change. Existing Wallride award and SFX are retained.
Ordinary non-wallride air and ground behavior are unchanged by this kernel.

The four new tests compare all864 executed frames, verify clearing a partial
native-air tick, check root/frame/replay on both wall sides, directions,
stances and controls, and check non-air exits. Actual game wallride/audio/
award/wallie/rail and peer orientation checks pass targeted testing.
The bounded Marseille rail audit retains624/624 catches on the requested chain.

The15360-step/version paired CPU report records byte-identical sampled coast,
carve and free-air trajectories against127. Wallride median route averages
change0.05894 to0.07546ms and0.04381 to0.04240ms on the recorded FX-8320.
These exclude rendering/camera/skinning/audio/network/GPU, include collision
and trajectory collection, and are not FPS or a speedup claim. Power/load is
uncontrolled. No HD image, shader, light or render pass is added. The geometry
cache signature is refreshed; geometry/objects/statistics remain identical.
Broad native parity, HD/performance and live controller/GPU acceptance remain
incomplete. Reports: wallride-exit-{cpu,rails}-0.2.128.json.

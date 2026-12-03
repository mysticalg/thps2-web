# School II gap commands and bells, 0.2.71

The source TRG contains121 GapPolyHit commands referring to43 retail gap
definitions. export_school_interactions.py preserves node/checksum/target,
linked nodes, bounds, native flags/points/names, original actor positions and
angles, and source hashes.116 command points have original trigger geometry;
five zero-checksum commands are programmatic endpoints needing other scripts.
Keeping a definition does not establish that its ordinary player route works.

The retail executable sets GapTricks to800bc52c. The gap command kernel at
8004cf6c..4d1e8 matches pending target checksums, awards every match, then stores
its outgoing target/type in the first free of20 slots. A full queue clears all
targets and reuses slot0. Unknown types do not create outgoing entries. Bails
and playback skip the command. Flags8 defer the award until grinding; flags64
defer it until a ground manual. Immediate awards use negative points/lock0;
deferred awards use negative points/lock2, avoiding repeat depreciation.
The original gap cue is alias161, volume8192, pitch0; link pulses follow it
(except the native manual-deferred ordering, which is separately retained).

Physics kernel8001eed4..1f0e8 clears pending targets by definition flag:
ground1, ground-manual16, ordinary/guided air32, grind2, wallride4. Bails use
all bits. State3 and states6+ add no mask in this kernel. These are cancellation
bits, not allowed-state bits. The bell definition3450, ROCK THE BELLS!, has
flags0x33 and500 points: it survives wallriding, but is cancelled by ordinary
air, ground, manual or grind. probe_retail_gaps.py executes372 controlled
operations covering all state branches, matching, duplicates, guards, deferred
awards, unknown types and overflow. Award/audio/bookkeeping/pulse calls are
captured boundaries; native collision and the full trigger VM are not run.
JavaScript agrees with every captured slot, deferred pointer and output call.

Each bell has two physical approach pairs. Their endpoints pulse one of five
SetInitialPulses(1)/SendPulse nodes. Those signal original actor nodes
592/594/603/614/623 and pulse counter actor590, whose script runs
C_GOALCOUNTER(0). The local original bell model checksum9db64bf3 exists at
object5 in the School II object library. The game now places those five actors
using original offsets/positions/angles. Successful wallrides signal and hide
each bell once, play the original School bank alias267, and increment the
five-bell objective. Restart restores actors and counters. Exact shatter/glow
particles and native career-mode gating remain adaptations or unfinished.

Contact uses swept original polygons with a bounds rejection before temporary
triangle vectors are allocated. Entry latching avoids repeatedly scheduling a
held contact. Collision distance, native contact ordering, simultaneous polygon
hits and native frame scheduling remain browser approximations. Gap score
entries use original names/points and negative repeat-exempt awards. Hangar's
existing gap adapter also now requests alias161 and uses lock2 for grind gaps;
its full command scheduler is not replaced by the School II engine.

Tests validate all bell pulse graphs, rejection of air/grind attempts, repeated
contact, reset and banking. Short SkaterPhysics routes cross both trigger planes
at all five authored bells using the original walls. A separate actual game-loop
route enters a wallride, scores the gap, plays both cue requests, hides actor592
once and restores it on restart. Resetting position discards pending gap attempts
while retaining bells already completed in the current run. These deterministic approaches start near each
bell; they do not establish a full ordinary controller playthrough.

Roll Call and TC Roof career bookkeeping is connected in0.2.72; see
CAREER-GAPS.md for285 executed operations and remaining native lifecycle limits.
Gym timing, static visibility portals and saved access are connected in0.2.74;
see SCHOOL-ENVIRONMENT.md for executed evidence and limits.
Still missing: programmatic gap endpoints, other actor scripts, remaining secret
mechanisms, dynamic vehicles,
full trigger pulse/condition/visibility support and exact native collision/GTE
parity. Unsupported linked commands are retained and counted by the adapter;
showing a native goal label does not implement those goals. Other maps' gap and
mechanism reconstruction, campaign progression, HD coverage and live GPU FPS
also remain open.

Reproduce:
```
python tools/probe_retail_gaps.py
python tools/export_school_interactions.py
node --test tests/retail-gaps.test.mjs tests/school-rules.test.mjs tests/start-screen.test.mjs
node tools/benchmark_school_rules.mjs
```
The benchmark report is CPU rule-step timing only. It excludes physics, audio,
rendering and GPU and is not a frame-rate result.

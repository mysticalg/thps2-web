# Marseille roll-in contact,0.2.118

A vertical end-of-step floor probe could select a descending ramp before the
wheels reached the coping. It could also skip the near-vertical upper strip
and select a lower triangle that did not share the original deck edge.
Both cases released the skater into free fall despite held roll-in intent.

Held rolling intent now walks the available tangent distance across actual
connected triangle edges, rotating velocity onto each support plane and seating
the wheels there. Subdivided edges and their connected triangle fans are handled.
The walk is bounded to12 faces per physics step. Original vertices/support are
used while still on the old face, so the loose vertical-query barycentric margin
cannot prematurely steal contact. It never activates during an ollie, crouch,
existing jump buffer or committed air. The uphill45-degree roll-out admission
still applies. Disabled scenery and moving-platform faces outside the current
static contact graph use the existing contact owners.

Some native coping/deck borders differ by one or two source units. Only a
flat/steep ramp seam may seat across at most2.5cm horizontally, with less than
1cm vertical difference and nearly parallel borders. Connected fans require
an actual shared edge to that seam; an isolated vertex touch is insufficient.
Genuine gaps and drops are not traversed. This is browser wheel-contact tuning,
not a claim that this solver is a recovered retail kernel.

The previous interior Hermite pass also bulged some originally vertical strips
past vertical while pinning their rims. The Up.Y sign rule then reversed their
horizontal support direction. Near-vertical source planes are now preserved;
curved children retain the native plane as an orientation reference. Other
ramp refinement and source geometry data remain. Version 0.2.118 did not change
the circumference. Version 0.2.119 adds coherent rim/deck/coping/guide/rail
refinement and connected interior contact; see [the geometry notes](BOWL-CIRCUMFERENCE.md).

Coverage derives96 actual source rim edges with flat deck approach support.
Held720 inputs at6/12/24/32m/s and0/+/-0.35rad approaches exercise1152 routes;
each stays grounded, descends and never kicks or enters the air guide. Actual
game initialization and simulated gamepad frames additionally exercise shallow,
curved and raised entries at30/60/120Hz display input cadence, with the browser's
fixed120Hz physics. Existing jump, crouch, wide air, guide return, roll-out angle,
real-gap and disappearing-support checks remain required. These are automated
physics/controller-boundary checks, not physical-controller acceptance.

The bounded published117 comparison was produced with
node tools/benchmark_roll_ins.mjs from the 0.2.118 checkout. Use that checkout
to reproduce the historical receipt; the 0.2.119 geometry comparison is
node tools/benchmark_curved_bowls.mjs from that checkout.
Its receipt reports all routes and process CPU averages separately from loading.
It excludes camera, rendering, audio, skinning, peers and GPU, and does not prove
browser FPS. Browser access remains unavailable in this chat.

On this FX-8320 run, the published117 owner entered free air on804
of1152 routes; the candidate entered air on0, and all1152 descended.
The largest per-step displacement beyond velocity*dt was0.906m
before and0.074m after. The remaining movement allowance includes
the wheel-centre offset rotating around a seam. Candidate process CPU averaged
0.1089ms/step versus0.1160ms/step in the baseline workload.
The paths and grounded/airborne workload differ, so this is a bounded cost report,
not a universal speedup or full-frame comparison. See the machine-readable
[receipt](roll-in-cpu-0.2.118.json).

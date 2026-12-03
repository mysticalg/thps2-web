# Bowl support, gravity and lip frames, 0.2.99

## Physical support and command queries

The retail cached line-query gate8008b674..8008b6a8 admits face class0
for default movement queries; class1 is non-colliding art and classes2/3
are command geometry. The existing20 executed gates in
retail-wallride-surface-evidence.json now govern all movement support,
landing, body-wall and transition queries, not just wallrides.

Hidden class0 faces are retained as physical proxies. Hidden air curtains
remain in the separate guide owner and never become riding floors. Marseille
contains7233 source triangles:4839 class0,1690 class1 and704 command-class
triangles. Of the class0 triangles,693 are hidden, including air curtains.
The raw asset arrays and script polygons are unchanged.

One spatial grid and ray hierarchy cover the union of physical proxies and
visible art. Physical queries select class0; camera obstruction and silhouette
receivers retain visible art. The moving Gonz collider transforms this same
union and rebuilds only its tiny local index. Source object disabling applies
to both physical and visual queries.

The old air fixture at91.8375,4.4183333,6.6833333 stood on scenic mesh109.
Every face of that mesh has class1. A raw-triangle audit found no solid floor
at that X/Z; the nearest class0 triangle is over8.36 world units away.
The two affected air/trick tests now use the actual north bowl approach
(-49.1208333,3.3975,64.05), headingPI, speed30, and require a class0 launch
and return with enough time for the recovered kickflip. A separate regression
requires scenic mesh109 to provide neither a floor nor a landing. Nine
starting-stair tread corners keep their original heights; six now correctly
identify hidden support object37 instead of its visible overlay194.

New York's charged hydrant-ollie integration exposed a distinct adapter bug:
source CheckForTriggers8001e9f4 queries body positions, while the browser
passed wheel-contact positions. The source ground seating uses contact+30*Up
(the demo DoOnGroundPhysics and executed retail lip seating use this value).
The browser wheel skin is.06, or.04 on guides. Command rays now receive the
corresponding body positions; lip/wallride positions are already body roots.
Render-root offsets and pickup wheel sweeps remain separate. Both end points
are captured in their corresponding pre/post simulation frame. The original
integer16-unit backward trigger extension and raw command polygons remain.

## Vert motion and gravity

Near-vertical neutral travel now retains the existing tangent frame instead
of reconstructing a vertical direction from a world-horizontal yaw. Previously,
a sideways board on an exactly vertical face could abruptly point uphill.
Other neutral bank/fakie handling retains its existing guard.

Ground gravity includes the component across the board, as well as the prior
forward component. A sideways stationary board can therefore descend instead
of clinging at a fixed height. The source ground owner projects the entire
6500-unit gravity vector onto support and removes side velocity before adding
acceleration. The browser remains a continuous wheel-contact adaptation with
its existing kick, friction, steering and support transport; this is not an
exact whole-frame native reconstruction.

Reproduce native acceleration captures with
`python tools/probe_retail_ground_gravity.py`. It runs retail
80018c70..80018df4 with controlled contact/item and ride-frame inputs, including
original vector helpers, SDK square root and rescale operations. The80 cases
cover eight slopes and ten velocity/right-frame contexts. Scene collision,
input, friction and integration are excluded. Tests compare actual zero-speed
browser steps on these planes to native in-plane acceleration within four
fixed acceleration units, covering conversion/normal quantization. Additional
70/85/90-degree stationary and fast vertical-contour routes verify descent,
retained support and absence of upward snapping. Steering-only angle checks
subtract explicit gravity before measuring the unchanged steering bound.

## 720 surface directions

720 movement previously lifted a horizontal direction onto a slope by dividing
its uphill component by normal.Y. Close to vert this amplified a small inward
stick component into an almost straight-up motion. Rendering projected a
different vector, so the visible facing could disagree with actual travel.
720 now rotates the compass direction into the supported plane, preserving
its angle between along-coping and uphill components. The same surface frame
is used for presentation. This is the requested custom720 control adaptation,
not an assertion that original THPS2 had absolute-stick controls.

Rail entry captures Front as well as Up, including the control mode. Lip
admission consumes that actual facing, and the held pose retains it. Tiny
stick angles on exact vert no longer normalize a nearly-zero projected vector
into a sideways pose. Existing source guide-facing/spin frames remain separate.
New tests cover25 slope/direction pairs through90 degrees, tiny-angle vertical
lip admission/presentation, and both profiles on stationary/fast vert routes.

## Lip frames

A reproduced Rowley case performs two valid airborne fakie switches and then
catches a Ho Ho Handplant. The physics frame returns to its original facing,
but the unfinished visual fakie turn used to continue inside the stationary
lip hold, rotating the posed skater below the coping. Lip entry now clears that
visual turn and the ordinary stance-switch animation. Retail opcode73 preserves
the captured Up/Front frame; its existing4 executed transform cases remain.
The new actual-game regression fails without the reset and passes with it,
checking the held quaternion and precise animated mesh bounds over40 frames.

All12 lip scripts are also exercised for Hawk and Rowley in Traditional and
720 modes at the north coping:
hold above the rail, release inside, then continue180 physics ticks onto solid
support without going under the map. This expands coverage but does not prove
every park edge, approach or skater is fixed. The user identified a simple approach in720 mode; its exact location/input
trajectory has not been recovered, so another lip-clipping cause may remain.

## Performance checks and limits

`node tools/benchmark_bowl_collision.mjs` compares published0.2.98 against the
candidate over72 actual Marseille transition contexts,17280 measured120Hz
steps per version, alternating order after warmup. The JSON records source
hashes, CPU, Node version, per-route timing, support, bail and direction-change
data. These are CPU route averages, not peak latency, rendered FPS or GPU
measurements. Routes can change surface or leave support and are not native
trajectory replays. The benchmark excludes scene construction, camera,
skinning/shadows, audio, networking and GPU. Power state is uncontrolled.

Existing camera-ray and silhouette geometry goldens remain regression checks.
No HD artwork or texture allocation is added by this release. Browser/GPU
FPS, physical-controller feel and full native parity remain unverified; the
broader decompile, remaining HD assets, gameplay, actors, SFX, career and
other missing behavior remain active work.

Recorded paired72-route CPU medians were0.05068ms/step before and0.05671ms
with this change; p95 route averages0.09487→0.09186ms, worst0.15053→0.11699ms.
Both versions had zero bails. Grounded steps16203→16655 and airborne
steps1077→625. These bounded starts do not establish correctness for every
carve or faster rendering. Dedicated720 normal/fakie approaches, both neutral
and held point input, also reach the original guide and return to class0
support. No new HD textures, shadow passes or render resources are introduced.

## 0.2.100 Shallow coping release and facing

probe_retail_coping_air.py executes80018abc..80018ae4 against the same retail
executable.180 combinations establish frontDot<0, Y-down velocityY<=0,
0<upDot<3000 for the sharp skateable-normal branch. This does not capture the
contact queries, dot construction or other branches. The browser adapter
quantizes these dots and retains its existing curved-ramp release; replacing
that release outright regressed Hangar gap2709.

Guide entry computes its yaw origin from actual projected Front, preserving
diagonal facing in720 and Traditional frames. Earlier seam tests incorrectly
required yaw origin=PI; they now require stable captured entry origin through
seams. The real Marseille boundary fixture seeds a just-airborne approach, not
a complete controller approach. A separate ramp/deck fixture tests low wide
flight and landing in both profiles. Large curved guide bends and full retail
AirSnap ownership still require further investigation.

# Marseille curves, lip admission and momentum, 0.2.116

Marseille now refines487 of489 matched ramp triangles once, using shared
Hermite edge midpoints derived from the connected support normals. This adds
curvature to the positions, rather than merely smoothing the lighting. New
vertices move at most0.12m and at most8% of adjacent triangle altitude; this
avoids folded skinny triangles. Shared edge positions are cached. Source
vertices, perimeter/coping chords, stairs, sharp creases, invisible air guides,
original rails, trigger and goal geometry retain their authored coordinates.
The visible ramp and physical/camera/shadow collision use the same refinement.
This is a requested browser geometry adaptation, not recovered disc geometry.

The full source render mesh changes5836 to7297 triangles (+25.0%); collision
changes7233 to8694 (+20.2%). Texture UVs and baked vertex colours interpolate
within their original cells. Flags, object identities and original source
normal classifications survive subdivision. Refinement runs once at loading;
there is no per-frame tessellation, new material or additional drawing pass.
Only Marseille is enabled so far. The perimeter itself is still the original
coping polygon: this pass rounds the interior transition panels.

Lip catches previously used the ordinary grind's80ms airborne delay and could
also consume a rail before its approach became lip-eligible. TrickSequences
now previews the same buffered request without mutation before movement.
Requested lips may test the coping while grounded/rising on an active ramp
approach; failed native admission waits instead of becoming an ordinary grind.
Flat-body, along-rail and outside approaches retain ordinary grind admission,
even with a recent ramp contact. The original750-case
HandleStickToRail eligibility thresholds, one-second input expiry, Special
requirements and the twelve original pose/hold/exit scripts remain in use.
Subdivided faces use their original plane for native admission classification.

Traditional's render Front previously projected a horizontal heading onto the
ramp, while ground travel lifted that heading onto its tangent plane. On a
diagonal steep face those could point in very different directions. The body
frame now explicitly uses the same bearing as supported travel. The native
incoming-Front projection helper remains the default for recovered frame
comparisons; browser world-bearing input selects the lifted convention.
Exact vert and720 keep their existing frame conventions. Air spins still use the retained native
frame; ordinary rail admission is unchanged.

A rolling ground ollie on support with Up.Y>=0.5 adds0.4–0.8m/s horizontally,
according to charge. It keeps travel direction, including fakie, and caps
rolling energy at the existing38m/s ceiling before the native vertical jump
impulse. It requires existing horizontal movement above1m/s. Airborne button
holding, late guide boosts, rail jumps and wallride jumps do not stack this
gain. Native jump/stat/gravity integer kernels remain separately tested.

The existing downhill pump increases from1.8 to2.25 times ground gravity on
a full descent. Its slope blend, brake exclusion, ordinary uphill work,
sideways low-speed slip and38m/s ceiling remain. This is requested arcade
tuning, not a native decompilation claim.

Verification includes circular-section error reduction, no inverted children,
matching render/collision vertices, unchanged non-ramp faces and native normal
metadata. Actual-game/controller-boundary tests cover axle stalls and rock n
rolls at8/18/28m/s and-0.2/0/+0.2 radians in both profiles (36 approaches), as
well as original lip scripts/poses and returns. Repeated flat ollies and full
downhill speed are checked at30/60/120Hz. These tests use real assets/physics
and stub DOM/WebGL/audio boundaries; physical-controller feel and rendered
GPU FPS remain unverified. The broader goal stays active.

Run `node tools/benchmark_rounded_bowls.mjs` for the bounded CPU receipt.

On this FX-8320 host,32 actual Marseille start/mode/speed contexts with three
alternating-order passes (23040 measured120Hz steps per version) had median
process CPU0.0667ms/step in both versions. The p95 route-average was0.1917ms
before and0.1333ms after. Geometry construction took201ms once. These exclude
GPU, drawing, camera, textures, skinning, sound and peers; paths diverge and
the report records airborne/bail outcomes. They establish a bounded workload,
not universal speedups or device FPS. Nonflat shared ramp edges below60 degrees
average14.31 to7.58 degrees (p9531.57 to24.12); hard creases/boundaries are
excluded. Circular-section tests independently check the positional rounding.

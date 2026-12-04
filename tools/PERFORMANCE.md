# Rendering performance,0.2.61

## Native wallride surface orientation, 0.2.126

No new graphics resource or pass; all132 HD GPU images remain unchanged.
The paired15,360-step CPU check retains byte-identical sampled coast/carve/
free-air trajectories. Final wallride median route averages change0.06067
to0.08148ms and0.04370 to0.04553ms per step; development samples varied up
to0.5490ms. These include collision/trajectory collection and
excluding renderer, camera, skinning, shadows, audio, peers and GPU. These
short uncontrolled-power samples are not whole-frame FPS or a speedup claim.
SURFACE-ORIENTATION.md records exact source scope and checks. Live browser
access was unavailable; actual GPU FPS and controller acceptance remain open.

## Native wallride steering, 0.2.125

Recovered fall-line steering adds no graphics resources or pass. The bounded
paired CPU audit retains byte-identical coast/carve/free-air trajectories;
wallride route averages change from about 0.0603 to 0.0621ms and 0.0383 to
0.0370ms per step on the recorded FX-8320. These include collision/trajectory
collection and exclude the renderer, camera, skinning, audio, peers and GPU.
They do not establish whole-frame FPS or peak latency. See
WALLRIDE-FALL-LINE.md and wallride-fall-line-cpu-0.2.125.json for source scope
and unverified live performance. The 132-image HD distribution is unchanged.

## Four remaining parks HD admission, 0.2.124

All 99 planned park atlases are admitted. The new four-park pack adds 27
unchanged imagegen sheets and 391 registered region rows. Static world batches
fall from 76 to 32 in Bullring, 68 to 49 in Chopper Drop, 164 to 93 in Roswell
and 123 to 43 in Skate Heaven. Compressed/source-PNG mip estimates are 16.32,
14.34, 26.76 and 14.42 MiB respectively; equivalent uncompressed HD estimates
are 64.22, 56.25, 104.59 and 56.33 MiB. HD still costs more than original art.

Real asynchronous BC7/ETC2 game loading and Original selection pass for all
four parks; all 99 additional atlases pass the compact RGB worker regression.
Full mip/pinned decoder quality evidence and the audit exclusions are in
REMAINING-PARKS-HD.md and render-asset-budget-0.2.124.json. No new render pass
or worker pool is added. These are format, CPU and static budget checks; real
GPU FPS and physical controller acceptance remain unverified.

## Warehouse HD admission,0.2.123

Six unchanged imagegen atlases complete90 Warehouse world/object texture paths
while retaining26 new source masks and10 functional-colour bindings. Static
world batches134 to67; estimated BC7-or-source-PNG mips7.62 to18.61MiB versus
72.49MiB with uncompressed HD. Estimated transfer5.28 to16.23MiB. The audit
excludes characters, dynamic prototypes, separate skies, shadows, framebuffers
and driver overhead. Added detail has resource cost; no GPU FPS gain is claimed.
See WAREHOUSE-HD.md and render-asset-budget-0.2.123.json.

All105 current albedos/skies have compressed derivatives. Distribution totals
are186.99MiB KTX2 and210.88MiB BC7 mips versus842.43MiB RGBA8, not concurrent
resident memory. The unchanged40dB gate and pinned decoder comparisons pass.
Actual async Warehouse loading works in BC7/ETC2 with original masks and no
fallback; ASTC/S3TC checks pass too. A regression tests all72 admitted park
atlases in compact RGB formats, including DXT1 mip-block colour compatibility.
Live browser/GPU/controller acceptance remains unverified.

## Skatestreet HD admission,0.2.122

All139 Skatestreet world/object source paths resolve after nine unchanged
imagegen atlases are admitted with original masks and functional colours.
Static visible-world batches145 to68; estimated BC7-or-source-PNG mips12.12
to28.72MiB, while equivalent RGBA8 HD would use112.54MiB. Estimated transfer
9.95 to26.44MiB. Dynamic prototypes, skaters, separate skies, framebuffers,
shadows and driver allocations remain outside these figures. This adds detail
and resource cost; it is not a measured GPU FPS improvement. See
SKATESTREET-HD.md and render-asset-budget-0.2.122.json for scope and evidence.

The complete99-image HD/sky distribution now has175.86MiB KTX2 transfer and
198.83MiB BC7 mips versus794.29MiB RGBA8. These are distribution totals, not
concurrent resident memory. The nine new files pass the unchanged40dB RGB
quality gate, full BC7/RGBA pinned-decoder comparisons and actual async game
loading in BC7/ETC2 with no PNG fallback. The source-mask and two-worker
policies remain. Browser/GPU/controller acceptance remains unverified.

The repeatable workload uses original Marseille collision, an animated Hawk
mesh, grounded/high-air projections, and short/wide camera rays. It compares
the published0.2.60 Git object against the candidate in one Node process,
alternating order with40 warmup pairs and60 recorded pairs. Reproduce with:

```
node tools/compare_render_cpu.mjs tools/performance-evidence-0.2.61.json
node --test tests/render-geometry.test.mjs tests/park-batches.test.mjs
```

The baseline Git object must exist locally. The JSON records hardware,
instrumentation, source hashes, medians and p95. This is CPU geometry evidence,
not browser/GPU frame-rate proof; power state was not controlled. Recorded
paired medians on the same AMD FX-8320 machine:

| Workload |0.2.60|0.2.61|
|---|---:|---:|
| Ground silhouette, ms/update |3.96|0.76|
| High-air silhouette, ms/update |10.69|1.41|
| Near camera, ms/ray |0.038|0.011|
| Wide air camera, ms/ray |1.079|0.013|

Camera queries use a static3D hierarchy and retain source camera flags and
dynamic object disabling. Shadow receivers are filtered by a conservative
light-space beam, including perspective coordinates for point lights.
Numeric coordinate caches verify collisions and reuse transformed vertices
and source UVs. Frozen reference fixtures from0.2.60 verify192 real-map rays
and exact float32 position/UV hashes for five animated silhouettes, including
high air, sloping bowls, point lights and mirrored stance.

Opaque HD atlas sections now batch through per-vertex UV rectangles. Marseille
static groups drop181→67 with all triangles, colours and UVs unchanged.
Cutouts, blend data and emissive lamp material remain separate. Skaters use
their actual posed silhouette once, without also drawing every body part into
all six faces of a nearby lamp shadow map.

Rendering and shadows can be changed independently at startup or while paused.
Auto targets60FPS by lowering drawing-buffer scale after sustained slow frames;
it preserves HD source textures and120Hz physics. High fixes quality, and
Performance caps pixel density and filtering. Animated skater shadows are the
default; park shadow maps are opt-in. Park maps use1024/256 resolution at10Hz
in Auto, or2048/512 at display cadence in High. Lighting brightness is retained
when shadow maps are disabled. Auto/Performance bound active point lights to
the four nearest; all lamp glows remain visible, with brighter night fill.

The optional FPS counter reports actual requestAnimationFrame intervals,
including visible hitches, p95 frame time and submitted draw calls. Paused or
hidden samples do not drive adaptation. `?perf=1` enables it, and
`window.game.performance()` returns CPU submission, frame and rendering data.
CPU submission and draw calls do not substitute for GPU timer measurements.
Browser automation is unavailable in this chat, so live GPU/physical-controller
acceptance remains open. No60FPS guarantee is inferred from these CPU tests.

The source `MECH.cpp::DoShadowCheck` and `VIDEO.cpp` cache ground-shadow support
and project models relative to a receiver plane; the browser keeps a detailed
animated mesh silhouette and curved-surface clipping instead. Neither the
modern silhouette nor the GPU lighting is claimed as exact retail rendering.

## Lamp coverage correction

All twelve old point sources were centered inside opaque lamp heads. Actual
collision rays hit their own fixture about0.60m below the source. Enabling
the nearest shadow map could therefore occlude the lamp itself as a skater
approached. Emitters now sit0.15m below each head's lower bound; visible bulb
glows retain the original location. All twelve downward paths clear their
fixture in geometry tests. Power rises70→220, range38→52m and nighttime
hemisphere fill0.22→0.48, retaining the original daylight endpoint.


## Character resource lifetime (0.2.64)

Local selection, remote changes, peer departures, stale asynchronous selections
and failed texture loads now release their character materials and textures
when the final mesh using them is removed. In-flight character builds retain
their resources. Shared HD sheets and source alpha masks stay alive while a
local body, remote body or park material still needs them. Material depth and
distance variants are released too. CPU model/rig JSON remains cached for quick
reselection; disposed textures can load again normally.

The actual game-loop test cycles all twelve characters and returns to the
initial number of live cached textures, then verifies a shared local/remote
Hawk body retains its sheet until the peer leaves. Existing failure, retry and
out-of-order selection cases pass. A separate test checks shared park texture
retention, alpha-mask disposal and repeated-release safety. These are lifecycle
checks with stubbed WebGL, not measured GPU memory or FPS. No per-frame cache
scan was added. Debug performance snapshots expose cachedTextures and
characterMaterials alongside the renderer's uploaded texture count.


## Asset and queue budget (0.2.65)

Run node tools/audit_park_render_assets.mjs to reproduce the recorded static
asset budget and bounded CPU benchmark. It compares the0.2.64 registry with
sheets06–08 admitted. For visible Hangar level geometry, batched groups77→71
(from130 source groups), PNG transfer estimate16.38→23.20MiB and estimated
RGBA8 GPU texture storage with full mipmaps40.71→64.64MiB. This excludes
skaters, dynamic object prototypes, skies, shadows, framebuffers and driver
costs, and is not a measured GPU allocation. Textures shared by materials are
counted once. Final generated PNGs remain unchanged; GPU compression is open.

The50-entry scoring queue, including score refresh every tick and labels every
second tick, measured about0.005ms median /0.008ms p95 per tick on the recorded
AMD FX-8320 CPU in Node. It groups runs in linear time and caps the queue at50.
The report records Node/CPU and all twelve maps. These are CPU/asset estimates;
actual browser FPS, stutters, visual appearance and controller feel remain
unverified with local browser access unavailable.


## School II and compression experiment (0.2.66)

The new audit accepts explicit newly admitted sheet filenames as argument3:
node tools/audit_park_render_assets.mjs tools/render-asset-budget-0.2.66.json school-ii-hd-01.png,school-ii-hd-02.png,school-ii-hd-03.png,school-ii-hd-04.png

For static visible School II geometry, source groups247; previous batching246;
new batching192. PNG transfer estimate22.94→34.60MiB; estimated RGBA8 GPU mips
58.71→89.84MiB. Skaters, dynamic prototypes, skies, shadows, framebuffers and
driver allocations remain excluded. These estimates do not prove GPU FPS.
The independent compressed-format experiment and its4x memory opportunity,
dimension alignment, decoder parity and remaining renderer work are recorded
in GPU-TEXTURE-COMPRESSION.md, not enabled as runtime graphics in this release.

## Runtime compressed HD textures (0.2.67)

All 39 current HD park/skater albedos now have automatic KTX2 loading with two
workers and PNG fallback. Use `compression=png` for comparison.
Pack BC7 mip budget: 78.33 MiB versus 312.90 MiB RGBA8.
Static visible Marseille BC7 plus remaining PNG estimate: 30.37 versus
120.18 MiB. Hangar: 16.74 versus 64.64 MiB; School II: 23.98 versus 89.84 MiB.
These level estimates exclude skaters, dynamic prototypes, skies, shadows,
framebuffers and driver overhead. See render-asset-budget-0.2.67.json.
All 330 tests pass, including actual decoding, fallback/disposal, game startup,
character replacement, atlas insets and an instrumented Three upload trace.
Browser access is unavailable; actual GPU FPS and live appearance remain
unverified. These are CPU/format/API checks and calculated asset budgets.

## School II sheets05–08 (0.2.69)

Four additional unchanged imagegen PNGs supply64 more source paths. Every new
albedo also has an aligned KTX2 fallback pair. The pinned worker decodes all43
current compressed albedos; source masks remain original PNGs. Static visible
School II batching groups fall192→142 with identical source geometry. Images
fall155→105. Estimated BC7-plus-PNG mips rise23.98→31.18MiB; PNG/RGBA8 mips
would rise89.84→120.99MiB. Compressed-or-PNG transfer estimate20.07→27.77MiB.
See render-asset-budget-0.2.69.json. Skaters, dynamic prototypes, skies, shadows,
framebuffers and driver overhead are excluded from level budgets.

Pack-wide43-image totals:72.29MiB KTX2 transfer,86.36MiB BC7 mips,345.00MiB
RGBA8 mips. The four new images have RGB PSNR43.31–45.00dB against aligned
sources; decoded emblem/mural/gate samples were inspected. Originals are
unchanged. These figures do not establish actual GPU FPS, driver uploads,
whole-game resident memory or live visual acceptance.

## Collectible resource sharing (0.2.70)

Recovered pickups share geometry/materials by original model type instead of
building fresh buffers/materials per placed copy. Halos share one geometry and
two materials. Swept collection reuses the existing frame endpoints and performs
scalar math, avoiding per-item temporary vectors. Game-loop tests assert actual
geometry/material identity across repeated pickups. No new shadow passes or HD
albedo files are introduced. Actual browser draw/frame costs remain unverified;
this resource sharing is not a measured FPS claim.

## School II rules (0.2.71)

The121-command gap adapter rejects distant bounds before allocating triangle
query vectors. CPU-only sampling at a held spawn point and a bell contact on
the recorded FX-8320 measured about0.009/0.011ms median per rule step, with
0.010/0.014ms sampled p95. A regression process was running concurrently.
This measures rule stepping only, not whole-game CPU/GPU FPS or driver behavior.
See school-rules-cpu-0.2.71.json and benchmark_school_rules.mjs. Five original
bell actors add60 source triangles. Particle shatter and full native contact
ordering remain incomplete; actual rendering/performance acceptance is open.

## School II sheets09–14 (0.2.73)

Six unchanged imagegen sheets complete registration for221 combined School II
level/object texture paths. Five additional exact-image aliases in other parks
are also covered:90 new registrations in total. Static visible level batching
groups fall142→99 and referenced images105→65. Estimated BC7-plus-PNG mip
storage rises31.18→42.72MiB; RGBA8 would rise120.99→168.45MiB. The greater
HD coverage adds memory despite compression. Compressed-or-PNG transfer rises
27.77→38.86MiB. See render-asset-budget-0.2.73.json. These level budgets exclude
skaters, dynamic object prototypes, skies, shadows, framebuffers and driver
overhead. Fewer batching groups do not establish actual WebGL draw calls/FPS.

The full49-image pack totals83.46MiB KTX2 transfer,98.41MiB BC7 mips, versus
393.14MiB RGBA8. These are pack totals, not all simultaneously resident. The six
new files retain42.70–49.21dB RGB PSNR against their aligned source. Decoded12
and14 samples were inspected; generated originals remain byte-identical.
The real pinned worker regression covers all49 compressed albedos. Actual
browser GPU frame rate, driver uploads, appearance and controller acceptance
remain unverified; local browser access is unavailable in this chat.

## School II visibility and clocks (0.2.74)

Ten shared visibility cohorts preserve all9732 visible-source triangles while
supporting room culling and the gym doorway. All-state static groups rise99 to
155, but initial visible candidates are89 (8195 triangles); opening the gym
gives92 (8255 triangles). This is a static audit of the relevant states, not
driver draw counts or GPU FPS. Source meshes and texture residency are unchanged;
hidden geometry still owns its buffers/textures. Clock stepping uses30Hz ticks.
Active contact arrays are cached by visibility revision, avoiding per-gap array
allocation on every120Hz physics step.

Paired single-process rule-step CPU measurements on the recorded FX-8320:
spawn median0.0088ms before/0.0141ms with environment; bell-contact median
0.0105/0.0153ms. Sampled p95 with environment0.0218/0.0271ms. See
school-environment-cpu-0.2.74.json and benchmark_school_environment.mjs for
method, scenarios and exclusions. Added rules have a small CPU cost; these
numbers do not measure full physics, animation, audio, rendering or GPU. No
new HD textures, render targets or shadow passes are introduced. Actual live
browser/controller appearance and FPS during airs or wide views remain open.

## Gonz platform (0.2.75)

The actor reuses existing School II HD atlas assets and adds36 original
collision triangles. Only its small child grid/ray hierarchy rebuilds when
native angles change; the park's static grid/index stay intact. Distant
physics queries reject the child's XZ bounds before building a candidate set.
Unchanged poses skip updates. The falling motion runs once per activation;
restart restores it. No new HD files, shadow passes or render targets are added.

Paired real-School spawn physics on the recorded FX-8320 measured medians
0.02198ms without and0.02164ms with the distant idle collider, with sampled
p95 batch averages0.03372/0.03239ms. These similar values do not establish an
improvement. Source motion plus changed-pose collision updates averaged
0.02007ms per30Hz tick (median of180-tick batches); sampled p95 batch average
0.04669ms. See benchmark_gonz_platform.mjs and gonz-platform-cpu-0.2.75.json.
These component CPU samples exclude rendering, animation, audio, driver/GPU
work, GTE and peak frame latency. Actual live GPU FPS/memory and controller
acceptance remain unverified.

## Additional park gap rules (0.2.76)

Eight more retail parks add source gap scoring without any new texture, GPU
geometry, shadow pass, light or render target. Each park loads only its own
graph (about7–78KiB for the active profiles). The eight assets total430594bytes.
The extra polygon query store keeps4246 referenced trigger triangles instead
of copying all64168 exported collision faces. Physics retains its unchanged
world mesh/index. Distant bounds reject before ray/triangle temporaries.

CPU-only rule stepping at each exported first restarter measured medians
0.00298–0.01491ms per120Hz step on the recorded FX-8320. These are24 batches
of500 steps per park, with4 warm batches omitted. See benchmark_park_gaps.mjs
and park-gap-cpu-0.2.76.json. Source contact ordering, physics, animation,
audio, rendering, native scheduling, driver/GPU work and peak frame latency
are excluded. Actual live GPU FPS/memory and controller acceptance remain open.

## New York subway access (0.2.77)

The source token access adapter adds1997bytes only in NY, a30Hz script counter,
and three static render cohorts (two barriers and the remaining park).
HD static groups232→233 retain all triangles. The original390 gap-query
triangles stay unchanged: neither barrier is a gap polygon. No additional
textures, actors, GPU buffers for new geometry, lights or shadow passes.

At the exported spawn, rule-step CPU medians are0.00732ms baseline,
0.00829ms locked and0.00883ms unlocked, per120Hz step on the recorded FX-8320.
See benchmark_ny_subway.mjs and ny-subway-cpu-0.2.77.json. The24 batches of1000
steps omit4 warm batches. These are batch averages, excluding physics, animation,
audio, rendering, native scheduling, GPU/driver memory, actual FPS and peak
frame latency. Candidate draw groups are not measured GPU draw calls.

## New York hydrants (0.2.78)

The map-only script asset is6226bytes. Only18 original contact triangles are
added to the extra query store (390→408). Existing geometry/texture state is
reused. No new texture, light, geometry triangle or shadow pass. Cohorts retain
batching:233→242 candidate HD groups, initial visible230 /all-open239,8508
unchanged render triangles. Newly bound existing WAVs add47296bytes fetched
and94416 decoded float bytes; three voices share the same water buffer.

CPU rule-step medians at source spawn: subway-only0.00769ms, closed0.01416ms,
all-open0.01483ms per120Hz step.24 batches of1000 with4 warm batches omitted.
See benchmark_ny_hydrants.mjs and ny-hydrants-cpu-0.2.78.json. Excludes physics,
animation, actual audio graph/rendering, native scene scheduling, driver/GPU,
FPS and peak frame latency. Three spatial radial envelopes update at source
interval20 on the30Hz clock, and their voices stop on reset. Native stereo,
SPU envelopes and real GPU FPS/controller acceptance remain open.

## Ordinary free flight and trigger lookback (0.2.79)

No new texture, geometry, light, render target or shadow pass. The trigger
segment is computed once per rule step; native zero movement skips its queries.
The free-flight interpolation uses scalar arithmetic without a new query store.
Original Marseille CPU replay:24 runs of480 fixed120Hz physics/rule steps,
4 warm runs omitted, two full semantic ollies per run,11520 total steps of
which3840 airborne. Median0.03264ms per step, worst batch average0.05140ms.
See benchmark_free_air.mjs /free-air-cpu-0.2.79.json. Uses the original7233
collision faces and492 gap polygons. No guided steps occur in this replay.
Excludes camera, skinning, actual audio, scores/UI, network, replay encoding,
native scene scheduling, rendering, driver/GPU, peak frame latency and actual
FPS. Existing bowl/guide regression checks do not establish live GPU performance.

## New York HD,0.2.80

See NY-HD.md and ny-hd-batching-280.json: current visibility-aware static
world batches242→193, unchanged8508 triangles. World BC7-or-PNG mip estimate
6.42→13.62MiB (updated RGBA8 49.55MiB). This is a budget and decoder check,
not measured browser FPS; more detailed art increases memory and transfer.

## Character stats,0.2.81

`node tools/benchmark_character_stats.mjs` compares0.2.80 with the candidate
in24 alternating pairs,4 warm pairs omitted. Source Marseille Tony route,
11520 identical position/velocity/grounded samples;3840 airborne,0 guided.
Median CPU physics/trace cost per120Hz step:
baseline0.01970ms, candidate0.01908ms.
Worst measured batch averages:baseline0.02380ms,
candidate0.02891ms. Power state is uncontrolled;
this does not establish an FPS improvement or peak frame latency. Excludes
rules, rendering/camera/animation/audio/network/GPU. No new graphics resources.
Hashes, method and hardware are in character-stats-cpu-0.2.81.json.

## Guided Hangtime/lip stats,0.2.82

`node tools/benchmark_hangtime.mjs` compares52 paired actual Marseille
north-bowl approaches against0.2.81, alternating order after four warm pairs.
Candidate records7100 guided steps and returns inside for every context.
Median route-average CPU step:0.04281→0.04583ms; p95 route averages
0.05250→0.05375ms. Power state is uncontrolled; duration/apex differ, and
renderer/camera/animation/audio/rules/network/GPU are excluded. No FPS claim
or added graphics assets/passes. See HANGTIME-LIP.md and the source-hashed
hangtime-cpu-0.2.82.json report for scope and limits.

## Balance component,0.2.83

`node tools/benchmark_balance.mjs` runs345600 controller calls:idle, rail,
manual and nose-manual across three characters and normal/Special.24 batches
per context, four warm batches omitted; input at120Hz and balance at30Hz.
Maximum context median0.00149ms/call; worst batch-average0.00251ms/call.
Terminal actions reset the controller to bound the workload. This excludes
World physics, VM/score callbacks, renderer/camera/animation/audio/network/GPU
and native scene RNG scheduling. It is not FPS or peak latency evidence.
The source-hashed balance-cpu-0.2.83.json records all24 contexts/hardware.
No new graphics assets or passes. Full limits are in NATIVE-BALANCE.md.

## Bail scripts,0.2.84

The bounded CPU benchmark runs134400 Marseille bail steps,16 selectors and
266 recoveries. Largest context median0.03535ms/step; worst batch-average
0.03893ms. Includes bail collision, VM and pose sampling; excludes skinning,
rendering/shadows, audio, network and GPU. It is not FPS evidence.
No new texture, geometry, light or render pass. Added graph/poses880715 bytes;
new unique WAV references265720 bytes transfer /530208 bytes decoded float
PCM per map. See NATIVE-BAILS.md and bail-cpu-0.2.84.json for exact scope.


## New York artwork,0.2.85

Four more compressed imagegen sheets reduce NY visibility-partitioned world
batches193→159 (initial181→147, hydrants-open190→156), preserving8508 source
triangles. Estimated static-world BC7/PNG mip storage13.62→21.34MiB; RGBA8
would be81.21MiB. GPU-or-PNG transfer11.15→18.83MiB. The complete57-image pack
totals114.48MiB BC7 versus457.32MiB RGBA8,98.85MiB KTX2 transfer. No new render
pass; existing concurrency/disposal/fallback limits apply. These estimates
exclude skaters, dynamic props, separate skies, shadows and framebuffers;
source-world sky cells may remain included. They do not establish FPS.
See NY-HD.md, ny-hd-batching-285.json, ny-hd-gpu-decoder-285.json and
render-asset-budget-0.2.85.json. Browser access was rechecked and unavailable.


## Complete NY sheet coverage,0.2.86

The last four imagegen sheets reduce visibility-partitioned NY batches159→150
(initial147→138, hydrants-open156→147), unchanged8508 source triangles.
Estimated static-world BC7/PNG mip storage21.34→29.25MiB; RGBA8 would be
113.07MiB. GPU-or-PNG transfer18.83→25.99MiB. The complete61-image distribution
totals122.51MiB BC7 /489.42MiB RGBA8 mips and106.02MiB KTX2 transfer, not all
simultaneously resident. No new render pass. Existing concurrency, timeout,
fallback and disposal policies apply. Estimates exclude skaters, dynamic
props, separate skies, shadows, framebuffers and driver overhead; source-world
sky cells may remain included. Actual GPU/FPS remains unverified. Reproduce
using audit_ny_hd_286.mjs; see NY-HD.md, ny-hd-gpu-decoder-286.json and
render-asset-budget-0.2.86.json for resource and decoder evidence.


## Ground steering and neutral bank coasting,0.2.87

A paired48-context Marseille workload measures11520 fixed120Hz steps per
version. Median route-average CPU0.04008→0.04382ms/step; p95 average
0.06029→0.06145ms; worst average0.07101→0.09104ms. Instrumentation, movement
and collision are included; scene construction, camera, rendering, skinning,
shadows, audio, network and GPU are excluded. These are not FPS/peak latency.
No new graphics resource or pass. The bounded routes record finite outputs,
zero bail events, and a reduction in maximum grounded direction change from
1.40943 to0.40943 radians. They do not prove every bowl/lip route is fixed.
See GROUND-STEERING.md and ground-steering-cpu-0.2.87.json for hashes, machine,
native/input boundaries, the captured neutral-fakie regression and all routes.


## Lean poses and held-frame skin reuse,0.2.88

All12 skater rigs /24 CPU contexts retain identical final position hashes.
Full held-pose skin calls120→1; changing30Hz poses sampled60Hz120→60.
Largest context median held cost0.03102→0.00047ms/frame, changing cost
0.03370→0.01558ms/frame. Excludes game blending, physics, camera, shadows,
renderer, audio, networking and GPU. Actual local/remote game tests verify
buffer-version reuse while roots move, and invalidation on frame/model change.

The48-context Marseille physics pair against0.2.87 has equal endpoints and
grounded/airborne/bail counts. Median route average0.04398→0.04662ms/step,
p95 average0.05642→0.05820ms; worst0.07783→0.09770ms. These are not FPS or
peak-latency evidence. No new texture, mesh, light, shader or render pass.
The220989-byte pose bank and11804-byte WAV reference add23520 float PCM bytes
per map. See STEERING-POSES.md and lean-{skinning,physics}-cpu-0.2.88.json.

## Shadow receiver contact, 0.2.130

Actual Marseille/Hawk geometry CPU workload: candidate median batch averages
1.61–10.28ms/update. Steep bowl 8.91/10.28 versus old 4.04/4.81ms, air
3.29/2.39 versus 1.19/1.38ms. Low sun now renders instead of being omitted.
No new render pass or shadow-map resource; clipping improves contact at a
measured CPU cost. These are not GPU/browser FPS measurements. See
SHADOW-CONTACT-130.md and shadow-contact-cpu-0.2.130.json for methodology,
source hashes, route details and limits.

## Skater self-shadow pass, 0.2.131

Skaters mode adds one tightly framed 1024-square depth map, updated each rendered
frame. Character-only camera layers exclude park geometry; park depth maps
exclude characters and retain their previous update cadence in Full mode.
No extra skinning/pose update. Actual GPU cost/FPS and raster appearance remain
unverified. See SKATER-SELF-SHADOW-131.md for implementation and limits.

## Stronger shadow opacity, 0.2.132

Only opacity and self-shadow mix constants change. No added depth map, render
pass, texture, skinning work or geometry. The resource/cadence boundaries of
0.2.131 remain; no new GPU FPS measurement is claimed.

## Stable night lighting,0.2.133

Auto/Performance now evaluate12 fixed park point lights instead of a changing4.
High already used12. Twelve additional halo sprites share the existing texture.
No extra shadow map/fullscreen pass; one park lamp shadow remains the maximum.
Phong highlights require updated deformed normals when skinning changes; held
poses retain reuse. Wider fixed park sun coverage reduces static shadow texel
resolution. GPU/FPS remains unverified; see STABLE-NIGHT-LIGHTING-133.md.

## Local terrain occlusion,0.2.134

Adds one terrain-only depth map:512 Performance/1024 Auto/2048 High, reused while
anchor/light stay unchanged and refreshed at rendered-frame cadence when they
move. Projected shadow meshes gain one static360KB normal buffer each; no new
CPU skin update or fullscreen pass. Extra GPU/draw cost is not controlled or
measured. See MATCHED-PARK-SHADOWS-134.md; the local browser check establishes
shader/raster sanity, not a general FPS claim.

## World-fixed park shadow cache,0.2.135

The park mask now covers the fixed play footprint:2048 Auto/High,1024 Performance.
No additional shadow pass/light is introduced. Cached scenery depth maps are
reused while the rider moves at night, replacing rider-driven updates and the
periodic forced park refresh. Actual light/quality changes invalidate caches.
Larger static textures trade storage and texel detail for stationary coverage.
No controlled FPS result is claimed; see STATIONARY-PARK-SHADOWS-135.md.
